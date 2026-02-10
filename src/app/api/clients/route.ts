import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// Auto-zonage logic based on city name
const FRR_PLUS_CITIES = [
  "soulaines", "connantre", "givry", "vitry-le-françois", "saint-dizier",
  "bar-sur-aube", "brienne-le-château", "joinville", "wassy",
];

function detectZone(ville: string): "FRR" | "FRR_PLUS" | "STANDARD" {
  const lower = ville.toLowerCase().trim();
  if (FRR_PLUS_CITIES.some((c) => lower.includes(c))) return "FRR_PLUS";
  const standardCities = ["paris", "lyon", "marseille", "toulouse", "bordeaux", "nantes", "strasbourg", "lille", "reims", "troyes"];
  if (standardCities.some((c) => lower.includes(c))) return "STANDARD";
  return "FRR";
}

export async function GET() {
  try {
    const clients = await prisma.client.findMany({
      include: {
        invoices: {
          select: {
            montantHt: true,
            tva: true,
            joursPrestes: true,
          },
        },
        deals: {
          select: {
            id: true,
            projet: true,
            montantHt: true,
            stage: true,
          },
        },
      },
      orderBy: { nom: "asc" },
    });

    const data = clients.map((c) => ({
      id: c.id,
      nom: c.nom,
      contactName: c.contactName,
      streetNumber: c.streetNumber,
      streetName: c.streetName,
      zipCode: c.zipCode,
      ville: c.ville,
      zone: c.zone,
      email: c.email,
      telephone: c.telephone,
      siret: c.siret,
      notes: c.notes,
      actif: c.actif,
      createdAt: c.createdAt,
      totalHt: c.invoices.reduce((s, i) => s + i.montantHt, 0),
      totalJours: c.invoices.reduce((s, i) => s + i.joursPrestes, 0),
      invoiceCount: c.invoices.length,
      dealCount: c.deals.length,
      dealsActifs: c.deals.filter((d) => d.stage !== "PERDU").length,
    }));

    return NextResponse.json(data);
  } catch (e) {
    console.error("GET /api/clients error:", e);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const zone = body.zone || detectZone(body.ville || "");

    const client = await prisma.client.create({
      data: {
        nom: body.nom,
        contactName: body.contactName || null,
        streetNumber: body.streetNumber || null,
        streetName: body.streetName || null,
        zipCode: body.zipCode || null,
        ville: body.ville,
        zone,
        email: body.email || null,
        telephone: body.telephone || null,
        siret: body.siret || null,
        notes: body.notes || null,
        actif: body.actif ?? true,
      },
    });
    return NextResponse.json(client, { status: 201 });
  } catch (e) {
    console.error("POST /api/clients error:", e);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const data: Record<string, unknown> = {};

    if (body.nom !== undefined) data.nom = body.nom;
    if (body.contactName !== undefined) data.contactName = body.contactName || null;
    if (body.streetNumber !== undefined) data.streetNumber = body.streetNumber || null;
    if (body.streetName !== undefined) data.streetName = body.streetName || null;
    if (body.zipCode !== undefined) data.zipCode = body.zipCode || null;
    if (body.ville !== undefined) {
      data.ville = body.ville;
      if (!body.zone) data.zone = detectZone(body.ville);
    }
    if (body.zone !== undefined) data.zone = body.zone;
    if (body.email !== undefined) data.email = body.email || null;
    if (body.telephone !== undefined) data.telephone = body.telephone || null;
    if (body.siret !== undefined) data.siret = body.siret || null;
    if (body.notes !== undefined) data.notes = body.notes || null;
    if (body.actif !== undefined) data.actif = body.actif;

    const client = await prisma.client.update({
      where: { id: body.id },
      data,
    });
    return NextResponse.json(client);
  } catch (e) {
    console.error("PATCH /api/clients error:", e);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "ID requis" }, { status: 400 });
    }

    const client = await prisma.client.findUnique({
      where: { id },
      include: {
        _count: { select: { invoices: true, deals: true } },
      },
    });

    if (!client) {
      return NextResponse.json({ error: "Client introuvable" }, { status: 404 });
    }

    if (client._count.invoices > 0 || client._count.deals > 0) {
      const updated = await prisma.client.update({
        where: { id },
        data: { actif: false },
      });
      return NextResponse.json({ ...updated, softDeleted: true });
    }

    await prisma.client.delete({ where: { id } });
    return NextResponse.json({ deleted: true });
  } catch (e) {
    console.error("DELETE /api/clients error:", e);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
