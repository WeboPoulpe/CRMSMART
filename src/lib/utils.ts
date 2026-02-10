/**
 * Calculate TTC from HT and TVA rate.
 */
export function calculateTTC(montant_ht: number, tva: number): number {
  return Math.round((montant_ht * (1 + tva / 100)) * 100) / 100;
}

/**
 * Calculate TVA amount from HT and TVA rate.
 */
export function calculateTVAAmount(montant_ht: number, tva: number): number {
  return Math.round((montant_ht * tva / 100) * 100) / 100;
}

/**
 * Generate a ChronoId for expenses.
 * Format: NDFYY-XXX (e.g., NDF25-001)
 */
export function generateChronoId(year: number, index: number): string {
  const yy = String(year).slice(-2);
  const xxx = String(index).padStart(3, "0");
  return `NDF${yy}-${xxx}`;
}

/**
 * Format a number as EUR currency.
 */
export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
  }).format(amount);
}

/**
 * Format a date string to French locale.
 */
export function formatDate(date: string): string {
  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(date));
}
