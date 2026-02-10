// --- Zone types ---
export type Zone = "FRR" | "FRR+" | "Standard";

// --- Client ---
export interface Client {
  id: string;
  nom: string;
  ville: string;
  zone: Zone;
}

// --- Expense types ---
export type ExpenseType = "NDF" | "Facture" | "IK";
export type ExpenseSource = "Pro" | "Perso";

export interface Expense {
  id: string;
  chronoId: string; // format: NDFYY-XXX
  label: string;
  montant_ht: number;
  tva: number;
  type: ExpenseType;
  source: ExpenseSource;
  transmis_comptable: boolean;
}

// --- Revenue ---
export interface Revenue {
  id: string;
  client_id: string;
  montant_ht: number;
  tva: number;
  jours_prestes: number;
  date: string; // ISO date
}
