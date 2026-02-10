"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { formatCurrency, calculateTTC } from "@/lib/utils";
import {
  X,
  Save,
  Loader2,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  Clock,
  TrendingUp,
  Calendar,
  Briefcase,
} from "lucide-react";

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

const ZONE_CONFIG: Record<string, { label: string; bg: string; text: string }> = {
  FRR_PLUS: { label: "FRR+", bg: "#7c3aed", text: "#ffffff" },
  FRR: { label: "FRR", bg: "#3b82f6", text: "#ffffff" },
  STANDARD: { label: "Std", bg: "var(--border-color)", text: "var(--text-secondary)" },
};

interface InvoiceSheetProps {
  invoice: InvoiceRow;
  onClose: () => void;
  onUpdated: () => void;
}

export default function InvoiceSheet({ invoice, onClose, onUpdated }: InvoiceSheetProps) {
  const [montantHt, setMontantHt] = useState(String(invoice.montantHt));
  const [tva, setTva] = useState(String(invoice.tva));
  const [joursPrestes, setJoursPrestes] = useState(String(invoice.joursPrestes));
  const [tjm, setTjm] = useState(String(invoice.tjm));
  const [dateFacture, setDateFacture] = useState(
    new Date(invoice.dateFacture).toISOString().split("T")[0]
  );
  const [payee, setPayee] = useState(invoice.payee);
  const [notes, setNotes] = useState(invoice.notes || "");

  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const zc = ZONE_CONFIG[invoice.client.zone] || ZONE_CONFIG.STANDARD;
  const montant = parseFloat(montantHt || "0");
  const tvaRate = parseFloat(tva || "0");
  const isFromPipeline = invoice.notes?.includes("Converti depuis deal");

  const handleSave = async () => {
    setSaving(true);
    setSaved(false);
    try {
      const res = await fetch("/api/invoices", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: invoice.id,
          montantHt: parseFloat(montantHt),
          tva: parseFloat(tva),
          joursPrestes: parseInt(joursPrestes),
          tjm: parseFloat(tjm),
          dateFacture,
          payee,
          notes: notes.trim() || null,
        }),
      });
      if (res.ok) {
        setSaved(true);
        onUpdated();
        setTimeout(() => setSaved(false), 2000);
      }
    } catch (err) {
      console.error("save invoice error:", err);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      const res = await fetch(`/api/invoices?id=${invoice.id}`, { method: "DELETE" });
      if (res.ok) {
        onUpdated();
        onClose();
      }
    } catch (err) {
      console.error("delete invoice error:", err);
    } finally {
      setDeleting(false);
    }
  };

  const inputStyle = {
    backgroundColor: "var(--background-app)",
    borderColor: "var(--border-color)",
    color: "var(--text-primary)",
  };

  return (
    <>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-40"
        style={{ backgroundColor: "rgba(0,0,0,0.4)" }}
        onClick={onClose}
      />

      <motion.div
        initial={{ x: "100%" }}
        animate={{ x: 0 }}
        exit={{ x: "100%" }}
        transition={{ type: "spring", damping: 30, stiffness: 300 }}
        className="fixed right-0 top-0 bottom-0 z-50 w-full max-w-lg border-l flex flex-col"
        style={{
          backgroundColor: "var(--background-app)",
          borderColor: "var(--border-color)",
        }}
      >
        {/* Header */}
        <div className="p-6 border-b flex-shrink-0" style={{ borderColor: "var(--border-color)" }}>
          <div className="flex items-start justify-between mb-4">
            <div>
              <div className="flex items-center gap-3 mb-1">
                <h2 className="text-lg font-bold font-mono" style={{ color: "var(--button-primary)" }}>
                  {invoice.reference}
                </h2>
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
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium" style={{ color: "var(--text-primary)" }}>
                  {invoice.client.nom}
                </span>
                <span
                  className="px-2 py-0.5 rounded text-[10px] font-bold"
                  style={{ backgroundColor: zc.bg, color: zc.text }}
                >
                  {zc.label}
                </span>
              </div>
            </div>
            <button onClick={onClose} className="p-2 rounded-lg" style={{ color: "var(--text-secondary)" }}>
              <X size={20} />
            </button>
          </div>

          {/* KPI cards */}
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-xl p-3 text-center" style={{ backgroundColor: "var(--background-card)", border: "1px solid var(--border-color)" }}>
              <TrendingUp size={14} className="mx-auto mb-1" style={{ color: "var(--status-success)" }} />
              <p className="text-[10px] uppercase" style={{ color: "var(--text-secondary)" }}>HT</p>
              <p className="font-bold text-sm" style={{ color: "var(--text-primary)" }}>
                {formatCurrency(montant)}
              </p>
            </div>
            <div className="rounded-xl p-3 text-center" style={{ backgroundColor: "var(--background-card)", border: "1px solid var(--border-color)" }}>
              <Calendar size={14} className="mx-auto mb-1" style={{ color: "var(--status-warning)" }} />
              <p className="text-[10px] uppercase" style={{ color: "var(--text-secondary)" }}>TVA</p>
              <p className="font-bold text-sm" style={{ color: "var(--status-warning)" }}>
                {formatCurrency(montant * (tvaRate / 100))}
              </p>
            </div>
            <div className="rounded-xl p-3 text-center" style={{ backgroundColor: "var(--background-card)", border: "1px solid var(--border-color)" }}>
              <CheckCircle2 size={14} className="mx-auto mb-1" style={{ color: "var(--button-primary)" }} />
              <p className="text-[10px] uppercase" style={{ color: "var(--text-secondary)" }}>TTC</p>
              <p className="font-bold text-sm" style={{ color: "var(--text-primary)" }}>
                {formatCurrency(calculateTTC(montant, tvaRate))}
              </p>
            </div>
          </div>
        </div>

        {/* Form */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {/* Montant HT + TVA */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium mb-1 block" style={{ color: "var(--text-secondary)" }}>Montant HT</label>
              <input
                type="number"
                step="0.01"
                value={montantHt}
                onChange={(e) => setMontantHt(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border text-sm outline-none"
                style={inputStyle}
              />
            </div>
            <div>
              <label className="text-xs font-medium mb-1 block" style={{ color: "var(--text-secondary)" }}>TVA (%)</label>
              <select value={tva} onChange={(e) => setTva(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border text-sm outline-none" style={inputStyle}>
                <option value="20">20%</option>
                <option value="10">10%</option>
                <option value="5.5">5.5%</option>
                <option value="0">0%</option>
              </select>
            </div>
          </div>

          {/* Jours + TJM */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium mb-1 block" style={{ color: "var(--text-secondary)" }}>Jours prestés</label>
              <input
                type="number"
                value={joursPrestes}
                onChange={(e) => setJoursPrestes(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border text-sm outline-none"
                style={inputStyle}
              />
            </div>
            <div>
              <label className="text-xs font-medium mb-1 block" style={{ color: "var(--text-secondary)" }}>TJM</label>
              <input
                type="number"
                step="0.01"
                value={tjm}
                onChange={(e) => setTjm(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border text-sm outline-none"
                style={inputStyle}
              />
            </div>
          </div>

          {/* Date */}
          <div>
            <label className="text-xs font-medium mb-1 block" style={{ color: "var(--text-secondary)" }}>Date de facturation</label>
            <input
              type="date"
              value={dateFacture}
              onChange={(e) => setDateFacture(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border text-sm outline-none"
              style={inputStyle}
            />
          </div>

          {/* Statut payée */}
          <label
            className="flex items-center gap-3 cursor-pointer px-4 py-3 rounded-xl border transition-all"
            style={{
              borderColor: payee ? "var(--status-success)" : "var(--border-color)",
              backgroundColor: payee ? "rgba(34, 197, 94, 0.06)" : "transparent",
            }}
          >
            <div
              className="w-5 h-5 rounded border-2 flex items-center justify-center transition-all flex-shrink-0"
              style={{
                borderColor: payee ? "var(--status-success)" : "var(--border-color)",
                backgroundColor: payee ? "var(--status-success)" : "transparent",
              }}
            >
              {payee && (
                <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
                  <path d="M1 4L3.5 6.5L9 1" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              )}
            </div>
            <input
              type="checkbox"
              checked={payee}
              onChange={(e) => setPayee(e.target.checked)}
              className="sr-only"
            />
            <div>
              <span className="text-sm font-medium flex items-center gap-1.5" style={{ color: "var(--text-primary)" }}>
                {payee ? <CheckCircle2 size={13} style={{ color: "var(--status-success)" }} /> : <Clock size={13} style={{ color: "var(--status-danger)" }} />}
                {payee ? "Facture payée" : "En attente de paiement"}
              </span>
            </div>
          </label>

          {/* Notes */}
          <div>
            <label className="text-xs font-medium mb-1 block" style={{ color: "var(--text-secondary)" }}>Notes</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Notes sur cette facture..."
              className="w-full px-3 py-2.5 rounded-xl border text-sm outline-none resize-none"
              style={{ ...inputStyle, minHeight: 80 }}
            />
          </div>
        </div>

        {/* Footer */}
        <div className="p-6 border-t flex-shrink-0 space-y-3" style={{ borderColor: "var(--border-color)" }}>
          {confirmDelete ? (
            <div className="flex items-center gap-3 px-4 py-3 rounded-xl" style={{ backgroundColor: "rgba(239, 68, 68, 0.08)" }}>
              <AlertTriangle size={16} style={{ color: "var(--status-danger)" }} />
              <span className="text-xs flex-1" style={{ color: "var(--text-primary)" }}>Supprimer cette facture ?</span>
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white"
                style={{ backgroundColor: "var(--status-danger)" }}
              >
                {deleting ? "..." : "Confirmer"}
              </button>
              <button
                onClick={() => setConfirmDelete(false)}
                className="px-3 py-1.5 rounded-lg text-xs font-medium border"
                style={{ borderColor: "var(--border-color)", color: "var(--text-secondary)" }}
              >
                Annuler
              </button>
            </div>
          ) : (
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium border transition-all"
                style={{
                  borderColor: "var(--status-danger)",
                  color: "var(--status-danger)",
                  backgroundColor: "transparent",
                }}
              >
                <Trash2 size={14} />
                Supprimer
              </button>
              <button
                onClick={handleSave}
                disabled={saving || !montantHt}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white transition-all disabled:opacity-50"
                style={{ backgroundColor: "var(--button-primary)" }}
              >
                {saving ? <Loader2 size={14} className="animate-spin" /> : saved ? <CheckCircle2 size={14} /> : <Save size={14} />}
                {saved ? "Enregistré !" : saving ? "Enregistrement..." : "Enregistrer"}
              </button>
            </div>
          )}
        </div>
      </motion.div>
    </>
  );
}
