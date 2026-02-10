import type { ExpenseType, ExpenseCategory, PaymentSource } from "@/generated/prisma/client";

/**
 * DataMapper: transforms structured JSON (from CSV imports like Trésorerie, IK)
 * into database-ready entries.
 */

// --- Raw CSV/JSON input types ---

export interface RawExpenseRow {
  date: string;       // DD/MM/YYYY or YYYY-MM-DD
  libelle: string;
  montant: number;
  tva_rate?: number;
  type?: string;      // NDF, Facture, IK
  categorie?: string;
  source?: string;    // Pro, Perso
  transmis?: boolean;
}

export interface RawIKRow {
  date: string;
  distance_km: number;
  tarif_km?: number;  // defaults to 0.60€
  motif?: string;
}

export interface RawRevenueRow {
  date: string;
  client_nom: string;
  montant_ht: number;
  tva_rate?: number;
  jours: number;
}

// --- Parsing utilities ---

function parseDate(raw: string): Date {
  if (raw.includes("/")) {
    const [d, m, y] = raw.split("/");
    return new Date(`${y}-${m}-${d}`);
  }
  return new Date(raw);
}

function mapExpenseType(raw?: string): ExpenseType {
  const normalized = (raw || "").toUpperCase().trim();
  if (normalized === "IK") return "IK";
  if (normalized === "FACTURE" || normalized === "FAC") return "FACTURE";
  return "NDF";
}

function mapCategory(raw?: string): ExpenseCategory {
  const map: Record<string, ExpenseCategory> = {
    transport: "TRANSPORT",
    hébergement: "HEBERGEMENT",
    hebergement: "HEBERGEMENT",
    restauration: "RESTAURATION",
    fournitures: "FOURNITURES",
    logiciel: "LOGICIEL",
    telecom: "TELECOM",
  };
  return map[(raw || "").toLowerCase().trim()] || "AUTRE";
}

function mapSource(raw?: string): PaymentSource {
  return (raw || "").toLowerCase().trim() === "perso" ? "PERSO" : "PRO";
}

// --- Mappers ---

export function mapExpenseRows(
  rows: RawExpenseRow[],
  startingGlobalIndex: number,
  categoryCounters: Record<string, number>
) {
  return rows.map((row, i) => {
    const type = mapExpenseType(row.type);
    const year = parseDate(row.date).getFullYear().toString().slice(-2);
    const globalIdx = startingGlobalIndex + i + 1;
    const prefix = type === "IK" ? "IK" : type === "FACTURE" ? "FAC" : "NDF";

    categoryCounters[prefix] = (categoryCounters[prefix] || 0) + 1;

    return {
      chronoGlobal: `NDF${year}-${String(globalIdx).padStart(3, "0")}`,
      chronoCategorie: `${prefix}${year}-${String(categoryCounters[prefix]).padStart(3, "0")}`,
      label: row.libelle,
      montantHt: row.montant,
      tva: row.tva_rate ?? 20,
      type,
      categorie: mapCategory(row.categorie),
      source: mapSource(row.source),
      transmisComptable: row.transmis ?? false,
      datePaiement: parseDate(row.date),
    };
  });
}

export function mapIKRows(
  rows: RawIKRow[],
  startingGlobalIndex: number,
  ikCounter: number
) {
  const TARIF_DEFAULT = 0.6;

  return rows.map((row, i) => {
    const year = parseDate(row.date).getFullYear().toString().slice(-2);
    const globalIdx = startingGlobalIndex + i + 1;
    ikCounter++;

    return {
      chronoGlobal: `NDF${year}-${String(globalIdx).padStart(3, "0")}`,
      chronoCategorie: `IK${year}-${String(ikCounter).padStart(3, "0")}`,
      label: row.motif || `IK - ${row.distance_km}km`,
      montantHt: Math.round(row.distance_km * (row.tarif_km ?? TARIF_DEFAULT) * 100) / 100,
      tva: 0,
      type: "IK" as const,
      categorie: "TRANSPORT" as const,
      source: "PERSO" as const,
      transmisComptable: false,
      datePaiement: parseDate(row.date),
    };
  });
}
