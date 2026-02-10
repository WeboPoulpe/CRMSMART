import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const warehouses = await prisma.warehouse.findMany({
      include: {
        stocks: true,
      },
      orderBy: { createdAt: "asc" },
    });

    const enriched = warehouses.map((w) => ({
      ...w,
      productCount: w.stocks.length,
      totalQuantity: w.stocks.reduce((sum, s) => sum + s.quantity, 0),
    }));

    return NextResponse.json(enriched);
  } catch (e) {
    console.error("GET /api/warehouses error:", e);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { name, address, isDefault } = await req.json();

    if (!name) {
      return NextResponse.json({ error: "Nom requis" }, { status: 400 });
    }

    // If setting as default, unset other defaults
    if (isDefault) {
      await prisma.warehouse.updateMany({ data: { isDefault: false } });
    }

    const warehouse = await prisma.warehouse.create({
      data: { name, address: address || null, isDefault: !!isDefault },
    });

    return NextResponse.json(warehouse, { status: 201 });
  } catch (e) {
    console.error("POST /api/warehouses error:", e);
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

    await prisma.stock.deleteMany({ where: { warehouseId: id } });
    await prisma.warehouse.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (e) {
    console.error("DELETE /api/warehouses error:", e);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
