import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { checkModuleEnabled } from "@/lib/moduleCheck";

interface CartItem {
  productId: string;
  quantity: number;
}

export async function POST(req: NextRequest) {
  try {
    // Vérifier que le module Vente Rapide est activé
    const moduleError = await checkModuleEnabled("quick_sale");
    if (moduleError) return moduleError;

    const { items } = (await req.json()) as { items: CartItem[] };

    if (!items || items.length === 0) {
      return NextResponse.json({ error: "Panier vide" }, { status: 400 });
    }

    // Get or create "Comptoir" client
    let comptoirClient = await prisma.client.findFirst({
      where: { nom: "Comptoir / Vente Directe" },
    });
    if (!comptoirClient) {
      comptoirClient = await prisma.client.create({
        data: {
          nom: "Comptoir / Vente Directe",
          ville: "—",
          zone: "STANDARD",
          notes: "Client générique pour les ventes au comptoir (Scan & Go)",
        },
      });
    }

    // Get default warehouse
    const defaultWarehouse = await prisma.warehouse.findFirst({ where: { isDefault: true } });
    if (!defaultWarehouse) {
      return NextResponse.json({ error: "Aucun entrepôt par défaut configuré" }, { status: 400 });
    }

    // Load products and validate stock
    const products = await prisma.product.findMany({
      where: { id: { in: items.map((i) => i.productId) } },
      include: {
        stocks: { where: { warehouseId: defaultWarehouse.id } },
      },
    });

    const productMap = new Map(products.map((p) => [p.id, p]));

    // Validate all items have sufficient stock
    for (const item of items) {
      const product = productMap.get(item.productId);
      if (!product) {
        return NextResponse.json({ error: `Produit introuvable: ${item.productId}` }, { status: 400 });
      }
      const stock = product.stocks[0];
      if (!stock || stock.quantity < item.quantity) {
        return NextResponse.json(
          { error: `Stock insuffisant pour "${product.name}" (disponible: ${stock?.quantity ?? 0})` },
          { status: 400 }
        );
      }
    }

    // Calculate invoice total
    let totalHt = 0;
    for (const item of items) {
      const product = productMap.get(item.productId)!;
      totalHt += product.prixVente * item.quantity;
    }

    // Generate invoice reference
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

    // Build notes with item details
    const noteLines = items.map((item) => {
      const p = productMap.get(item.productId)!;
      return `${p.name} x${item.quantity} @ ${p.prixVente.toFixed(2)}€ = ${(p.prixVente * item.quantity).toFixed(2)}€`;
    });

    // Create invoice + movements + update stock in transaction
    const operations = [];

    // Create invoice
    operations.push(
      prisma.invoice.create({
        data: {
          reference,
          clientId: comptoirClient.id,
          montantHt: totalHt,
          tva: 20,
          joursPrestes: 0,
          tjm: 0,
          dateFacture: new Date(),
          payee: true,
          datePaiement: new Date(),
          notes: `Vente rapide (Scan & Go)\n${noteLines.join("\n")}`,
        },
      })
    );

    // Create movements and update stock for each item
    for (const item of items) {
      operations.push(
        prisma.stockMovement.create({
          data: {
            productId: item.productId,
            warehouseId: defaultWarehouse.id,
            type: "VENTE",
            quantity: item.quantity,
            reason: "Vente rapide (Scan & Go)",
            reference,
          },
        })
      );

      operations.push(
        prisma.stock.update({
          where: {
            productId_warehouseId: {
              productId: item.productId,
              warehouseId: defaultWarehouse.id,
            },
          },
          data: {
            quantity: { decrement: item.quantity },
          },
        })
      );
    }

    const results = await prisma.$transaction(operations);
    const invoice = results[0]; // First operation is the invoice

    return NextResponse.json({ invoice, reference, totalHt }, { status: 201 });
  } catch (e) {
    console.error("POST /api/quick-sale error:", e);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
