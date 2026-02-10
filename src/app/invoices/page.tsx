"use client";

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Header from "@/components/layout/Header";
import PeriodFilter from "@/components/ui/PeriodFilter";
import InvoiceSheet from "@/components/ui/InvoiceSheet";
import { formatCurrency, calculateTTC } from "@/lib/utils";
import {
  Search,
  X,
  Calculator,
  CheckCircle2,
  Clock,
  TrendingUp,
  FileText,
  Upload,
  Check,
  AlertCircle,
  Briefcase,
  Eye,
} from "lucide-react";

// --- Types ---
interface InvoiceRow {
  id: string;
  reference: string;
  montantHt: number;
  tva: number;
  joursPrestes: number;
  tjm: number;
  dateFacture: string;
  datePaiement: string | null;
  payee: boolean;
  notes: string | null;
  client: { nom: string; zone: string };
}

type PeriodFilter_Type = "ALL" | "MOIS" | "TRIMESTRE";

const ZONE_CONFIG: Record<string, { label: string; bg: string; text: string }> = {
  FRR_PLUS: { label: "FRR+", bg: "#7c3aed", text: "#ffffff" },
  FRR: { label: "FRR", bg: "#3b82f6", text: "#ffffff" },
  STANDARD: { label: "Std", bg: "var(--border-color)", text: "var(--text-secondary)" },
};

function formatDate(dateStr: string) {
  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(dateStr));
}

// CSV parser for invoice import
function parseCSV(text: string): Record<string, string>[] {
  const lines = text.trim().split("\n");
  if (lines.length < 2) return [];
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

// --- Main Page ---
export default function InvoicesPage() {
  const [invoices, setInvoices] = useState<InvoiceRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [periodMode, setPeriodMode] = useState<PeriodFilter_Type>("ALL");
  const [mois, setMois] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [sheetInvoice, setSheetInvoice] = useState<InvoiceRow | null>(null);

  // Import
  const [dragOver, setDragOver] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<{ count: number } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchInvoices = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (periodMode === "MOIS") params.set("periode", "mois");
      else if (periodMode === "TRIMESTRE") params.set("periode", "trimestre");
      if (mois) params.set("mois", mois);

      const res = await fetch(`/api/invoices?${params.toString()}`);
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data)) setInvoices(data);
    } catch (err) {
      console.error("fetchInvoices error:", err);
    } finally {
      setLoading(false);
    }
  }, [periodMode, mois]);

  useEffect(() => {
    setLoading(true);
    fetchInvoices();
  }, [fetchInvoices]);

  // Search filtering
  const filtered = useMemo(() => {
    if (!search.trim()) return invoices;
    const q = search.toLowerCase();
    return invoices.filter(
      (inv) =>
        inv.reference.toLowerCase().includes(q) ||
        inv.client.nom.toLowerCase().includes(q) ||
        inv.montantHt.toString().includes(q) ||
        calculateTTC(inv.montantHt, inv.tva).toString().includes(q)
    );
  }, [invoices, search]);

  // --- TVA Tracker KPIs ---
  const tvaACollecter = useMemo(
    () => invoices.reduce((s, inv) => s + inv.montantHt * (inv.tva / 100), 0),
    [invoices]
  );
  const tvaEncaissee = useMemo(
    () =>
      invoices
        .filter((inv) => inv.payee)
        .reduce((s, inv) => s + inv.montantHt * (inv.tva / 100), 0),
    [invoices]
  );
  const resteAEncaisser = useMemo(
    () =>
      invoices
        .filter((inv) => !inv.payee)
        .reduce((s, inv) => s + calculateTTC(inv.montantHt, inv.tva), 0),
    [invoices]
  );
  const totalHT = useMemo(
    () => invoices.reduce((s, inv) => s + inv.montantHt, 0),
    [invoices]
  );
  const nbPayees = useMemo(() => invoices.filter((i) => i.payee).length, [invoices]);
  const nbEnAttente = useMemo(() => invoices.filter((i) => !i.payee).length, [invoices]);

  // Toggle payée
  const handleTogglePayee = async (inv: InvoiceRow) => {
    setTogglingId(inv.id);
    const newPayee = !inv.payee;

    // Optimistic update
    setInvoices((prev) =>
      prev.map((i) =>
        i.id === inv.id
          ? { ...i, payee: newPayee, datePaiement: newPayee ? new Date().toISOString() : null }
          : i
      )
    );

    try {
      await fetch("/api/invoices", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: inv.id, payee: newPayee }),
      });
    } catch (err) {
      console.error("toggle payée error:", err);
      // Revert on error
      setInvoices((prev) =>
        prev.map((i) => (i.id === inv.id ? inv : i))
      );
    } finally {
      setTogglingId(null);
    }
  };

  // Period filter handler
  const handlePeriodChange = (newMois: string | null) => {
    setMois(newMois);
    if (newMois) {
      setPeriodMode("ALL");
    }
  };

  // CSV Import
  const handleCSVImport = async (file: File) => {
    setImporting(true);
    setImportResult(null);
    try {
      const text = await file.text();
      const rows = parseCSV(text);
      if (rows.length === 0) {
        setImporting(false);
        return;
      }

      console.log("Parsed invoice CSV:", rows);
      setImportResult({ count: 0 });
      setTimeout(() => setImportResult(null), 3000);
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

  if (loading) {
    return (
      <>
        <Header title="Factures" />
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
      <Header title="Factures" />
      <div className="p-8 space-y-6">
        {/* --- Period Filters --- */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <PeriodFilter mois={mois} onChange={handlePeriodChange} />

          <div className="flex items-center gap-2">
            {(
              [
                { key: "ALL", label: "Toutes" },
                { key: "MOIS", label: "Mois en cours" },
                { key: "TRIMESTRE", label: "Trimestre" },
              ] as { key: PeriodFilter_Type; label: string }[]
            ).map((f) => {
              const active =
                f.key === "ALL" ? periodMode === "ALL" && !mois : periodMode === f.key;
              return (
                <button
                  key={f.key}
                  onClick={() => {
                    setPeriodMode(f.key);
                    if (f.key !== "ALL") setMois(null);
                  }}
                  className="px-3 py-1.5 rounded-full text-xs font-semibold transition-all"
                  style={{
                    backgroundColor: active ? "var(--button-primary)" : "var(--background-card)",
                    color: active ? "#ffffff" : "var(--text-secondary)",
                    border: `1px solid ${active ? "var(--button-primary)" : "var(--border-color)"}`,
                  }}
                >
                  {f.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* --- TVA Tracker Cards --- */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* CA HT */}
          <div
            className="rounded-xl p-5 border"
            style={{ backgroundColor: "var(--background-card)", borderColor: "var(--border-color)" }}
          >
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-medium uppercase tracking-wider" style={{ color: "var(--text-secondary)" }}>
                CA HT
              </p>
              <TrendingUp size={16} style={{ color: "var(--status-success)" }} />
            </div>
            <p className="text-2xl font-bold" style={{ color: "var(--text-primary)" }}>
              {formatCurrency(totalHT)}
            </p>
            <div className="flex items-center gap-3 mt-2 text-xs" style={{ color: "var(--text-secondary)" }}>
              <span>{invoices.length} facture{invoices.length > 1 ? "s" : ""}</span>
            </div>
          </div>

          {/* TVA à collecter */}
          <div
            className="rounded-xl p-5 border"
            style={{ backgroundColor: "var(--background-card)", borderColor: "var(--border-color)" }}
          >
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-medium uppercase tracking-wider" style={{ color: "var(--text-secondary)" }}>
                TVA à collecter
              </p>
              <Calculator size={16} style={{ color: "var(--status-warning)" }} />
            </div>
            <p className="text-2xl font-bold" style={{ color: "var(--status-warning)" }}>
              {formatCurrency(tvaACollecter)}
            </p>
            <div className="mt-2 h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: "var(--border-color)" }}>
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: tvaACollecter > 0 ? `${(tvaEncaissee / tvaACollecter) * 100}%` : "0%",
                  backgroundColor: "var(--status-success)",
                }}
              />
            </div>
            <p className="text-[10px] mt-1" style={{ color: "var(--text-secondary)" }}>
              {tvaACollecter > 0
                ? `${Math.round((tvaEncaissee / tvaACollecter) * 100)}% encaissée`
                : "Aucune TVA"}
            </p>
          </div>

          {/* TVA encaissée */}
          <div
            className="rounded-xl p-5 border"
            style={{ backgroundColor: "var(--background-card)", borderColor: "var(--border-color)" }}
          >
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-medium uppercase tracking-wider" style={{ color: "var(--text-secondary)" }}>
                TVA encaissée
              </p>
              <CheckCircle2 size={16} style={{ color: "var(--status-success)" }} />
            </div>
            <p className="text-2xl font-bold" style={{ color: "var(--status-success)" }}>
              {formatCurrency(tvaEncaissee)}
            </p>
            <p className="text-xs mt-2" style={{ color: "var(--text-secondary)" }}>
              {nbPayees} facture{nbPayees > 1 ? "s" : ""} payée{nbPayees > 1 ? "s" : ""}
            </p>
          </div>

          {/* Reste à encaisser TTC */}
          <div
            className="rounded-xl p-5 border"
            style={{ backgroundColor: "var(--background-card)", borderColor: "var(--border-color)" }}
          >
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-medium uppercase tracking-wider" style={{ color: "var(--text-secondary)" }}>
                Reste à encaisser
              </p>
              <Clock size={16} style={{ color: "var(--status-danger)" }} />
            </div>
            <p className="text-2xl font-bold" style={{ color: nbEnAttente > 0 ? "var(--status-danger)" : "var(--text-primary)" }}>
              {formatCurrency(resteAEncaisser)}
            </p>
            <p className="text-xs mt-2" style={{ color: "var(--text-secondary)" }}>
              {nbEnAttente} en attente (TTC)
            </p>
          </div>
        </div>

        {/* --- Search + Import --- */}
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
              placeholder="Rechercher par n° facture, client, montant..."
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

          {/* CSV Import zone (compact) */}
          <div
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl border cursor-pointer transition-all text-sm"
            style={{
              borderColor: dragOver ? "var(--button-primary)" : "var(--border-color)",
              backgroundColor: dragOver ? "rgba(99, 102, 241, 0.05)" : "var(--background-card)",
              color: "var(--text-secondary)",
            }}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleCSVImport(file);
                e.target.value = "";
              }}
              className="hidden"
            />
            {importing ? (
              <div className="w-4 h-4 border-2 border-t-transparent rounded-full animate-spin" style={{ borderColor: "var(--button-primary)", borderTopColor: "transparent" }} />
            ) : importResult ? (
              <Check size={16} style={{ color: "var(--status-success)" }} />
            ) : (
              <Upload size={16} />
            )}
            <span className="text-xs font-medium">
              {importing ? "Import..." : importResult ? "Importé" : "Importer CSV"}
            </span>
          </div>
        </div>

        {/* --- Invoices Table --- */}
        <div
          className="rounded-xl border overflow-hidden"
          style={{ backgroundColor: "var(--background-card)", borderColor: "var(--border-color)" }}
        >
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b" style={{ borderColor: "var(--border-color)" }}>
                  {[
                    "N° Facture",
                    "Date",
                    "Client",
                    "Zone",
                    "Jours",
                    "TJM",
                    "Montant HT",
                    "TVA",
                    "Montant TTC",
                    "Statut",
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
                    <td colSpan={11} className="py-12 text-center">
                      <AlertCircle size={32} className="mx-auto mb-2" style={{ color: "var(--border-color)" }} />
                      <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
                        {search
                          ? "Aucune facture ne correspond à votre recherche"
                          : "Aucune facture pour cette période"}
                      </p>
                    </td>
                  </tr>
                ) : (
                  filtered.map((inv) => {
                    const zc = ZONE_CONFIG[inv.client.zone] || ZONE_CONFIG.STANDARD;
                    const ttc = calculateTTC(inv.montantHt, inv.tva);
                    const tvaAmount = inv.montantHt * (inv.tva / 100);
                    const isFromPipeline = inv.notes?.includes("Converti depuis deal");
                    const isToggling = togglingId === inv.id;

                    return (
                      <tr
                        key={inv.id}
                        className="border-b last:border-b-0 transition-colors"
                        style={{ borderColor: "var(--border-color)" }}
                      >
                        {/* N° Facture */}
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-bold" style={{ color: "var(--button-primary)" }}>
                              {inv.reference}
                            </span>
                            {isFromPipeline && (
                              <span
                                className="flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] font-bold"
                                style={{ backgroundColor: "rgba(99, 102, 241, 0.08)", color: "var(--button-primary)" }}
                              >
                                <Briefcase size={8} />
                                Pipeline
                              </span>
                            )}
                          </div>
                        </td>
                        {/* Date */}
                        <td className="px-4 py-3 text-xs tabular-nums" style={{ color: "var(--text-secondary)" }}>
                          {formatDate(inv.dateFacture)}
                        </td>
                        {/* Client */}
                        <td className="px-4 py-3 font-medium" style={{ color: "var(--text-primary)" }}>
                          {inv.client.nom}
                        </td>
                        {/* Zone */}
                        <td className="px-4 py-3">
                          <span
                            className="px-2 py-0.5 rounded text-[10px] font-bold"
                            style={{ backgroundColor: zc.bg, color: zc.text }}
                          >
                            {zc.label}
                          </span>
                        </td>
                        {/* Jours */}
                        <td className="px-4 py-3 tabular-nums" style={{ color: "var(--text-primary)" }}>
                          {inv.joursPrestes}
                        </td>
                        {/* TJM */}
                        <td className="px-4 py-3 tabular-nums text-xs" style={{ color: "var(--text-secondary)" }}>
                          {formatCurrency(inv.tjm)}
                        </td>
                        {/* Montant HT */}
                        <td className="px-4 py-3 font-medium tabular-nums" style={{ color: "var(--text-primary)" }}>
                          {formatCurrency(inv.montantHt)}
                        </td>
                        {/* TVA */}
                        <td className="px-4 py-3 tabular-nums text-xs" style={{ color: "var(--text-secondary)" }}>
                          <div>
                            <span>{inv.tva}%</span>
                            <span className="block text-[10px]" style={{ color: "var(--status-warning)" }}>
                              {formatCurrency(tvaAmount)}
                            </span>
                          </div>
                        </td>
                        {/* Montant TTC */}
                        <td className="px-4 py-3 font-bold tabular-nums" style={{ color: "var(--text-primary)" }}>
                          {formatCurrency(ttc)}
                        </td>
                        {/* Statut toggle */}
                        <td className="px-4 py-3">
                          <button
                            onClick={() => handleTogglePayee(inv)}
                            disabled={isToggling}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all"
                            style={{
                              backgroundColor: inv.payee
                                ? "rgba(34, 197, 94, 0.1)"
                                : "rgba(239, 68, 68, 0.08)",
                              color: inv.payee
                                ? "var(--status-success)"
                                : "var(--status-danger)",
                            }}
                          >
                            {isToggling ? (
                              <div className="w-3 h-3 border-2 border-t-transparent rounded-full animate-spin" style={{ borderColor: "currentColor", borderTopColor: "transparent" }} />
                            ) : inv.payee ? (
                              <CheckCircle2 size={13} />
                            ) : (
                              <Clock size={13} />
                            )}
                            {inv.payee ? "Payée" : "En attente"}
                          </button>
                        </td>
                        {/* Actions */}
                        <td className="px-3 py-3">
                          <button
                            onClick={() => setSheetInvoice(inv)}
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

        {/* --- Bottom Summary --- */}
        {filtered.length > 0 && (
          <div
            className="flex items-center justify-between px-5 py-3 rounded-xl border text-xs"
            style={{ backgroundColor: "var(--background-card)", borderColor: "var(--border-color)" }}
          >
            <div className="flex items-center gap-4">
              <span style={{ color: "var(--text-secondary)" }}>
                <strong style={{ color: "var(--text-primary)" }}>{filtered.length}</strong> facture{filtered.length > 1 ? "s" : ""}
              </span>
              <div className="w-px h-3" style={{ backgroundColor: "var(--border-color)" }} />
              <span style={{ color: "var(--text-secondary)" }}>
                HT: <strong style={{ color: "var(--text-primary)" }}>{formatCurrency(filtered.reduce((s, i) => s + i.montantHt, 0))}</strong>
              </span>
              <div className="w-px h-3" style={{ backgroundColor: "var(--border-color)" }} />
              <span style={{ color: "var(--text-secondary)" }}>
                TTC: <strong style={{ color: "var(--text-primary)" }}>{formatCurrency(filtered.reduce((s, i) => s + calculateTTC(i.montantHt, i.tva), 0))}</strong>
              </span>
            </div>
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1" style={{ color: "var(--status-success)" }}>
                <CheckCircle2 size={12} />
                {filtered.filter((i) => i.payee).length} payée{filtered.filter((i) => i.payee).length > 1 ? "s" : ""}
              </span>
              <span className="flex items-center gap-1" style={{ color: "var(--status-danger)" }}>
                <Clock size={12} />
                {filtered.filter((i) => !i.payee).length} en attente
              </span>
            </div>
          </div>
        )}
      </div>

      {/* --- Invoice Detail Sheet --- */}
      <AnimatePresence>
        {sheetInvoice && (
          <InvoiceSheet
            invoice={sheetInvoice}
            onClose={() => setSheetInvoice(null)}
            onUpdated={() => {
              fetchInvoices();
            }}
          />
        )}
      </AnimatePresence>
    </>
  );
}
