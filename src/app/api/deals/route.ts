import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const showArchive = searchParams.get("archive") === "true";
    const mois = searchParams.get("mois"); // YYYY-MM

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const where: Record<string, any> = { archive: showArchive };

    if (mois) {
      const [y, m] = mois.split("-").map(Number);
      where.createdAt = {
        gte: new Date(y, m - 1, 1),
        lt: new Date(y, m, 1),
      };
    }

    const deals = await prisma.deal.findMany({
      where,
      include: { client: { select: { nom: true, zone: true } } },
      orderBy: [{ stage: "asc" }, { position: "asc" }],
    });
    return NextResponse.json(deals);
  } catch (e) {
    console.error("GET /api/deals error:", e);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const deal = await prisma.deal.create({
      data: {
        projet: body.projet,
        clientId: body.clientId,
        montantHt: body.montantHt,
        stage: body.stage || "PROSPECT",
        dateRelance: body.dateRelance ? new Date(body.dateRelance) : null,
        dateCloture: body.dateCloture ? new Date(body.dateCloture) : null,
        probabilite: body.probabilite ?? 50,
        notes: body.notes,
        position: body.position ?? 0,
        dateEntree: new Date(),
      },
      include: { client: { select: { nom: true, zone: true } } },
    });
    return NextResponse.json(deal, { status: 201 });
  } catch (e) {
    console.error("POST /api/deals error:", e);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const data: Record<string, any> = {};
    if (body.stage !== undefined) data.stage = body.stage;
    if (body.position !== undefined) data.position = body.position;
    if (body.projet !== undefined) data.projet = body.projet;
    if (body.montantHt !== undefined) data.montantHt = body.montantHt;
    if (body.probabilite !== undefined) data.probabilite = body.probabilite;
    if (body.dateRelance !== undefined) {
      data.dateRelance = body.dateRelance ? new Date(body.dateRelance) : null;
    }
    if (body.dateCloture !== undefined) {
      data.dateCloture = body.dateCloture ? new Date(body.dateCloture) : null;
    }
    if (body.notes !== undefined) data.notes = body.notes;
    if (body.convertedInvoiceId !== undefined) {
      data.convertedInvoiceId = body.convertedInvoiceId;
    }
    if (body.archive !== undefined) {
      data.archive = body.archive;
      data.dateSortie = body.archive ? new Date() : null;
    }

    const deal = await prisma.deal.update({
      where: { id: body.id },
      data,
      include: { client: { select: { nom: true, zone: true } } },
    });
    return NextResponse.json(deal);
  } catch (e) {
    console.error("PATCH /api/deals error:", e);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "ID manquant" }, { status: 400 });
    }

    await prisma.deal.delete({ where: { id } });
    return NextResponse.json({ deleted: true });
  } catch (e) {
    console.error("DELETE /api/deals error:", e);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
