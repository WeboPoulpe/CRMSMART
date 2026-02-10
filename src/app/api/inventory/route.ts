import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const stocks = await prisma.stock.findMany({
      include: {
        product: true,
        warehouse: true,
      },
      orderBy: { product: { name: "asc" } },
    });

    return NextResponse.json(stocks);
  } catch (e) {
    console.error("GET /api/inventory error:", e);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

// Update stock quantity
export async function PATCH(req: NextRequest) {
  try {
    const { productId, warehouseId, quantity, minQuantity } = await req.json();

    if (!productId || !warehouseId) {
      return NextResponse.json({ error: "productId et warehouseId requis" }, { status: 400 });
    }

    const stock = await prisma.stock.upsert({
      where: {
        productId_warehouseId: { productId, warehouseId },
      },
      create: {
        productId,
        warehouseId,
        quantity: quantity ?? 0,
        minQuantity: minQuantity ?? 0,
      },
      update: {
        ...(quantity !== undefined && { quantity }),
        ...(minQuantity !== undefined && { minQuantity }),
      },
    });

    return NextResponse.json(stock);
  } catch (e) {
    console.error("PATCH /api/inventory error:", e);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
