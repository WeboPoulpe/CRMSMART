import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const favorites = await prisma.travelFavorite.findMany({
      include: { client: { select: { nom: true } } },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(favorites);
  } catch (e) {
    console.error("GET /api/expenses/favorites error:", e);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const favorite = await prisma.travelFavorite.create({
      data: {
        label: body.label,
        distance: body.distance,
        clientId: body.clientId || null,
      },
      include: { client: { select: { nom: true } } },
    });
    return NextResponse.json(favorite, { status: 201 });
  } catch (e) {
    console.error("POST /api/expenses/favorites error:", e);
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
    await prisma.travelFavorite.delete({ where: { id } });
    return NextResponse.json({ deleted: true });
  } catch (e) {
    console.error("DELETE /api/expenses/favorites error:", e);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
