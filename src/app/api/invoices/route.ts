import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const periode = searchParams.get("periode"); // "mois" | "trimestre" | null
    const mois = searchParams.get("mois"); // YYYY-MM

    let dateFrom: Date | undefined;
    let dateTo: Date | undefined;

    if (mois) {
      const [y, m] = mois.split("-").map(Number);
      dateFrom = new Date(y, m - 1, 1);
      dateTo = new Date(y, m, 1);
    } else if (periode === "mois") {
      const now = new Date();
      dateFrom = new Date(now.getFullYear(), now.getMonth(), 1);
      dateTo = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    } else if (periode === "trimestre") {
      const now = new Date();
      const q = Math.floor(now.getMonth() / 3);
      dateFrom = new Date(now.getFullYear(), q * 3, 1);
      dateTo = new Date(now.getFullYear(), q * 3 + 3, 1);
    }

    const dateFilter =
      dateFrom && dateTo ? { gte: dateFrom, lt: dateTo } : undefined;

    const invoices = await prisma.invoice.findMany({
      where: dateFilter ? { dateFacture: dateFilter } : undefined,
      include: { client: { select: { nom: true, zone: true } } },
      orderBy: { dateFacture: "desc" },
    });

    return NextResponse.json(invoices);
  } catch (e) {
    console.error("GET /api/invoices error:", e);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

// PATCH: toggle payée or full edit
export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();

    if (!body.id) {
      return NextResponse.json({ error: "ID requis" }, { status: 400 });
    }

    const data: Record<string, unknown> = {};

    if (body.payee !== undefined) {
      data.payee = body.payee;
      data.datePaiement = body.payee ? new Date() : null;
    }
    if (body.montantHt !== undefined) data.montantHt = body.montantHt;
    if (body.tva !== undefined) data.tva = body.tva;
    if (body.joursPrestes !== undefined) data.joursPrestes = body.joursPrestes;
    if (body.tjm !== undefined) data.tjm = body.tjm;
    if (body.dateFacture !== undefined) data.dateFacture = new Date(body.dateFacture);
    if (body.datePaiement !== undefined) data.datePaiement = body.datePaiement ? new Date(body.datePaiement) : null;
    if (body.notes !== undefined) data.notes = body.notes;
    if (body.clientId !== undefined) data.clientId = body.clientId;

    const invoice = await prisma.invoice.update({
      where: { id: body.id },
      data,
      include: { client: { select: { nom: true, zone: true } } },
    });
    return NextResponse.json(invoice);
  } catch (e) {
    console.error("PATCH /api/invoices error:", e);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

// DELETE: single invoice
export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "ID requis" }, { status: 400 });
    }

    await prisma.invoice.delete({ where: { id } });
    return NextResponse.json({ deleted: true });
  } catch (e) {
    console.error("DELETE /api/invoices error:", e);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

// POST: create invoice manually
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    // Generate next reference
    const year = new Date().getFullYear().toString().slice(-2);
    const lastInvoice = await prisma.invoice.findFirst({
      where: { reference: { startsWith: `FAC${year}-` } },
      orderBy: { reference: "desc" },
      select: { reference: true },
    });
    let nextNum = 1;
    if (lastInvoice?.reference) {
      const match = lastInvoice.reference.match(/FAC\d+-(\d+)/);
      if (match) nextNum = parseInt(match[1]) + 1;
    }
    const reference = `FAC${year}-${String(nextNum).padStart(3, "0")}`;

    const invoice = await prisma.invoice.create({
      data: {
        reference,
        clientId: body.clientId,
        montantHt: body.montantHt,
        tva: body.tva ?? 20,
        joursPrestes: body.joursPrestes,
        tjm: body.tjm,
        dateFacture: new Date(body.dateFacture || new Date()),
        datePaiement: body.datePaiement ? new Date(body.datePaiement) : null,
        payee: body.payee ?? false,
        notes: body.notes ?? null,
      },
      include: { client: { select: { nom: true, zone: true } } },
    });

    return NextResponse.json(invoice, { status: 201 });
  } catch (e) {
    console.error("POST /api/invoices error:", e);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
