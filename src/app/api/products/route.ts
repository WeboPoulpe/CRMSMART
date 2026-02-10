import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const products = await prisma.product.findMany({
      include: {
        stocks: {
          include: { warehouse: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const enriched = products.map((p) => {
      const totalStock = p.stocks.reduce((sum, s) => sum + s.quantity, 0);
      const minStock = p.stocks.length > 0 ? Math.min(...p.stocks.map((s) => s.minQuantity)) : 0;
      return {
        ...p,
        totalStock,
        minStock,
        valeurStock: totalStock * p.prixAchat,
      };
    });

    return NextResponse.json(enriched);
  } catch (e) {
    console.error("GET /api/products error:", e);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, reference, barcode, description, prixAchat, prixVente, tva, unite } = body;

    if (!name) {
      return NextResponse.json({ error: "Nom requis" }, { status: 400 });
    }

    const product = await prisma.product.create({
      data: {
        name,
        reference: reference || null,
        barcode: barcode || null,
        description: description || null,
        prixAchat: prixAchat ? parseFloat(prixAchat) : 0,
        prixVente: prixVente ? parseFloat(prixVente) : 0,
        tva: tva ? parseFloat(tva) : 20,
        unite: unite || "unité",
      },
    });

    // Auto-create stock entry for default warehouse if it exists
    const defaultWarehouse = await prisma.warehouse.findFirst({ where: { isDefault: true } });
    if (defaultWarehouse) {
      await prisma.stock.create({
        data: {
          productId: product.id,
          warehouseId: defaultWarehouse.id,
          quantity: 0,
          minQuantity: 0,
        },
      });
    }

    return NextResponse.json(product, { status: 201 });
  } catch (e) {
    console.error("POST /api/products error:", e);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const { id, ...data } = body;

    if (!id) {
      return NextResponse.json({ error: "ID requis" }, { status: 400 });
    }

    if (data.prixAchat !== undefined) data.prixAchat = parseFloat(data.prixAchat);
    if (data.prixVente !== undefined) data.prixVente = parseFloat(data.prixVente);
    if (data.tva !== undefined) data.tva = parseFloat(data.tva);

    const product = await prisma.product.update({
      where: { id },
      data,
    });

    return NextResponse.json(product);
  } catch (e) {
    console.error("PATCH /api/products error:", e);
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

    // Delete related stocks first
    await prisma.stock.deleteMany({ where: { productId: id } });
    await prisma.product.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (e) {
    console.error("DELETE /api/products error:", e);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
