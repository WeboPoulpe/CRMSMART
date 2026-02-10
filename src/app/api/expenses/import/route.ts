import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// Tiime CSV mapping
interface TiimeRow {
  date: string;
  libelle: string;
  montant: number;
  tva: number;
  type: string;
  categorie: string;
  source: string;
}

function getCategoryPrefix(type: string): string {
  if (type === "IK") return "IK";
  if (type === "FACTURE") return "FAC";
  return "NDF";
}

function detectCategorie(libelle: string): string {
  const lower = libelle.toLowerCase();
  if (lower.includes("parking") || lower.includes("péage") || lower.includes("peage")) return "TRANSPORT";
  if (lower.includes("hotel") || lower.includes("hôtel") || lower.includes("hébergement")) return "HEBERGEMENT";
  if (lower.includes("restaurant") || lower.includes("repas") || lower.includes("déjeuner")) return "RESTAURATION";
  if (lower.includes("logiciel") || lower.includes("abonnement") || lower.includes("licence")) return "LOGICIEL";
  if (lower.includes("téléphone") || lower.includes("mobile") || lower.includes("internet")) return "TELECOM";
  if (lower.includes("fourniture") || lower.includes("papeterie")) return "FOURNITURES";
  return "AUTRE";
}

function detectType(libelle: string): string {
  const lower = libelle.toLowerCase();
  if (lower.includes("ik") || lower.includes("kilométrique") || lower.includes("kilometrique")) return "IK";
  return "NDF";
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const rows: TiimeRow[] = body.rows;

    if (!rows || !Array.isArray(rows) || rows.length === 0) {
      return NextResponse.json({ error: "Aucune ligne à importer" }, { status: 400 });
    }

    const year = new Date().getFullYear().toString().slice(-2);

    // Get current counters
    const lastGlobal = await prisma.expense.findFirst({
      where: { chronoGlobal: { startsWith: `NDF${year}-` } },
      orderBy: { chronoGlobal: "desc" },
      select: { chronoGlobal: true },
    });
    let globalIdx = lastGlobal ? parseInt(lastGlobal.chronoGlobal.split("-")[1]) : 0;

    const prefixes = ["NDF", "FAC", "IK"];
    const categoryCounters: Record<string, number> = {};
    for (const prefix of prefixes) {
      const last = await prisma.expense.findFirst({
        where: { chronoCategorie: { startsWith: `${prefix}${year}-` } },
        orderBy: { chronoCategorie: "desc" },
        select: { chronoCategorie: true },
      });
      categoryCounters[prefix] = last ? parseInt(last.chronoCategorie.split("-")[1]) : 0;
    }

    // Map and create expenses
    const created = [];
    for (const row of rows) {
      globalIdx++;
      const type = row.type || detectType(row.libelle);
      const prefix = getCategoryPrefix(type);
      categoryCounters[prefix] = (categoryCounters[prefix] || 0) + 1;
      const categorie = row.categorie || detectCategorie(row.libelle);

      const expense = await prisma.expense.create({
        data: {
          chronoGlobal: `NDF${year}-${String(globalIdx).padStart(3, "0")}`,
          chronoCategorie: `${prefix}${year}-${String(categoryCounters[prefix]).padStart(3, "0")}`,
          label: row.libelle,
          montantHt: row.montant,
          tva: row.tva ?? 20,
          type: type as "NDF" | "FACTURE" | "IK",
          categorie: categorie as "TRANSPORT" | "HEBERGEMENT" | "RESTAURATION" | "FOURNITURES" | "LOGICIEL" | "TELECOM" | "AUTRE",
          source: (row.source || "PRO") as "PRO" | "PERSO",
          transmisComptable: false,
          datePaiement: new Date(row.date),
        },
      });
      created.push(expense);
    }

    return NextResponse.json({ imported: created.length, expenses: created }, { status: 201 });
  } catch (e) {
    console.error("POST /api/expenses/import error:", e);
    return NextResponse.json({ error: "Erreur import" }, { status: 500 });
  }
}
