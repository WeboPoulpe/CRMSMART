import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import * as XLSX from "xlsx";

function getDateRange(periode: string | null, mois: string | null) {
  let dateFrom: Date | undefined;
  let dateTo: Date | undefined;

  if (mois) {
    const [y, m] = mois.split("-").map(Number);
    dateFrom = new Date(y, m - 1, 1);
    dateTo = new Date(y, m, 1);
  } else if (periode === "mois") {
    const now = new Date();
    dateFrom = new Date(now.getFullYear(), now.getMonth(), 1);
    dateTo = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  } else if (periode === "trimestre") {
    const now = new Date();
    const q = Math.floor(now.getMonth() / 3);
    dateFrom = new Date(now.getFullYear(), q * 3, 1);
    dateTo = new Date(now.getFullYear(), q * 3 + 3, 1);
  } else if (periode === "annee") {
    const now = new Date();
    dateFrom = new Date(now.getFullYear(), 0, 1);
    dateTo = new Date(now.getFullYear() + 1, 0, 1);
  }

  return dateFrom && dateTo ? { gte: dateFrom, lt: dateTo } : undefined;
}

function formatDate(date: Date): string {
  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(date));
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const periode = searchParams.get("periode");
    const mois = searchParams.get("mois");

    const dateFilter = getDateRange(periode, mois);

    const [invoices, expenses] = await Promise.all([
      prisma.invoice.findMany({
        where: dateFilter ? { dateFacture: dateFilter } : undefined,
        include: { client: { select: { nom: true, zone: true } } },
        orderBy: { dateFacture: "desc" },
      }),
      prisma.expense.findMany({
        where: dateFilter ? { datePaiement: dateFilter } : undefined,
        orderBy: { datePaiement: "desc" },
      }),
    ]);

    // --- Onglet Ventes ---
    const ventesData = invoices.map((inv) => ({
      "N° Facture": inv.reference,
      Client: inv.client.nom,
      Date: formatDate(inv.dateFacture),
      "Montant HT": inv.montantHt,
      "TVA (%)": inv.tva,
      "TVA (€)": Math.round((inv.montantHt * inv.tva) / 100 * 100) / 100,
      TTC: Math.round(inv.montantHt * (1 + inv.tva / 100) * 100) / 100,
      Statut: inv.payee ? "Payée" : "En attente",
      "Date paiement": inv.datePaiement ? formatDate(inv.datePaiement) : "",
      "Jours prestés": inv.joursPrestes,
      TJM: inv.tjm,
    }));

    // --- Onglet Achats (expenses non-IK) ---
    const achatsExpenses = expenses.filter((e) => e.type !== "IK");
    const achatsData = achatsExpenses.map((exp) => ({
      Chrono: exp.chronoGlobal,
      "Chrono Cat.": exp.chronoCategorie,
      Libellé: exp.label,
      "Montant HT": exp.montantHt,
      "TVA (%)": exp.tva,
      "TVA (€)": Math.round((exp.montantHt * exp.tva) / 100 * 100) / 100,
      TTC: Math.round(exp.montantHt * (1 + exp.tva / 100) * 100) / 100,
      Type: exp.type,
      Catégorie: exp.categorie,
      Source: exp.source,
      Date: formatDate(exp.datePaiement),
      "Transmis comptable": exp.transmisComptable ? "Oui" : "Non",
    }));

    // --- Onglet IK ---
    const ikExpenses = expenses.filter((e) => e.type === "IK");
    const ikData = ikExpenses.map((exp) => ({
      Chrono: exp.chronoCategorie,
      Trajet: exp.trajet || "",
      Kilomètres: exp.km || 0,
      "Barème (€/km)": 0.447,
      "Montant IK": exp.montantHt,
      Date: formatDate(exp.datePaiement),
      Notes: exp.notes || "",
      "Transmis comptable": exp.transmisComptable ? "Oui" : "Non",
    }));

    // Build workbook
    const wb = XLSX.utils.book_new();

    const wsVentes = XLSX.utils.json_to_sheet(ventesData);
    wsVentes["!cols"] = [
      { wch: 12 }, { wch: 25 }, { wch: 12 }, { wch: 12 }, { wch: 8 },
      { wch: 10 }, { wch: 12 }, { wch: 12 }, { wch: 14 }, { wch: 12 }, { wch: 10 },
    ];
    XLSX.utils.book_append_sheet(wb, wsVentes, "Ventes");

    const wsAchats = XLSX.utils.json_to_sheet(achatsData);
    wsAchats["!cols"] = [
      { wch: 12 }, { wch: 12 }, { wch: 30 }, { wch: 12 }, { wch: 8 },
      { wch: 10 }, { wch: 12 }, { wch: 10 }, { wch: 14 }, { wch: 8 }, { wch: 12 }, { wch: 16 },
    ];
    XLSX.utils.book_append_sheet(wb, wsAchats, "Achats");

    const wsIK = XLSX.utils.json_to_sheet(ikData);
    wsIK["!cols"] = [
      { wch: 12 }, { wch: 30 }, { wch: 12 }, { wch: 12 }, { wch: 12 },
      { wch: 12 }, { wch: 20 }, { wch: 16 },
    ];
    XLSX.utils.book_append_sheet(wb, wsIK, "Indemnités Kilométriques");

    // Generate buffer
    const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });

    // Build filename
    let filename = "export-comptable";
    if (mois) {
      filename += `-${mois}`;
    } else if (periode) {
      filename += `-${periode}`;
    }
    filename += ".xlsx";

    return new NextResponse(buf, {
      status: 200,
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (e) {
    console.error("GET /api/compta/export error:", e);
    return NextResponse.json({ error: "Erreur export" }, { status: 500 });
  }
}
