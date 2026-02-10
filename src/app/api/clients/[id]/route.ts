import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const client = await prisma.client.findUnique({
      where: { id },
      include: {
        invoices: {
          orderBy: { dateFacture: "desc" },
          select: {
            id: true,
            reference: true,
            montantHt: true,
            tva: true,
            joursPrestes: true,
            tjm: true,
            dateFacture: true,
            payee: true,
          },
        },
        deals: {
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            projet: true,
            montantHt: true,
            stage: true,
            dateRelance: true,
            notes: true,
          },
        },
      },
    });

    if (!client) {
      return NextResponse.json({ error: "Client introuvable" }, { status: 404 });
    }

    return NextResponse.json(client);
  } catch (e) {
    console.error("GET /api/clients/[id] error:", e);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
