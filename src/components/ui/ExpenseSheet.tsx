"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { formatCurrency, calculateTTC, calculateTVAAmount } from "@/lib/utils";
import {
  X,
  Save,
  Loader2,
  Trash2,
  Star,
  CheckCircle2,
  AlertTriangle,
  Repeat,
} from "lucide-react";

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

const CATEGORIES = [
  { value: "TRANSPORT", label: "Transport" },
  { value: "HEBERGEMENT", label: "Hébergement" },
  { value: "RESTAURATION", label: "Restauration" },
  { value: "FOURNITURES", label: "Fournitures" },
  { value: "LOGICIEL", label: "Logiciel" },
  { value: "TELECOM", label: "Télécom" },
  { value: "AUTRE", label: "Autre" },
];

const typeColors: Record<string, { bg: string; text: string }> = {
  NDF: { bg: "#dbeafe", text: "#1d4ed8" },
  FACTURE: { bg: "#fef3c7", text: "#b45309" },
  IK: { bg: "#f3e8ff", text: "#7c3aed" },
};

interface ExpenseSheetProps {
  expense: ExpenseRow;
  onClose: () => void;
  onUpdated: () => void;
}

export default function ExpenseSheet({ expense, onClose, onUpdated }: ExpenseSheetProps) {
  const [label, setLabel] = useState(expense.label);
  const [montantHt, setMontantHt] = useState(String(expense.montantHt));
  const [tva, setTva] = useState(String(expense.tva));
  const [type, setType] = useState(expense.type);
  const [categorie, setCategorie] = useState(expense.categorie);
  const [source, setSource] = useState(expense.source);
  const [datePaiement, setDatePaiement] = useState(
    new Date(expense.datePaiement).toISOString().split("T")[0]
  );
  const [km, setKm] = useState(expense.km != null ? String(expense.km) : "");
  const [trajet, setTrajet] = useState(expense.trajet || "");
  const [transmisComptable, setTransmisComptable] = useState(expense.transmisComptable);

  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [savingFav, setSavingFav] = useState(false);
  const [favSaved, setFavSaved] = useState(false);
  const [savingRecurring, setSavingRecurring] = useState(false);
  const [recurringSaved, setRecurringSaved] = useState(false);

  const tc = typeColors[type] || typeColors.NDF;
  const montant = parseFloat(montantHt || "0");

  const handleSave = async () => {
    setSaving(true);
    setSaved(false);
    try {
      const res = await fetch("/api/expenses", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: expense.id,
          label: label.trim(),
          montantHt: parseFloat(montantHt),
          tva: parseFloat(tva),
          type,
          categorie,
          source,
          datePaiement,
          km: km ? parseFloat(km) : null,
          trajet: trajet.trim() || null,
          transmisComptable,
        }),
      });
      if (res.ok) {
        setSaved(true);
        onUpdated();
        setTimeout(() => setSaved(false), 2000);
      }
    } catch (err) {
      console.error("save expense error:", err);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      const res = await fetch(`/api/expenses?id=${expense.id}`, { method: "DELETE" });
      if (res.ok) {
        onUpdated();
        onClose();
      }
    } catch (err) {
      console.error("delete expense error:", err);
    } finally {
      setDeleting(false);
    }
  };

  const handleSaveAsFavorite = async () => {
    setSavingFav(true);
    try {
      const res = await fetch("/api/expenses/favorites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          label: type === "IK" ? (trajet || label) : label,
          distance: type === "IK" ? parseFloat(km || "0") : 0,
        }),
      });
      if (res.ok) {
        setFavSaved(true);
        setTimeout(() => setFavSaved(false), 3000);
      }
    } catch (err) {
      console.error("save as favorite error:", err);
    } finally {
      setSavingFav(false);
    }
  };

  const handleMakeRecurring = async () => {
    setSavingRecurring(true);
    try {
      const res = await fetch("/api/recurring-expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          label,
          montantHt: parseFloat(montantHt),
          tva: parseFloat(tva),
          type,
          categorie,
          source,
          dayOfMonth: new Date(datePaiement).getDate(),
        }),
      });
      if (res.ok) {
        setRecurringSaved(true);
        setTimeout(() => setRecurringSaved(false), 3000);
      }
    } catch (err) {
      console.error("make recurring error:", err);
    } finally {
      setSavingRecurring(false);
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
        <div className="flex items-center justify-between p-6 border-b flex-shrink-0" style={{ borderColor: "var(--border-color)" }}>
          <div>
            <div className="flex items-center gap-3 mb-1">
              <h2 className="text-lg font-bold" style={{ color: "var(--text-primary)" }}>
                {expense.chronoGlobal}
              </h2>
              <span
                className="px-2 py-0.5 rounded-full text-[10px] font-bold"
                style={{ backgroundColor: tc.bg, color: tc.text }}
              >
                {expense.type}
              </span>
              {expense.recurringExpenseId && (
                <span
                  className="flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold"
                  style={{ backgroundColor: "#f0fdf4", color: "#16a34a" }}
                >
                  <Repeat size={10} />
                  Récurrent
                </span>
              )}
            </div>
            <p className="text-xs font-mono" style={{ color: "var(--text-secondary)" }}>
              {expense.chronoCategorie}
            </p>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg" style={{ color: "var(--text-secondary)" }}>
            <X size={20} />
          </button>
        </div>

        {/* Summary cards */}
        <div className="grid grid-cols-3 gap-3 p-6 pb-0 flex-shrink-0">
          <div className="rounded-xl p-3 text-center" style={{ backgroundColor: "var(--background-card)", border: "1px solid var(--border-color)" }}>
            <p className="text-[10px] uppercase" style={{ color: "var(--text-secondary)" }}>HT</p>
            <p className="font-bold text-sm" style={{ color: "var(--text-primary)" }}>
              {formatCurrency(montant)}
            </p>
          </div>
          <div className="rounded-xl p-3 text-center" style={{ backgroundColor: "var(--background-card)", border: "1px solid var(--border-color)" }}>
            <p className="text-[10px] uppercase" style={{ color: "var(--text-secondary)" }}>TVA</p>
            <p className="font-bold text-sm" style={{ color: "var(--status-warning)" }}>
              {formatCurrency(calculateTVAAmount(montant, parseFloat(tva || "0")))}
            </p>
          </div>
          <div className="rounded-xl p-3 text-center" style={{ backgroundColor: "var(--background-card)", border: "1px solid var(--border-color)" }}>
            <p className="text-[10px] uppercase" style={{ color: "var(--text-secondary)" }}>TTC</p>
            <p className="font-bold text-sm" style={{ color: "var(--status-success)" }}>
              {formatCurrency(calculateTTC(montant, parseFloat(tva || "0")))}
            </p>
          </div>
        </div>

        {/* Form */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {/* Libellé */}
          <div>
            <label className="text-xs font-medium mb-1 block" style={{ color: "var(--text-secondary)" }}>Libellé</label>
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border text-sm outline-none"
              style={inputStyle}
            />
          </div>

          {/* Montant + TVA */}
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

          {/* Type + Source */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium mb-1 block" style={{ color: "var(--text-secondary)" }}>Type</label>
              <select value={type} onChange={(e) => setType(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border text-sm outline-none" style={inputStyle}>
                <option value="NDF">Note de frais</option>
                <option value="FACTURE">Facture</option>
                <option value="IK">Indemnité km</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-medium mb-1 block" style={{ color: "var(--text-secondary)" }}>Source</label>
              <div className="flex gap-2">
                {(["PRO", "PERSO"] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSource(s)}
                    className="flex-1 py-2.5 rounded-xl text-xs font-semibold border transition-all"
                    style={{
                      backgroundColor: source === s ? (s === "PRO" ? "#dcfce7" : "#fee2e2") : "transparent",
                      borderColor: source === s ? (s === "PRO" ? "#16a34a" : "#dc2626") : "var(--border-color)",
                      color: source === s ? (s === "PRO" ? "#16a34a" : "#dc2626") : "var(--text-secondary)",
                    }}
                  >
                    {s === "PRO" ? "Pro" : "Perso"}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Catégorie */}
          <div>
            <label className="text-xs font-medium mb-1 block" style={{ color: "var(--text-secondary)" }}>Catégorie</label>
            <select value={categorie} onChange={(e) => setCategorie(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border text-sm outline-none" style={inputStyle}>
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </select>
          </div>

          {/* Date */}
          <div>
            <label className="text-xs font-medium mb-1 block" style={{ color: "var(--text-secondary)" }}>Date de paiement</label>
            <input
              type="date"
              value={datePaiement}
              onChange={(e) => setDatePaiement(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border text-sm outline-none"
              style={inputStyle}
            />
          </div>

          {/* IK fields */}
          {type === "IK" && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium mb-1 block" style={{ color: "var(--text-secondary)" }}>Trajet</label>
                <input
                  type="text"
                  value={trajet}
                  onChange={(e) => setTrajet(e.target.value)}
                  placeholder="AR Soulaines – Troyes"
                  className="w-full px-3 py-2.5 rounded-xl border text-sm outline-none"
                  style={inputStyle}
                />
              </div>
              <div>
                <label className="text-xs font-medium mb-1 block" style={{ color: "var(--text-secondary)" }}>Distance (km)</label>
                <input
                  type="number"
                  step="0.1"
                  value={km}
                  onChange={(e) => setKm(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border text-sm outline-none"
                  style={inputStyle}
                />
              </div>
            </div>
          )}

          {/* Transmis comptable toggle */}
          <label
            className="flex items-center gap-3 cursor-pointer px-4 py-3 rounded-xl border transition-all"
            style={{
              borderColor: transmisComptable ? "var(--status-success)" : "var(--border-color)",
              backgroundColor: transmisComptable ? "rgba(34, 197, 94, 0.06)" : "transparent",
            }}
          >
            <div
              className="w-5 h-5 rounded border-2 flex items-center justify-center transition-all flex-shrink-0"
              style={{
                borderColor: transmisComptable ? "var(--status-success)" : "var(--border-color)",
                backgroundColor: transmisComptable ? "var(--status-success)" : "transparent",
              }}
            >
              {transmisComptable && (
                <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
                  <path d="M1 4L3.5 6.5L9 1" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              )}
            </div>
            <input
              type="checkbox"
              checked={transmisComptable}
              onChange={(e) => setTransmisComptable(e.target.checked)}
              className="sr-only"
            />
            <div>
              <span className="text-sm font-medium" style={{ color: "var(--text-primary)" }}>
                Transmis au comptable
              </span>
              <p className="text-[10px]" style={{ color: "var(--text-secondary)" }}>
                Marquer cette dépense comme transmise
              </p>
            </div>
          </label>

          {/* Save as favorite button */}
          {type === "IK" && km && parseFloat(km) > 0 && (
            <button
              type="button"
              onClick={handleSaveAsFavorite}
              disabled={savingFav || favSaved}
              className="flex items-center justify-center gap-2 w-full px-4 py-2.5 rounded-xl text-sm font-medium border transition-all disabled:opacity-50"
              style={{
                borderColor: favSaved ? "var(--status-success)" : "var(--border-color)",
                color: favSaved ? "var(--status-success)" : "var(--text-secondary)",
                backgroundColor: favSaved ? "rgba(34, 197, 94, 0.06)" : "transparent",
              }}
            >
              {favSaved ? <CheckCircle2 size={14} /> : savingFav ? <Loader2 size={14} className="animate-spin" /> : <Star size={14} />}
              {favSaved ? "Ajouté aux favoris !" : savingFav ? "Enregistrement..." : "Sauvegarder en favori"}
            </button>
          )}

          {/* Rendre récurrent button */}
          {!expense.recurringExpenseId && (
            <button
              type="button"
              onClick={handleMakeRecurring}
              disabled={savingRecurring || recurringSaved || !label.trim() || !montantHt}
              className="flex items-center justify-center gap-2 w-full px-4 py-2.5 rounded-xl text-sm font-medium border transition-all disabled:opacity-50"
              style={{
                borderColor: recurringSaved ? "var(--status-success)" : "rgba(59,130,246,0.3)",
                color: recurringSaved ? "var(--status-success)" : "var(--button-primary)",
                backgroundColor: recurringSaved ? "rgba(34, 197, 94, 0.06)" : "rgba(59,130,246,0.05)",
              }}
            >
              {recurringSaved ? <CheckCircle2 size={14} /> : savingRecurring ? <Loader2 size={14} className="animate-spin" /> : <Repeat size={14} />}
              {recurringSaved ? "Abonnement créé !" : savingRecurring ? "Création..." : "Rendre récurrent"}
            </button>
          )}
        </div>

        {/* Footer */}
        <div className="p-6 border-t flex-shrink-0 space-y-3" style={{ borderColor: "var(--border-color)" }}>
          {/* Delete confirm */}
          {confirmDelete ? (
            <div className="flex items-center gap-3 px-4 py-3 rounded-xl" style={{ backgroundColor: "rgba(239, 68, 68, 0.08)" }}>
              <AlertTriangle size={16} style={{ color: "var(--status-danger)" }} />
              <span className="text-xs flex-1" style={{ color: "var(--text-primary)" }}>Supprimer cette dépense ?</span>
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
                disabled={saving || !label.trim() || !montantHt}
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
