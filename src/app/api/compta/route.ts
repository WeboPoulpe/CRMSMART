import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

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

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const periode = searchParams.get("periode");
    const mois = searchParams.get("mois");

    const dateFilter = getDateRange(periode, mois);

    // Fetch invoices and expenses in parallel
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

    // Compute aggregates
    const totalRevenusHT = invoices.reduce((s, i) => s + i.montantHt, 0);
    const totalDepensesHT = expenses.reduce((s, e) => s + e.montantHt, 0);

    const tvaCollectee = invoices
      .filter((i) => i.payee)
      .reduce((s, i) => s + Math.round((i.montantHt * i.tva) / 100 * 100) / 100, 0);

    const tvaDeductible = expenses
      .filter((e) => e.source === "PRO")
      .reduce((s, e) => s + Math.round((e.montantHt * e.tva) / 100 * 100) / 100, 0);

    const netAPayer = tvaCollectee - tvaDeductible;
    const resultatNet = totalRevenusHT - totalDepensesHT;

    // Transmission stats
    const transmisCount = expenses.filter((e) => e.transmisComptable).length;
    const nonTransmisCount = expenses.length - transmisCount;

    // Checklist data
    const invoiceCount = invoices.length;
    const ikCount = expenses.filter((e) => e.type === "IK").length;
    const importedCount = expenses.length; // all expenses count as "imported"

    return NextResponse.json({
      invoices,
      expenses,
      stats: {
        totalRevenusHT,
        totalDepensesHT,
        tvaCollectee,
        tvaDeductible,
        netAPayer,
        resultatNet,
        transmisCount,
        nonTransmisCount,
        totalExpenses: expenses.length,
        invoiceCount,
        ikCount,
        importedCount,
      },
    });
  } catch (e) {
    console.error("GET /api/compta error:", e);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
