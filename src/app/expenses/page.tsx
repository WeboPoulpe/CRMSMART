"use client";

import { useState, useEffect, useCallback, useMemo, useRef, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import Header from "@/components/layout/Header";
import AddExpenseSheet from "@/components/ui/AddExpenseSheet";
import ExpenseSheet from "@/components/ui/ExpenseSheet";
import { formatCurrency, calculateTTC, calculateTVAAmount } from "@/lib/utils";
import {
  Check,
  X,
  Upload,
  FileSpreadsheet,
  Plus,
  Filter,
  CheckSquare,
  Square,
  Send,
  AlertCircle,
  Search,
  Eye,
  Trash2,
  Repeat,
} from "lucide-react";

// --- Types ---
interface ExpenseRow {
  id: string;
  chronoGlobal: string;
  chronoCategorie: string;
  label: string;
  montantHt: number;
  tva: number;
  type: string;
  categorie: string;
  source: string;
  transmisComptable: boolean;
  datePaiement: string;
  km: number | null;
  trajet: string | null;
  notes: string | null;
  recurringExpenseId: string | null;
}

type QuickFilter = "ALL" | "A_TRANSMETTRE";

const typeColors: Record<string, { bg: string; text: string }> = {
  NDF: { bg: "#dbeafe", text: "#1d4ed8" },
  FACTURE: { bg: "#fef3c7", text: "#b45309" },
  IK: { bg: "#f3e8ff", text: "#7c3aed" },
};

const sourceColors: Record<string, { bg: string; text: string }> = {
  PRO: { bg: "#dcfce7", text: "#16a34a" },
  PERSO: { bg: "#fee2e2", text: "#dc2626" },
};

function formatDate(dateStr: string) {
  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(dateStr));
}

// --- CSV Parser ---
function parseCSV(text: string): Record<string, string>[] {
  const lines = text.trim().split("\n");
  if (lines.length < 2) return [];

  // Detect separator
  const sep = lines[0].includes(";") ? ";" : ",";
  const headers = lines[0].split(sep).map((h) => h.trim().replace(/^"|"$/g, ""));

  return lines.slice(1).map((line) => {
    const values = line.split(sep).map((v) => v.trim().replace(/^"|"$/g, ""));
    const obj: Record<string, string> = {};
    headers.forEach((h, i) => {
      obj[h] = values[i] || "";
    });
    return obj;
  });
}

function mapTiimeRow(row: Record<string, string>) {
  // Try common Tiime CSV column names
  const date =
    row["Date"] || row["date"] || row["Date de paiement"] || new Date().toISOString().split("T")[0];
  const libelle =
    row["Libellé"] || row["libelle"] || row["Libelle"] || row["Description"] || row["description"] || "Import";
  const montantRaw =
    row["Montant HT"] || row["montant_ht"] || row["Montant"] || row["montant"] || "0";
  const montant = parseFloat(montantRaw.replace(",", ".").replace(/[^0-9.\-]/g, "")) || 0;
  const tvaRaw = row["TVA"] || row["tva"] || row["Taux TVA"] || "20";
  const tva = parseFloat(tvaRaw.replace(",", ".").replace(/[^0-9.]/g, "")) || 20;

  // Auto-detect category for Parking/Péage
  const lower = libelle.toLowerCase();
  let categorie = "";
  if (lower.includes("parking") || lower.includes("péage") || lower.includes("peage")) {
    categorie = "TRANSPORT";
  }

  return {
    date,
    libelle,
    montant: Math.abs(montant),
    tva,
    type: "",
    categorie,
    source: "PRO",
  };
}

// --- Main Page ---
export default function ExpensesPage() {
  return (
    <Suspense>
      <ExpensesPageInner />
    </Suspense>
  );
}

function ExpensesPageInner() {
  const searchParams = useSearchParams();
  const initialFilter = searchParams.get("filter") === "a_transmettre" ? "A_TRANSMETTRE" as QuickFilter : "ALL" as QuickFilter;

  const [expenses, setExpenses] = useState<ExpenseRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [quickFilter, setQuickFilter] = useState<QuickFilter>(initialFilter);
  const [search, setSearch] = useState("");
  const [showAddSheet, setShowAddSheet] = useState(false);
  const [sheetExpense, setSheetExpense] = useState<ExpenseRow | null>(null);
  const [bulkUpdating, setBulkUpdating] = useState(false);
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);

  // Dropzone state
  const [dragOver, setDragOver] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<{ count: number } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchExpenses = useCallback(async () => {
    try {
      const res = await fetch("/api/expenses");
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data)) setExpenses(data);
    } catch (err) {
      console.error("fetchExpenses error:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchExpenses();
  }, [fetchExpenses]);

  // Filtered list
  const filtered = useMemo(() => {
    let result = expenses;

    // Quick filter
    if (quickFilter === "A_TRANSMETTRE") {
      result = result.filter((e) => !e.transmisComptable);
    }

    // Search
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (e) =>
          e.label.toLowerCase().includes(q) ||
          e.chronoGlobal.toLowerCase().includes(q) ||
          e.chronoCategorie.toLowerCase().includes(q) ||
          e.type.toLowerCase().includes(q) ||
          e.categorie.toLowerCase().includes(q) ||
          e.montantHt.toString().includes(q) ||
          (e.trajet && e.trajet.toLowerCase().includes(q))
      );
    }

    return result;
  }, [expenses, quickFilter, search]);

  // Summary stats
  const totalHT = useMemo(() => filtered.reduce((s, e) => s + e.montantHt, 0), [filtered]);
  const totalTVA = useMemo(
    () => filtered.reduce((s, e) => s + calculateTVAAmount(e.montantHt, e.tva), 0),
    [filtered]
  );
  const nonTransmisCount = useMemo(
    () => expenses.filter((e) => !e.transmisComptable).length,
    [expenses]
  );

  // --- Selection ---
  const toggleSelect = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selected.size === filtered.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(filtered.map((e) => e.id)));
    }
  };

  const handleBulkTransmit = async () => {
    if (selected.size === 0) return;
    setBulkUpdating(true);
    try {
      const res = await fetch("/api/expenses", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ids: Array.from(selected),
          transmisComptable: true,
        }),
      });
      if (res.ok) {
        setSelected(new Set());
        await fetchExpenses();
      }
    } catch (err) {
      console.error("bulk transmit error:", err);
    } finally {
      setBulkUpdating(false);
    }
  };

  const handleBulkDelete = async () => {
    if (selected.size === 0) return;
    setBulkDeleting(true);
    try {
      const ids = Array.from(selected).join(",");
      const res = await fetch(`/api/expenses?ids=${ids}`, { method: "DELETE" });
      if (res.ok) {
        setExpenses((prev) => prev.filter((e) => !selected.has(e.id)));
        setSelected(new Set());
        setConfirmBulkDelete(false);
      }
    } catch (err) {
      console.error("bulk delete error:", err);
    } finally {
      setBulkDeleting(false);
    }
  };

  // --- CSV Import ---
  const handleCSVImport = async (file: File) => {
    setImporting(true);
    setImportResult(null);
    try {
      const text = await file.text();
      const csvRows = parseCSV(text);
      if (csvRows.length === 0) {
        setImporting(false);
        return;
      }

      const mapped = csvRows.map(mapTiimeRow);

      const res = await fetch("/api/expenses/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rows: mapped }),
      });

      if (res.ok) {
        const data = await res.json();
        setImportResult({ count: data.imported });
        await fetchExpenses();
        setTimeout(() => setImportResult(null), 4000);
      }
    } catch (err) {
      console.error("CSV import error:", err);
    } finally {
      setImporting(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file && (file.name.endsWith(".csv") || file.type === "text/csv")) {
      handleCSVImport(file);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleCSVImport(file);
    e.target.value = "";
  };

  if (loading) {
    return (
      <>
        <Header title="Dépenses" />
        <div className="p-8 flex items-center justify-center h-64">
          <div className="flex items-center gap-3">
            <div className="w-5 h-5 border-2 border-t-transparent rounded-full animate-spin" style={{ borderColor: "var(--button-primary)", borderTopColor: "transparent" }} />
            <p style={{ color: "var(--text-secondary)" }}>Chargement...</p>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <Header title="Dépenses" />
      <div className="p-8 space-y-6">
        {/* --- Dropzone --- */}
        <div
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className="relative rounded-2xl border-2 border-dashed p-6 text-center cursor-pointer transition-all"
          style={{
            borderColor: dragOver ? "var(--button-primary)" : "var(--border-color)",
            backgroundColor: dragOver ? "rgba(99, 102, 241, 0.05)" : "var(--background-card)",
          }}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv"
            onChange={handleFileSelect}
            className="hidden"
          />

          {importing ? (
            <div className="flex items-center justify-center gap-3">
              <div className="w-5 h-5 border-2 border-t-transparent rounded-full animate-spin" style={{ borderColor: "var(--button-primary)", borderTopColor: "transparent" }} />
              <p className="text-sm font-medium" style={{ color: "var(--text-primary)" }}>
                Import en cours...
              </p>
            </div>
          ) : importResult ? (
            <div className="flex items-center justify-center gap-2">
              <Check size={18} style={{ color: "var(--status-success)" }} />
              <p className="text-sm font-medium" style={{ color: "var(--status-success)" }}>
                {importResult.count} dépense{importResult.count > 1 ? "s" : ""} importée{importResult.count > 1 ? "s" : ""} !
              </p>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <div
                className="p-3 rounded-xl"
                style={{ backgroundColor: "rgba(99, 102, 241, 0.08)" }}
              >
                {dragOver ? <FileSpreadsheet size={24} style={{ color: "var(--button-primary)" }} /> : <Upload size={24} style={{ color: "var(--text-secondary)" }} />}
              </div>
              <div>
                <p className="text-sm font-medium" style={{ color: "var(--text-primary)" }}>
                  {dragOver ? "Déposez votre fichier CSV ici" : "Importer depuis Tiime"}
                </p>
                <p className="text-xs mt-0.5" style={{ color: "var(--text-secondary)" }}>
                  Glissez-déposez un CSV ou cliquez pour sélectionner
                </p>
              </div>
            </div>
          )}
        </div>

        {/* --- Search Bar + Filters + Add --- */}
        <div className="flex flex-col md:flex-row md:items-center gap-4">
          {/* Search */}
          <div className="relative flex-1 max-w-md">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2"
              style={{ color: "var(--text-secondary)" }}
            />
            <input
              type="text"
              placeholder="Rechercher par libellé, chrono, montant..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-9 py-2.5 rounded-xl border text-sm outline-none transition-all focus:ring-2"
              style={{
                backgroundColor: "var(--background-card)",
                borderColor: "var(--border-color)",
                color: "var(--text-primary)",
              }}
            />
            {search && (
              <button
                onClick={() => setSearch("")}
                className="absolute right-3 top-1/2 -translate-y-1/2"
                style={{ color: "var(--text-secondary)" }}
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Quick Filters */}
          <div className="flex items-center gap-2">
            <Filter size={14} style={{ color: "var(--text-secondary)" }} />
              {[
                { key: "ALL" as QuickFilter, label: "Toutes" },
                { key: "A_TRANSMETTRE" as QuickFilter, label: "À transmettre" },
              ].map((f) => {
                const active = quickFilter === f.key;
                return (
                  <button
                    key={f.key}
                    onClick={() => { setQuickFilter(f.key); setSelected(new Set()); }}
                    className="px-3 py-1.5 rounded-full text-xs font-semibold transition-all"
                    style={{
                      backgroundColor: active ? "var(--button-primary)" : "var(--background-card)",
                      color: active ? "#ffffff" : "var(--text-secondary)",
                      border: `1px solid ${active ? "var(--button-primary)" : "var(--border-color)"}`,
                    }}
                  >
                    {f.label}
                    {f.key === "A_TRANSMETTRE" && nonTransmisCount > 0 && (
                      <span className="ml-1.5 px-1.5 py-0.5 rounded-full text-[10px]" style={{
                        backgroundColor: active ? "rgba(255,255,255,0.2)" : "var(--status-danger)",
                        color: active ? "#fff" : "#fff",
                      }}>
                        {nonTransmisCount}
                      </span>
                    )}
                  </button>
                );
              })}
          </div>

          {/* Add button */}
          <button
            onClick={() => setShowAddSheet(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white transition-all hover:scale-105 flex-shrink-0"
            style={{ backgroundColor: "var(--button-primary)" }}
          >
            <Plus size={16} />
            Nouvelle dépense
          </button>
        </div>

        {/* --- Summary Cards --- */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { label: "Total HT", value: formatCurrency(totalHT), color: "var(--text-primary)" },
            { label: "Total TVA", value: formatCurrency(totalTVA), color: "var(--status-warning)" },
            { label: "Total TTC", value: formatCurrency(totalHT + totalTVA), color: "var(--status-success)" },
          ].map((card) => (
            <div
              key={card.label}
              className="rounded-xl p-5 border"
              style={{
                backgroundColor: "var(--background-card)",
                borderColor: "var(--border-color)",
              }}
            >
              <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
                {card.label}
              </p>
              <p className="text-xl font-bold mt-1" style={{ color: card.color }}>
                {card.value}
              </p>
            </div>
          ))}
        </div>

        {/* --- Expenses Table --- */}
        <div
          className="rounded-xl border overflow-hidden"
          style={{
            backgroundColor: "var(--background-card)",
            borderColor: "var(--border-color)",
          }}
        >
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b" style={{ borderColor: "var(--border-color)" }}>
                  {/* Checkbox header */}
                  <th className="px-3 py-3 w-10">
                    <button onClick={toggleSelectAll} className="flex items-center justify-center">
                      {selected.size === filtered.length && filtered.length > 0 ? (
                        <CheckSquare size={16} style={{ color: "var(--button-primary)" }} />
                      ) : (
                        <Square size={16} style={{ color: "var(--text-secondary)" }} />
                      )}
                    </button>
                  </th>
                  {[
                    "Date",
                    "Chrono",
                    "Cat.",
                    "Libellé",
                    "Type",
                    "Source",
                    "Montant HT",
                    "TVA",
                    "TTC",
                    "Comptable",
                    "",
                  ].map((h, i) => (
                    <th
                      key={`${h}-${i}`}
                      className={`text-left px-4 py-3 font-medium text-xs uppercase tracking-wider ${!h ? "w-10" : ""}`}
                      style={{ color: "var(--text-secondary)" }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={12} className="py-12 text-center">
                      <AlertCircle size={32} className="mx-auto mb-2" style={{ color: "var(--border-color)" }} />
                      <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
                        {search
                          ? "Aucune dépense ne correspond à votre recherche"
                          : quickFilter === "A_TRANSMETTRE"
                          ? "Toutes les dépenses ont été transmises !"
                          : "Aucune dépense"}
                      </p>
                    </td>
                  </tr>
                ) : (
                  filtered.map((expense) => {
                    const tc = typeColors[expense.type] || typeColors.NDF;
                    const sc = sourceColors[expense.source] || sourceColors.PRO;
                    const isSelected = selected.has(expense.id);

                    return (
                      <tr
                        key={expense.id}
                        className="border-b last:border-b-0 transition-colors"
                        style={{
                          borderColor: "var(--border-color)",
                          backgroundColor: isSelected
                            ? "rgba(99, 102, 241, 0.06)"
                            : "transparent",
                        }}
                      >
                        {/* Checkbox */}
                        <td className="px-3 py-3">
                          <button
                            onClick={() => toggleSelect(expense.id)}
                            className="flex items-center justify-center"
                          >
                            {isSelected ? (
                              <CheckSquare size={16} style={{ color: "var(--button-primary)" }} />
                            ) : (
                              <Square size={16} style={{ color: "var(--border-color)" }} />
                            )}
                          </button>
                        </td>
                        {/* Date */}
                        <td className="px-4 py-3 text-xs" style={{ color: "var(--text-secondary)" }}>
                          {formatDate(expense.datePaiement)}
                        </td>
                        {/* Chrono Global */}
                        <td className="px-4 py-3 font-mono text-xs" style={{ color: "var(--text-secondary)" }}>
                          {expense.chronoGlobal}
                        </td>
                        {/* Chrono Catégorie */}
                        <td className="px-4 py-3 font-mono text-xs" style={{ color: "var(--button-primary)" }}>
                          {expense.chronoCategorie}
                        </td>
                        {/* Libellé */}
                        <td className="px-4 py-3 font-medium max-w-[200px]" style={{ color: "var(--text-primary)" }}>
                          <div className="flex items-center gap-1.5">
                            <span className="truncate">{expense.label}</span>
                            {expense.km && (
                              <span className="text-[10px] font-normal flex-shrink-0" style={{ color: "var(--text-secondary)" }}>
                                ({expense.km} km)
                              </span>
                            )}
                            {expense.recurringExpenseId && (
                              <span
                                className="flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[9px] font-bold flex-shrink-0"
                                style={{ backgroundColor: "#f0fdf4", color: "#16a34a" }}
                              >
                                <Repeat size={8} />
                                Auto
                              </span>
                            )}
                          </div>
                        </td>
                        {/* Type */}
                        <td className="px-4 py-3">
                          <span
                            className="px-2 py-0.5 rounded-full text-[10px] font-bold"
                            style={{ backgroundColor: tc.bg, color: tc.text }}
                          >
                            {expense.type}
                          </span>
                        </td>
                        {/* Source */}
                        <td className="px-4 py-3">
                          <span
                            className="px-2 py-0.5 rounded-full text-[10px] font-bold"
                            style={{ backgroundColor: sc.bg, color: sc.text }}
                          >
                            {expense.source}
                          </span>
                        </td>
                        {/* Montant HT */}
                        <td className="px-4 py-3 font-medium" style={{ color: "var(--text-primary)" }}>
                          {formatCurrency(expense.montantHt)}
                        </td>
                        {/* TVA */}
                        <td className="px-4 py-3 text-xs" style={{ color: "var(--text-secondary)" }}>
                          {expense.tva}%
                        </td>
                        {/* TTC */}
                        <td className="px-4 py-3 font-medium" style={{ color: "var(--text-primary)" }}>
                          {formatCurrency(calculateTTC(expense.montantHt, expense.tva))}
                        </td>
                        {/* Comptable */}
                        <td className="px-4 py-3">
                          {expense.transmisComptable ? (
                            <div className="flex items-center gap-1">
                              <Check size={14} style={{ color: "var(--status-success)" }} />
                              <span className="text-[10px]" style={{ color: "var(--status-success)" }}>Transmis</span>
                            </div>
                          ) : (
                            <div className="flex items-center gap-1">
                              <X size={14} style={{ color: "var(--status-danger)" }} />
                              <span className="text-[10px]" style={{ color: "var(--status-danger)" }}>En attente</span>
                            </div>
                          )}
                        </td>
                        {/* Actions */}
                        <td className="px-3 py-3">
                          <button
                            onClick={() => setSheetExpense(expense)}
                            className="p-1.5 rounded-lg transition-all opacity-60 hover:opacity-100"
                            style={{ color: "var(--button-primary)" }}
                            title="Voir / Modifier"
                          >
                            <Eye size={15} />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* --- Floating Action Bar --- */}
      <AnimatePresence>
        {selected.size > 0 && (
          <motion.div
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-4 px-6 py-3 rounded-2xl border shadow-2xl"
            style={{
              backgroundColor: "var(--background-card)",
              borderColor: "var(--border-color)",
              boxShadow: "0 20px 60px rgba(0,0,0,0.2)",
            }}
          >
            <span className="text-sm font-medium" style={{ color: "var(--text-primary)" }}>
              <span className="font-bold" style={{ color: "var(--button-primary)" }}>
                {selected.size}
              </span>
              {" "}dépense{selected.size > 1 ? "s" : ""} sélectionnée{selected.size > 1 ? "s" : ""}
            </span>

            <div className="w-px h-5" style={{ backgroundColor: "var(--border-color)" }} />

            <button
              onClick={handleBulkTransmit}
              disabled={bulkUpdating}
              className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-white transition-all hover:scale-105 disabled:opacity-50"
              style={{ backgroundColor: "var(--status-success)" }}
            >
              <Send size={14} />
              {bulkUpdating ? "En cours..." : "Marquer comme transmis"}
            </button>

            {confirmBulkDelete ? (
              <>
                <button
                  onClick={handleBulkDelete}
                  disabled={bulkDeleting}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-white transition-all disabled:opacity-50"
                  style={{ backgroundColor: "var(--status-danger)" }}
                >
                  {bulkDeleting ? "..." : "Confirmer la suppression"}
                </button>
                <button
                  onClick={() => setConfirmBulkDelete(false)}
                  className="text-xs font-medium px-2"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Annuler
                </button>
              </>
            ) : (
              <button
                onClick={() => setConfirmBulkDelete(true)}
                className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all hover:scale-105"
                style={{
                  backgroundColor: "rgba(239, 68, 68, 0.1)",
                  color: "var(--status-danger)",
                }}
              >
                <Trash2 size={14} />
                Supprimer
              </button>
            )}

            <button
              onClick={() => { setSelected(new Set()); setConfirmBulkDelete(false); }}
              className="p-2 rounded-lg transition-colors"
              style={{ color: "var(--text-secondary)" }}
            >
              <X size={16} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* --- Add Expense Sheet --- */}
      <AnimatePresence>
        {showAddSheet && (
          <AddExpenseSheet
            onClose={() => setShowAddSheet(false)}
            onCreated={() => {
              setShowAddSheet(false);
              fetchExpenses();
            }}
          />
        )}
      </AnimatePresence>

      {/* --- Expense Detail Sheet --- */}
      <AnimatePresence>
        {sheetExpense && (
          <ExpenseSheet
            expense={sheetExpense}
            onClose={() => setSheetExpense(null)}
            onUpdated={() => {
              fetchExpenses();
            }}
          />
        )}
      </AnimatePresence>
    </>
  );
}
