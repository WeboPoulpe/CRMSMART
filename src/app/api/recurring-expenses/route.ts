import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET: list all recurring expenses
export async function GET() {
  try {
    const recurring = await prisma.recurringExpense.findMany({
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(recurring);
  } catch (e) {
    console.error("GET /api/recurring-expenses error:", e);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

// POST: create a new recurring expense
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    const recurring = await prisma.recurringExpense.create({
      data: {
        label: body.label,
        montantHt: body.montantHt,
        tva: body.tva ?? 20,
        type: body.type || "NDF",
        categorie: body.categorie || "AUTRE",
        source: body.source || "PRO",
        dayOfMonth: Math.min(Math.max(body.dayOfMonth || 1, 1), 28),
        startDate: body.startDate ? new Date(body.startDate) : new Date(),
        active: body.active ?? true,
      },
    });

    return NextResponse.json(recurring, { status: 201 });
  } catch (e) {
    console.error("POST /api/recurring-expenses error:", e);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

// PATCH: update a recurring expense
export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();

    if (!body.id) {
      return NextResponse.json({ error: "ID requis" }, { status: 400 });
    }

    const data: Record<string, unknown> = {};
    if (body.label !== undefined) data.label = body.label;
    if (body.montantHt !== undefined) data.montantHt = body.montantHt;
    if (body.tva !== undefined) data.tva = body.tva;
    if (body.type !== undefined) data.type = body.type;
    if (body.categorie !== undefined) data.categorie = body.categorie;
    if (body.source !== undefined) data.source = body.source;
    if (body.dayOfMonth !== undefined) data.dayOfMonth = Math.min(Math.max(body.dayOfMonth, 1), 28);
    if (body.active !== undefined) data.active = body.active;

    const recurring = await prisma.recurringExpense.update({
      where: { id: body.id },
      data,
    });

    return NextResponse.json(recurring);
  } catch (e) {
    console.error("PATCH /api/recurring-expenses error:", e);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

// DELETE: remove a recurring expense
export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "ID requis" }, { status: 400 });
    }

    await prisma.recurringExpense.delete({ where: { id } });
    return NextResponse.json({ deleted: true });
  } catch (e) {
    console.error("DELETE /api/recurring-expenses error:", e);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
