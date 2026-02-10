"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import Header from "@/components/layout/Header";
import PeriodFilter from "@/components/ui/PeriodFilter";
import { formatCurrency } from "@/lib/utils";
import {
  TrendingUp,
  TrendingDown,
  Calculator,
  Receipt,
  FileSpreadsheet,
  Download,
  CheckCircle2,
  Circle,
  Send,
  ArrowRight,
  Loader2,
  Car,
  AlertTriangle,
  Calendar,
} from "lucide-react";

// --- Types ---
type PeriodeType = "mois" | "trimestre" | "annee" | null;

interface ComptaStats {
  totalRevenusHT: number;
  totalDepensesHT: number;
  tvaCollectee: number;
  tvaDeductible: number;
  netAPayer: number;
  resultatNet: number;
  transmisCount: number;
  nonTransmisCount: number;
  totalExpenses: number;
  invoiceCount: number;
  ikCount: number;
  importedCount: number;
}

interface ComptaData {
  stats: ComptaStats;
  invoices: Array<{ id: string; reference: string; payee: boolean }>;
  expenses: Array<{ id: string; type: string; transmisComptable: boolean }>;
}

// --- Checklist items ---
interface CheckItem {
  id: string;
  label: string;
  description: string;
  autoCheck: (data: ComptaData) => boolean;
}

const CHECKLIST_ITEMS: CheckItem[] = [
  {
    id: "factures",
    label: "Toutes les factures du mois sont saisies",
    description: "Vérifiez que chaque prestation a bien été facturée",
    autoCheck: (data) => data.stats.invoiceCount > 0,
  },
  {
    id: "ik",
    label: "Tous les IK sont pointés",
    description: "Les indemnités kilométriques doivent être à jour",
    autoCheck: () => false, // Manual check only
  },
  {
    id: "tiime",
    label: "Les justificatifs Tiime sont importés",
    description: "Import CSV des dépenses depuis Tiime",
    autoCheck: (data) => data.stats.importedCount > 0,
  },
];

// --- Main Page ---
export default function ComptaPage() {
  const router = useRouter();

  // Period state
  const [periode, setPeriode] = useState<PeriodeType>("mois");
  const [mois, setMois] = useState<string | null>(null);

  // Data state
  const [data, setData] = useState<ComptaData | null>(null);
  const [loading, setLoading] = useState(true);

  // Checklist state (manual overrides)
  const [manualChecks, setManualChecks] = useState<Record<string, boolean>>({});

  // Export state
  const [exporting, setExporting] = useState(false);
  const [sendingEmail, setSendingEmail] = useState(false);
  const [emailSent, setEmailSent] = useState(false);

  // Fetch data
  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (mois) {
        params.set("mois", mois);
      } else if (periode) {
        params.set("periode", periode);
      }
      const res = await fetch(`/api/compta?${params}`);
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } catch (err) {
      console.error("Fetch compta error:", err);
    } finally {
      setLoading(false);
    }
  }, [periode, mois]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Period handler
  const handlePeriodeChange = (type: PeriodeType) => {
    setPeriode(type);
    setMois(null);
    setEmailSent(false);
  };

  const handleMoisChange = (m: string | null) => {
    setMois(m);
    setPeriode(null);
    setEmailSent(false);
  };

  // Checklist logic
  const checklistState = useMemo(() => {
    if (!data) return CHECKLIST_ITEMS.map((item) => ({ ...item, checked: false }));
    return CHECKLIST_ITEMS.map((item) => ({
      ...item,
      checked: manualChecks[item.id] ?? item.autoCheck(data),
    }));
  }, [data, manualChecks]);

  const allChecked = checklistState.every((item) => item.checked);
  const checkedCount = checklistState.filter((item) => item.checked).length;

  const toggleCheck = (id: string) => {
    setManualChecks((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  // Export handler
  const handleExport = async () => {
    setExporting(true);
    try {
      const params = new URLSearchParams();
      if (mois) {
        params.set("mois", mois);
      } else if (periode) {
        params.set("periode", periode);
      }
      const res = await fetch(`/api/compta/export?${params}`);
      if (res.ok) {
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        const disposition = res.headers.get("Content-Disposition");
        const match = disposition?.match(/filename="(.+)"/);
        a.download = match?.[1] || "export-comptable.xlsx";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }
    } catch (err) {
      console.error("Export error:", err);
    } finally {
      setExporting(false);
    }
  };

  // Simulate email send
  const handleSendEmail = async () => {
    setSendingEmail(true);
    // Simulate sending
    await new Promise((r) => setTimeout(r, 1500));
    setSendingEmail(false);
    setEmailSent(true);
  };

  // Stats shorthand
  const s = data?.stats;
  const transmissionPct =
    s && s.totalExpenses > 0 ? Math.round((s.transmisCount / s.totalExpenses) * 100) : 0;

  // Period label
  const periodeLabel = useMemo(() => {
    if (mois) {
      const [y, m] = mois.split("-").map(Number);
      const months = [
        "Janvier", "Février", "Mars", "Avril", "Mai", "Juin",
        "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre",
      ];
      return `${months[m - 1]} ${y}`;
    }
    if (periode === "mois") return "Mois en cours";
    if (periode === "trimestre") return "Trimestre en cours";
    if (periode === "annee") return "Année en cours";
    return "Toutes périodes";
  }, [periode, mois]);

  return (
    <>
      <Header title="Comptabilité" />
      <div className="p-6 md:p-8 space-y-6">
        {/* --- Period Selector --- */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-3 flex-wrap">
            <Calendar size={16} style={{ color: "var(--text-secondary)" }} />
            {(
              [
                { key: null, label: "Toutes" },
                { key: "mois", label: "Mois" },
                { key: "trimestre", label: "Trimestre" },
                { key: "annee", label: "Année" },
              ] as { key: PeriodeType; label: string }[]
            ).map((p) => {
              const active = !mois && periode === p.key;
              return (
                <button
                  key={p.label}
                  onClick={() => handlePeriodeChange(p.key)}
                  className="px-3.5 py-1.5 rounded-lg text-sm font-medium transition-all"
                  style={{
                    backgroundColor: active ? "var(--button-primary)" : "var(--background-card)",
                    color: active ? "#fff" : "var(--text-secondary)",
                    border: `1px solid ${active ? "var(--button-primary)" : "var(--border-color)"}`,
                  }}
                >
                  {p.label}
                </button>
              );
            })}

            <div className="ml-2">
              <PeriodFilter mois={mois} onChange={handleMoisChange} />
            </div>
          </div>

          {/* Export button */}
          <button
            onClick={handleExport}
            disabled={exporting || loading}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white transition-all hover:scale-105 disabled:opacity-50 disabled:hover:scale-100"
            style={{
              background: "linear-gradient(135deg, var(--button-primary), #6366f1)",
              boxShadow: "0 4px 15px rgba(99,102,241,0.3)",
            }}
          >
            {exporting ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <FileSpreadsheet size={16} />
            )}
            Générer l&apos;Export Comptable
            <Download size={14} />
          </button>
        </div>

        {/* Loading state */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 size={32} className="animate-spin" style={{ color: "var(--button-primary)" }} />
          </div>
        ) : s ? (
          <>
            {/* --- Synthèse Fiscale Cards --- */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* TVA Collectée */}
              <div
                className="rounded-xl border p-5 relative overflow-hidden"
                style={{
                  backgroundColor: "var(--background-card)",
                  borderColor: "var(--border-color)",
                }}
              >
                <div
                  className="absolute top-0 left-0 w-1 h-full rounded-l-xl"
                  style={{ backgroundColor: "var(--status-success)" }}
                />
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-medium uppercase tracking-wider" style={{ color: "var(--text-secondary)" }}>
                    TVA Collectée
                  </span>
                  <div
                    className="w-8 h-8 rounded-lg flex items-center justify-center"
                    style={{ backgroundColor: "rgba(34,197,94,0.1)" }}
                  >
                    <TrendingUp size={16} style={{ color: "var(--status-success)" }} />
                  </div>
                </div>
                <p className="text-2xl font-bold tabular-nums" style={{ color: "var(--status-success)" }}>
                  {formatCurrency(s.tvaCollectee)}
                </p>
                <p className="text-xs mt-1" style={{ color: "var(--text-secondary)" }}>
                  Sur {s.invoiceCount} facture{s.invoiceCount > 1 ? "s" : ""} payée{s.invoiceCount > 1 ? "s" : ""}
                </p>
              </div>

              {/* TVA Déductible */}
              <div
                className="rounded-xl border p-5 relative overflow-hidden"
                style={{
                  backgroundColor: "var(--background-card)",
                  borderColor: "var(--border-color)",
                }}
              >
                <div
                  className="absolute top-0 left-0 w-1 h-full rounded-l-xl"
                  style={{ backgroundColor: "var(--status-danger)" }}
                />
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-medium uppercase tracking-wider" style={{ color: "var(--text-secondary)" }}>
                    TVA Déductible
                  </span>
                  <div
                    className="w-8 h-8 rounded-lg flex items-center justify-center"
                    style={{ backgroundColor: "rgba(239,68,68,0.1)" }}
                  >
                    <TrendingDown size={16} style={{ color: "var(--status-danger)" }} />
                  </div>
                </div>
                <p className="text-2xl font-bold tabular-nums" style={{ color: "var(--status-danger)" }}>
                  {formatCurrency(s.tvaDeductible)}
                </p>
                <p className="text-xs mt-1" style={{ color: "var(--text-secondary)" }}>
                  Sur dépenses PRO de la période
                </p>
              </div>

              {/* Net à payer */}
              <div
                className="rounded-xl border p-5 relative overflow-hidden"
                style={{
                  backgroundColor: "var(--background-card)",
                  borderColor: "var(--border-color)",
                }}
              >
                <div
                  className="absolute top-0 left-0 w-1 h-full rounded-l-xl"
                  style={{ backgroundColor: "var(--status-warning)" }}
                />
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-medium uppercase tracking-wider" style={{ color: "var(--text-secondary)" }}>
                    TVA Nette à payer
                  </span>
                  <div
                    className="w-8 h-8 rounded-lg flex items-center justify-center"
                    style={{ backgroundColor: "rgba(245,158,11,0.1)" }}
                  >
                    <Calculator size={16} style={{ color: "var(--status-warning)" }} />
                  </div>
                </div>
                <p
                  className="text-2xl font-bold tabular-nums"
                  style={{ color: s.netAPayer >= 0 ? "var(--status-warning)" : "var(--status-success)" }}
                >
                  {formatCurrency(s.netAPayer)}
                </p>
                <p className="text-xs mt-1" style={{ color: "var(--text-secondary)" }}>
                  {s.netAPayer >= 0 ? "À reverser au Trésor" : "Crédit de TVA"}
                </p>
              </div>

              {/* Résultat Net */}
              <div
                className="rounded-xl border p-5 relative overflow-hidden"
                style={{
                  backgroundColor: "var(--background-card)",
                  borderColor: "var(--border-color)",
                }}
              >
                <div
                  className="absolute top-0 left-0 w-1 h-full rounded-l-xl"
                  style={{
                    backgroundColor: s.resultatNet >= 0 ? "var(--status-success)" : "var(--status-danger)",
                  }}
                />
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-medium uppercase tracking-wider" style={{ color: "var(--text-secondary)" }}>
                    Résultat Net HT
                  </span>
                  <div
                    className="w-8 h-8 rounded-lg flex items-center justify-center"
                    style={{
                      backgroundColor: s.resultatNet >= 0 ? "rgba(34,197,94,0.1)" : "rgba(239,68,68,0.1)",
                    }}
                  >
                    <Receipt size={16} style={{ color: s.resultatNet >= 0 ? "var(--status-success)" : "var(--status-danger)" }} />
                  </div>
                </div>
                <p
                  className="text-2xl font-bold tabular-nums"
                  style={{ color: s.resultatNet >= 0 ? "var(--status-success)" : "var(--status-danger)" }}
                >
                  {formatCurrency(s.resultatNet)}
                </p>
                <p className="text-xs mt-1" style={{ color: "var(--text-secondary)" }}>
                  Revenus HT − Dépenses HT
                </p>
              </div>
            </div>

            {/* --- Middle Row: Revenue vs Expense breakdown + Transmission --- */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Revenue / Expense breakdown */}
              <div
                className="rounded-xl border p-6"
                style={{
                  backgroundColor: "var(--background-card)",
                  borderColor: "var(--border-color)",
                }}
              >
                <h3 className="font-semibold mb-4" style={{ color: "var(--text-primary)" }}>
                  Détail de la période — {periodeLabel}
                </h3>
                <div className="space-y-3">
                  {[
                    {
                      label: "Total Revenus HT",
                      value: formatCurrency(s.totalRevenusHT),
                      accent: "var(--status-success)",
                      icon: TrendingUp,
                    },
                    {
                      label: "Total Dépenses HT",
                      value: formatCurrency(s.totalDepensesHT),
                      accent: "var(--status-danger)",
                      icon: TrendingDown,
                    },
                    {
                      label: "TVA Collectée (factures payées)",
                      value: formatCurrency(s.tvaCollectee),
                      accent: "var(--text-primary)",
                      icon: TrendingUp,
                    },
                    {
                      label: "TVA Déductible (dépenses PRO)",
                      value: formatCurrency(s.tvaDeductible),
                      accent: "var(--text-primary)",
                      icon: TrendingDown,
                    },
                    {
                      label: "TVA Nette à déclarer",
                      value: formatCurrency(s.netAPayer),
                      accent: "var(--status-warning)",
                      icon: Calculator,
                    },
                    {
                      label: "Résultat Net HT",
                      value: formatCurrency(s.resultatNet),
                      accent: s.resultatNet >= 0 ? "var(--status-success)" : "var(--status-danger)",
                      icon: Receipt,
                    },
                  ].map((row) => (
                    <div key={row.label} className="flex justify-between items-center py-1.5">
                      <div className="flex items-center gap-2">
                        <row.icon size={14} style={{ color: row.accent }} />
                        <span className="text-sm" style={{ color: "var(--text-secondary)" }}>
                          {row.label}
                        </span>
                      </div>
                      <span className="font-semibold tabular-nums" style={{ color: row.accent }}>
                        {row.value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Transmission Comptable */}
              <div
                className="rounded-xl border p-6"
                style={{
                  backgroundColor: "var(--background-card)",
                  borderColor: "var(--border-color)",
                }}
              >
                <h3 className="font-semibold mb-4" style={{ color: "var(--text-primary)" }}>
                  Transmission comptable
                </h3>

                {s.totalExpenses === 0 ? (
                  <p className="text-sm py-4 text-center" style={{ color: "var(--text-secondary)" }}>
                    Aucune dépense sur cette période
                  </p>
                ) : (
                  <div className="space-y-5">
                    {/* Global progress */}
                    <div>
                      <div className="flex justify-between text-sm mb-2">
                        <span style={{ color: "var(--text-secondary)" }}>Progression globale</span>
                        <span className="font-semibold tabular-nums" style={{ color: "var(--button-primary)" }}>
                          {transmissionPct}%
                        </span>
                      </div>
                      <div className="w-full h-3 rounded-full" style={{ backgroundColor: "var(--border-color)" }}>
                        <div
                          className="h-3 rounded-full transition-all duration-500"
                          style={{
                            width: `${transmissionPct}%`,
                            background: "linear-gradient(90deg, var(--button-primary), #6366f1)",
                          }}
                        />
                      </div>
                    </div>

                    {/* Transmis row */}
                    <div className="flex items-center justify-between py-2">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 size={16} style={{ color: "var(--status-success)" }} />
                        <span className="text-sm" style={{ color: "var(--text-secondary)" }}>
                          Transmis
                        </span>
                      </div>
                      <span className="font-semibold tabular-nums" style={{ color: "var(--status-success)" }}>
                        {s.transmisCount}
                      </span>
                    </div>

                    {/* Non transmis row - CLICKABLE */}
                    <button
                      onClick={() => router.push("/expenses?filter=a_transmettre")}
                      className="w-full flex items-center justify-between py-2 px-3 -mx-3 rounded-lg transition-colors group"
                      style={{ backgroundColor: "transparent" }}
                      onMouseEnter={(e) =>
                        (e.currentTarget.style.backgroundColor = "rgba(239,68,68,0.05)")
                      }
                      onMouseLeave={(e) =>
                        (e.currentTarget.style.backgroundColor = "transparent")
                      }
                    >
                      <div className="flex items-center gap-2">
                        <AlertTriangle size={16} style={{ color: "var(--status-danger)" }} />
                        <span className="text-sm" style={{ color: "var(--text-secondary)" }}>
                          Non transmis
                        </span>
                        <ArrowRight
                          size={14}
                          className="opacity-0 group-hover:opacity-100 transition-opacity"
                          style={{ color: "var(--status-danger)" }}
                        />
                      </div>
                      <span className="font-semibold tabular-nums" style={{ color: "var(--status-danger)" }}>
                        {s.nonTransmisCount}
                      </span>
                    </button>

                    {/* IK count */}
                    <div className="flex items-center justify-between py-2 border-t" style={{ borderColor: "var(--border-color)" }}>
                      <div className="flex items-center gap-2">
                        <Car size={16} style={{ color: "var(--button-primary)" }} />
                        <span className="text-sm" style={{ color: "var(--text-secondary)" }}>
                          Indemnités kilométriques
                        </span>
                      </div>
                      <span className="font-semibold tabular-nums" style={{ color: "var(--button-primary)" }}>
                        {s.ikCount}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* --- Checklist de Clôture + Send --- */}
            <div
              className="rounded-xl border p-6"
              style={{
                backgroundColor: "var(--background-card)",
                borderColor: "var(--border-color)",
              }}
            >
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h3 className="font-semibold" style={{ color: "var(--text-primary)" }}>
                    Checklist de clôture
                  </h3>
                  <p className="text-xs mt-0.5" style={{ color: "var(--text-secondary)" }}>
                    Validez chaque point avant d&apos;envoyer au comptable — {checkedCount}/{CHECKLIST_ITEMS.length}
                  </p>
                </div>
                {allChecked && !emailSent && (
                  <div
                    className="px-3 py-1 rounded-full text-xs font-medium"
                    style={{
                      backgroundColor: "rgba(34,197,94,0.1)",
                      color: "var(--status-success)",
                    }}
                  >
                    Prêt à envoyer
                  </div>
                )}
                {emailSent && (
                  <div
                    className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium"
                    style={{
                      backgroundColor: "rgba(34,197,94,0.1)",
                      color: "var(--status-success)",
                    }}
                  >
                    <CheckCircle2 size={14} />
                    Envoyé
                  </div>
                )}
              </div>

              {/* Checklist items */}
              <div className="space-y-3 mb-6">
                {checklistState.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => toggleCheck(item.id)}
                    className="w-full flex items-start gap-3 p-3 rounded-lg transition-all text-left group"
                    style={{
                      backgroundColor: item.checked ? "rgba(34,197,94,0.04)" : "transparent",
                      border: `1px solid ${item.checked ? "rgba(34,197,94,0.2)" : "var(--border-color)"}`,
                    }}
                  >
                    {item.checked ? (
                      <CheckCircle2
                        size={20}
                        className="mt-0.5 flex-shrink-0"
                        style={{ color: "var(--status-success)" }}
                      />
                    ) : (
                      <Circle
                        size={20}
                        className="mt-0.5 flex-shrink-0 group-hover:scale-110 transition-transform"
                        style={{ color: "var(--border-color)" }}
                      />
                    )}
                    <div>
                      <p
                        className="text-sm font-medium"
                        style={{
                          color: item.checked ? "var(--status-success)" : "var(--text-primary)",
                          textDecoration: item.checked ? "line-through" : "none",
                        }}
                      >
                        {item.label}
                      </p>
                      <p className="text-xs mt-0.5" style={{ color: "var(--text-secondary)" }}>
                        {item.description}
                      </p>
                    </div>
                  </button>
                ))}
              </div>

              {/* Checklist progress bar */}
              <div className="mb-5">
                <div className="w-full h-1.5 rounded-full" style={{ backgroundColor: "var(--border-color)" }}>
                  <div
                    className="h-1.5 rounded-full transition-all duration-500"
                    style={{
                      width: `${(checkedCount / CHECKLIST_ITEMS.length) * 100}%`,
                      backgroundColor: allChecked ? "var(--status-success)" : "var(--button-primary)",
                    }}
                  />
                </div>
              </div>

              {/* Send Button */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <button
                  onClick={handleExport}
                  disabled={exporting}
                  className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all border"
                  style={{
                    borderColor: "var(--border-color)",
                    color: "var(--text-primary)",
                    backgroundColor: "var(--background-card)",
                  }}
                >
                  <Download size={16} />
                  Télécharger l&apos;Excel
                </button>

                <button
                  onClick={handleSendEmail}
                  disabled={!allChecked || sendingEmail || emailSent}
                  className="flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl text-sm font-semibold text-white transition-all hover:scale-105 disabled:opacity-40 disabled:hover:scale-100"
                  style={{
                    background: allChecked && !emailSent
                      ? "linear-gradient(135deg, var(--status-success), #059669)"
                      : "var(--border-color)",
                    boxShadow: allChecked && !emailSent ? "0 4px 15px rgba(34,197,94,0.3)" : "none",
                  }}
                >
                  {sendingEmail ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : emailSent ? (
                    <CheckCircle2 size={16} />
                  ) : (
                    <Send size={16} />
                  )}
                  {emailSent
                    ? "Export envoyé au comptable"
                    : sendingEmail
                    ? "Envoi en cours..."
                    : "Envoyer au comptable"}
                </button>
              </div>
            </div>

            {/* --- Bottom Summary Bar --- */}
            <div
              className="rounded-xl border p-4 flex flex-wrap items-center justify-between gap-4"
              style={{
                backgroundColor: "var(--background-card)",
                borderColor: "var(--border-color)",
              }}
            >
              <div className="flex items-center gap-6 text-sm">
                <span style={{ color: "var(--text-secondary)" }}>
                  <strong style={{ color: "var(--text-primary)" }}>{s.invoiceCount}</strong> facture{s.invoiceCount > 1 ? "s" : ""}
                </span>
                <span style={{ color: "var(--text-secondary)" }}>
                  <strong style={{ color: "var(--text-primary)" }}>{s.totalExpenses}</strong> dépense{s.totalExpenses > 1 ? "s" : ""}
                </span>
                <span style={{ color: "var(--text-secondary)" }}>
                  <strong style={{ color: "var(--text-primary)" }}>{s.ikCount}</strong> IK
                </span>
              </div>
              <div className="flex items-center gap-4 text-sm tabular-nums">
                <span style={{ color: "var(--text-secondary)" }}>
                  CA : <strong style={{ color: "var(--status-success)" }}>{formatCurrency(s.totalRevenusHT)}</strong>
                </span>
                <span style={{ color: "var(--text-secondary)" }}>
                  Charges : <strong style={{ color: "var(--status-danger)" }}>{formatCurrency(s.totalDepensesHT)}</strong>
                </span>
                <span style={{ color: "var(--text-secondary)" }}>
                  Net : <strong style={{ color: s.resultatNet >= 0 ? "var(--status-success)" : "var(--status-danger)" }}>
                    {formatCurrency(s.resultatNet)}
                  </strong>
                </span>
              </div>
            </div>
          </>
        ) : null}
      </div>
    </>
  );
}
