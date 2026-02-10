import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const BAREME_IK = 0.447;

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const mois = searchParams.get("mois"); // format: YYYY-MM (ex: 2025-03)
  const annee = searchParams.get("annee"); // format: YYYY (ex: 2025)

  // Build date filters
  let dateFrom: Date | undefined;
  let dateTo: Date | undefined;

  if (mois) {
    const [y, m] = mois.split("-").map(Number);
    dateFrom = new Date(y, m - 1, 1);
    dateTo = new Date(y, m, 1);
  } else if (annee) {
    const y = parseInt(annee);
    dateFrom = new Date(y, 0, 1);
    dateTo = new Date(y + 1, 0, 1);
  }

  const dateFilter = dateFrom && dateTo
    ? { gte: dateFrom, lt: dateTo }
    : undefined;

  // --- Fetch data with optional period filter ---
  const [invoices, expenses, clients, deals] = await Promise.all([
    prisma.invoice.findMany({
      where: dateFilter ? { dateFacture: dateFilter } : undefined,
      include: { client: { select: { nom: true, zone: true } } },
    }),
    prisma.expense.findMany({
      where: dateFilter ? { datePaiement: dateFilter } : undefined,
    }),
    prisma.client.findMany({ where: { actif: true } }),
    prisma.deal.findMany({
      where: { stage: { in: ["SIGNE", "DEVIS_ENVOYE"] } },
    }),
  ]);

  // --- Global KPIs ---
  const totalRevenusHT = invoices.reduce((s, i) => s + i.montantHt, 0);
  const totalDepensesHT = expenses.reduce((s, e) => s + e.montantHt, 0);
  const totalJours = invoices.reduce((s, i) => s + i.joursPrestes, 0);
  const tjmMoyen = totalJours > 0 ? Math.round(totalRevenusHT / totalJours) : 0;
  const totalRevenusTTC = invoices.reduce(
    (s, i) => s + i.montantHt * (1 + i.tva / 100), 0
  );
  const tvaCollectee = invoices.reduce(
    (s, i) => s + i.montantHt * (i.tva / 100), 0
  );
  const tvaDeductible = expenses.reduce(
    (s, e) => s + e.montantHt * (e.tva / 100), 0
  );

  // --- Zonage KPIs (from invoices -> client.zone) ---
  const zonage = {
    FRR: { ca_ht: 0, ca_ttc: 0, jours: 0, count: 0 },
    FRR_PLUS: { ca_ht: 0, ca_ttc: 0, jours: 0, count: 0 },
    STANDARD: { ca_ht: 0, ca_ttc: 0, jours: 0, count: 0 },
  };

  for (const inv of invoices) {
    const zone = inv.client.zone;
    zonage[zone].ca_ht += inv.montantHt;
    zonage[zone].ca_ttc += inv.montantHt * (1 + inv.tva / 100);
    zonage[zone].jours += inv.joursPrestes;
    zonage[zone].count++;
  }

  // --- IK KPIs (barème 0.447) ---
  const ikExpenses = expenses.filter((e) => e.type === "IK");
  const totalKm = ikExpenses.reduce((s, e) => s + (e.km ?? 0), 0);
  const totalIkBareme = Math.round(totalKm * BAREME_IK * 100) / 100;

  // Trajet le plus fréquent
  const trajetCount: Record<string, number> = {};
  for (const ik of ikExpenses) {
    if (ik.trajet) {
      trajetCount[ik.trajet] = (trajetCount[ik.trajet] || 0) + 1;
    }
  }
  const trajetPlusFrequent = Object.entries(trajetCount)
    .sort(([, a], [, b]) => b - a)[0]?.[0] ?? null;

  // --- Pipeline prévisionnel ---
  const previsionnel = {
    signe: deals.filter((d) => d.stage === "SIGNE").reduce((s, d) => s + d.montantHt, 0),
    devisEnvoye: deals.filter((d) => d.stage === "DEVIS_ENVOYE").reduce((s, d) => s + d.montantHt, 0),
    total: deals.reduce((s, d) => s + d.montantHt, 0),
  };

  // --- Monthly chart data (revenus + dépenses + prévisionnel) ---
  // Fetch ALL data for chart (ignoring period filter for full timeline view)
  const [allInvoices, allExpenses] = dateFilter
    ? await Promise.all([
        prisma.invoice.findMany(),
        prisma.expense.findMany(),
      ])
    : [invoices, expenses];

  const monthly: Record<string, { revenus: number; depenses: number; previsionnel: number }> = {};

  for (const inv of allInvoices) {
    const key = inv.dateFacture.toISOString().slice(0, 7);
    if (!monthly[key]) monthly[key] = { revenus: 0, depenses: 0, previsionnel: 0 };
    monthly[key].revenus += inv.montantHt;
  }
  for (const exp of allExpenses) {
    const key = exp.datePaiement.toISOString().slice(0, 7);
    if (!monthly[key]) monthly[key] = { revenus: 0, depenses: 0, previsionnel: 0 };
    monthly[key].depenses += exp.montantHt;
  }

  // Spread prévisionnel on the current month and next 2 months
  const now = new Date();
  for (let i = 0; i < 3; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
    const key = d.toISOString().slice(0, 7);
    if (!monthly[key]) monthly[key] = { revenus: 0, depenses: 0, previsionnel: 0 };
    monthly[key].previsionnel += Math.round(previsionnel.total / 3);
  }

  const chartData = Object.entries(monthly)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([m, data]) => ({
      mois: m,
      revenus: Math.round(data.revenus),
      depenses: Math.round(data.depenses),
      previsionnel: Math.round(data.previsionnel),
    }));

  return NextResponse.json({
    global: {
      totalRevenusHT: Math.round(totalRevenusHT),
      totalRevenusTTC: Math.round(totalRevenusTTC),
      totalDepensesHT: Math.round(totalDepensesHT),
      resultatNet: Math.round(totalRevenusHT - totalDepensesHT),
      totalJours,
      tjmMoyen,
      tvaCollectee: Math.round(tvaCollectee),
      tvaDeductible: Math.round(tvaDeductible),
      tvaADeclarer: Math.round(tvaCollectee - tvaDeductible),
      clientsActifs: clients.length,
    },
    zonage,
    ik: {
      totalKm,
      totalBareme: totalIkBareme,
      bareme: BAREME_IK,
      nbTrajets: ikExpenses.length,
      trajetPlusFrequent,
    },
    previsionnel,
    chartData,
  });
}
