import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import * as XLSX from "xlsx";

export async function GET() {
  try {
    const products = await prisma.product.findMany({
      include: {
        stocks: {
          include: { warehouse: true },
        },
      },
      orderBy: { name: "asc" },
    });

    const rows = products.map((p) => {
      const totalStock = p.stocks.reduce((sum, s) => sum + s.quantity, 0);
      const valeurStock = totalStock * p.prixAchat;
      const valeurVente = totalStock * p.prixVente;

      return {
        "Référence": p.reference || "—",
        "Nom": p.name,
        "Code-barre": p.barcode || "—",
        "Description": p.description || "",
        "Unité": p.unite,
        "Prix Achat HT (€)": p.prixAchat,
        "Prix Vente HT (€)": p.prixVente,
        "TVA (%)": p.tva,
        "Quantité en stock": totalStock,
        "Valeur Stock Achat (€)": Math.round(valeurStock * 100) / 100,
        "Valeur Stock Vente (€)": Math.round(valeurVente * 100) / 100,
        "Entrepôts": p.stocks.map((s) => `${s.warehouse.name}: ${s.quantity}`).join(" | "),
      };
    });

    // Add summary row
    const totalValeurAchat = rows.reduce((s, r) => s + (r["Valeur Stock Achat (€)"] as number), 0);
    const totalValeurVente = rows.reduce((s, r) => s + (r["Valeur Stock Vente (€)"] as number), 0);
    const totalQty = rows.reduce((s, r) => s + (r["Quantité en stock"] as number), 0);

    rows.push({
      "Référence": "",
      "Nom": "TOTAL",
      "Code-barre": "",
      "Description": "",
      "Unité": "",
      "Prix Achat HT (€)": 0,
      "Prix Vente HT (€)": 0,
      "TVA (%)": 0,
      "Quantité en stock": totalQty,
      "Valeur Stock Achat (€)": Math.round(totalValeurAchat * 100) / 100,
      "Valeur Stock Vente (€)": Math.round(totalValeurVente * 100) / 100,
      "Entrepôts": "",
    });

    const ws = XLSX.utils.json_to_sheet(rows);

    // Set column widths
    ws["!cols"] = [
      { wch: 12 }, // Référence
      { wch: 30 }, // Nom
      { wch: 16 }, // Code-barre
      { wch: 25 }, // Description
      { wch: 8 },  // Unité
      { wch: 15 }, // Prix Achat
      { wch: 15 }, // Prix Vente
      { wch: 8 },  // TVA
      { wch: 15 }, // Quantité
      { wch: 18 }, // Valeur Achat
      { wch: 18 }, // Valeur Vente
      { wch: 30 }, // Entrepôts
    ];

    const wb = XLSX.utils.book_new();
    const dateStr = new Date().toISOString().slice(0, 10);
    XLSX.utils.book_append_sheet(wb, ws, `Stock ${dateStr}`);

    const buffer = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="etat-stock-${dateStr}.xlsx"`,
      },
    });
  } catch (e) {
    console.error("GET /api/inventory/export error:", e);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
