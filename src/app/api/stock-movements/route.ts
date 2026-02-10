import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { checkModuleEnabled } from "@/lib/moduleCheck";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const productId = searchParams.get("productId");
    const limit = parseInt(searchParams.get("limit") || "100");

    const where: Record<string, unknown> = {};
    if (productId) where.productId = productId;

    const movements = await prisma.stockMovement.findMany({
      where,
      include: {
        product: { select: { name: true, reference: true, barcode: true } },
        warehouse: { select: { name: true } },
      },
      orderBy: { createdAt: "desc" },
      take: limit,
    });

    return NextResponse.json(movements);
  } catch (e) {
    console.error("GET /api/stock-movements error:", e);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { productId, warehouseId, type, quantity, reason, reference } = await req.json();

    // Vérifier le module Scan & Go pour les mouvements de type VENTE
    if (type === "VENTE") {
      const moduleError = await checkModuleEnabled("scan_and_go");
      if (moduleError) return moduleError;
    }

    if (!productId || !warehouseId || !type || quantity === undefined) {
      return NextResponse.json({ error: "productId, warehouseId, type et quantity requis" }, { status: 400 });
    }

    const qty = Math.abs(parseInt(quantity));
    if (qty === 0) {
      return NextResponse.json({ error: "Quantité doit être > 0" }, { status: 400 });
    }

    // Get or create stock entry
    let stock = await prisma.stock.findUnique({
      where: { productId_warehouseId: { productId, warehouseId } },
    });

    if (!stock) {
      stock = await prisma.stock.create({
        data: { productId, warehouseId, quantity: 0, minQuantity: 0 },
      });
    }

    // Calculate new quantity
    let newQuantity: number;
    switch (type) {
      case "ENTREE":
        newQuantity = stock.quantity + qty;
        break;
      case "SORTIE":
      case "VENTE":
        if (stock.quantity < qty) {
          return NextResponse.json(
            { error: `Stock insuffisant (disponible: ${stock.quantity})` },
            { status: 400 }
          );
        }
        newQuantity = stock.quantity - qty;
        break;
      case "CORRECTION":
        newQuantity = qty;
        break;
      default:
        return NextResponse.json({ error: "Type invalide" }, { status: 400 });
    }

    // Update stock and create movement atomically
    const [updatedStock, movement] = await prisma.$transaction([
      prisma.stock.update({
        where: { productId_warehouseId: { productId, warehouseId } },
        data: { quantity: newQuantity },
      }),
      prisma.stockMovement.create({
        data: {
          productId,
          warehouseId,
          type,
          quantity: qty,
          reason: reason || null,
          reference: reference || null,
        },
        include: {
          product: { select: { name: true } },
          warehouse: { select: { name: true } },
        },
      }),
    ]);

    return NextResponse.json({ movement, stock: updatedStock }, { status: 201 });
  } catch (e) {
    console.error("POST /api/stock-movements error:", e);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
