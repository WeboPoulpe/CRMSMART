import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// Auto-generate recurring expenses for the current month
async function autoGenerateRecurring() {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth(); // 0-indexed
  const monthStart = new Date(year, month, 1);
  const monthEnd = new Date(year, month + 1, 1);

  // Get active recurring expenses whose startDate is <= end of current month
  const recurring = await prisma.recurringExpense.findMany({
    where: {
      active: true,
      startDate: { lt: monthEnd },
    },
  });

  if (recurring.length === 0) return;

  // Check which recurring expenses already have an expense generated this month
  const existingGenerated = await prisma.expense.findMany({
    where: {
      recurringExpenseId: { in: recurring.map((r) => r.id) },
      datePaiement: { gte: monthStart, lt: monthEnd },
    },
    select: { recurringExpenseId: true },
  });

  const alreadyGenerated = new Set(existingGenerated.map((e) => e.recurringExpenseId));

  // Filter recurring expenses that haven't been generated yet
  const toGenerate = recurring.filter((r) => !alreadyGenerated.has(r.id));

  if (toGenerate.length === 0) return;

  // Generate chronos
  const { year: chronoYear, globalStart, categoryCounters } = await getNextChronos(toGenerate.length);

  let globalIdx = globalStart;

  for (const r of toGenerate) {
    globalIdx++;
    const prefix = getCategoryPrefix(r.type);
    categoryCounters[prefix] = (categoryCounters[prefix] || 0) + 1;

    const day = Math.min(r.dayOfMonth, 28);
    const datePaiement = new Date(year, month, day);

    await prisma.expense.create({
      data: {
        chronoGlobal: `NDF${chronoYear}-${String(globalIdx).padStart(3, "0")}`,
        chronoCategorie: `${prefix}${chronoYear}-${String(categoryCounters[prefix]).padStart(3, "0")}`,
        label: r.label,
        montantHt: r.montantHt,
        tva: r.tva,
        type: r.type,
        categorie: r.categorie,
        source: r.source,
        transmisComptable: false,
        datePaiement,
        recurringExpenseId: r.id,
        notes: "Auto-généré (récurrent)",
      },
    });
  }
}

export async function GET() {
  try {
    // Auto-generate recurring expenses for the current month
    await autoGenerateRecurring();

    const expenses = await prisma.expense.findMany({
      orderBy: { datePaiement: "desc" },
    });
    return NextResponse.json(expenses);
  } catch (e) {
    console.error("GET /api/expenses error:", e);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

// Helper: get next chrono numbers
async function getNextChronos(count: number) {
  const year = new Date().getFullYear().toString().slice(-2);

  // Get the highest global chrono
  const lastGlobal = await prisma.expense.findFirst({
    where: { chronoGlobal: { startsWith: `NDF${year}-` } },
    orderBy: { chronoGlobal: "desc" },
    select: { chronoGlobal: true },
  });
  const globalStart = lastGlobal
    ? parseInt(lastGlobal.chronoGlobal.split("-")[1])
    : 0;

  // Get category counters
  const prefixes = ["NDF", "FAC", "IK"];
  const categoryCounters: Record<string, number> = {};
  for (const prefix of prefixes) {
    const last = await prisma.expense.findFirst({
      where: { chronoCategorie: { startsWith: `${prefix}${year}-` } },
      orderBy: { chronoCategorie: "desc" },
      select: { chronoCategorie: true },
    });
    categoryCounters[prefix] = last
      ? parseInt(last.chronoCategorie.split("-")[1])
      : 0;
  }

  return { year, globalStart, categoryCounters };
}

function getCategoryPrefix(type: string): string {
  if (type === "IK") return "IK";
  if (type === "FACTURE") return "FAC";
  return "NDF";
}

// POST: create a single expense
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { year, globalStart, categoryCounters } = await getNextChronos(1);
    const prefix = getCategoryPrefix(body.type || "NDF");

    const globalIdx = globalStart + 1;
    categoryCounters[prefix] = (categoryCounters[prefix] || 0) + 1;

    const expense = await prisma.expense.create({
      data: {
        chronoGlobal: `NDF${year}-${String(globalIdx).padStart(3, "0")}`,
        chronoCategorie: `${prefix}${year}-${String(categoryCounters[prefix]).padStart(3, "0")}`,
        label: body.label,
        montantHt: body.montantHt,
        tva: body.tva ?? (body.type === "IK" ? 0 : 20),
        type: body.type || "NDF",
        categorie: body.categorie || "AUTRE",
        source: body.source || "PRO",
        transmisComptable: false,
        datePaiement: new Date(body.datePaiement || new Date()),
        km: body.km ?? null,
        trajet: body.trajet ?? null,
        notes: body.notes ?? null,
        recurringExpenseId: body.recurringExpenseId ?? null,
      },
    });

    return NextResponse.json(expense, { status: 201 });
  } catch (e) {
    console.error("POST /api/expenses error:", e);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

// PATCH: bulk update transmisComptable OR single expense edit
export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();

    // Bulk mark as transmitted
    if (body.ids && body.transmisComptable !== undefined) {
      await prisma.expense.updateMany({
        where: { id: { in: body.ids } },
        data: { transmisComptable: body.transmisComptable },
      });
      return NextResponse.json({ updated: body.ids.length });
    }

    // Single expense edit
    if (body.id) {
      const data: Record<string, unknown> = {};
      if (body.label !== undefined) data.label = body.label;
      if (body.montantHt !== undefined) data.montantHt = body.montantHt;
      if (body.tva !== undefined) data.tva = body.tva;
      if (body.type !== undefined) data.type = body.type;
      if (body.categorie !== undefined) data.categorie = body.categorie;
      if (body.source !== undefined) data.source = body.source;
      if (body.transmisComptable !== undefined) data.transmisComptable = body.transmisComptable;
      if (body.datePaiement !== undefined) data.datePaiement = new Date(body.datePaiement);
      if (body.km !== undefined) data.km = body.km;
      if (body.trajet !== undefined) data.trajet = body.trajet;
      if (body.notes !== undefined) data.notes = body.notes;

      const expense = await prisma.expense.update({
        where: { id: body.id },
        data,
      });
      return NextResponse.json(expense);
    }

    return NextResponse.json({ error: "Paramètres manquants" }, { status: 400 });
  } catch (e) {
    console.error("PATCH /api/expenses error:", e);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

// DELETE: single or bulk delete
export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    const idsParam = searchParams.get("ids");

    if (id) {
      await prisma.expense.delete({ where: { id } });
      return NextResponse.json({ deleted: true });
    }

    if (idsParam) {
      const ids = idsParam.split(",");
      await prisma.expense.deleteMany({ where: { id: { in: ids } } });
      return NextResponse.json({ deleted: ids.length });
    }

    return NextResponse.json({ error: "ID requis" }, { status: 400 });
  } catch (e) {
    console.error("DELETE /api/expenses error:", e);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
