"use client";

import { useState } from "react";
import { X } from "lucide-react";

interface Deal {
  id: string;
  projet: string;
  montantHt: number;
  client: { nom: string };
}

interface ConvertModalProps {
  deal: Deal;
  onClose: () => void;
  onConverted: () => void;
}

export default function ConvertModal({
  deal,
  onClose,
  onConverted,
}: ConvertModalProps) {
  const [form, setForm] = useState({
    montantHt: deal.montantHt,
    tva: 20,
    joursPrestes: 0,
    tjm: 900,
    dateFacture: new Date().toISOString().split("T")[0],
  });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    const res = await fetch("/api/deals/convert", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        dealId: deal.id,
        ...form,
      }),
    });

    if (res.ok) {
      onConverted();
    }
    setSubmitting(false);
  };

  const inputStyle = {
    backgroundColor: "var(--background-app)",
    borderColor: "var(--border-color)",
    color: "var(--text-primary)",
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50"
        onClick={onClose}
      />

      {/* Modal */}
      <div
        className="relative w-full max-w-md rounded-xl border shadow-2xl p-6"
        style={{
          backgroundColor: "var(--background-card)",
          borderColor: "var(--border-color)",
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3
              className="text-lg font-semibold"
              style={{ color: "var(--text-primary)" }}
            >
              Convertir en Facture
            </h3>
            <p
              className="text-sm mt-0.5"
              style={{ color: "var(--text-secondary)" }}
            >
              {deal.projet} — {deal.client.nom}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg transition-colors"
            style={{ color: "var(--text-secondary)" }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label
                className="text-xs font-medium block mb-1"
                style={{ color: "var(--text-secondary)" }}
              >
                Montant HT
              </label>
              <input
                type="number"
                step="0.01"
                value={form.montantHt}
                onChange={(e) =>
                  setForm({ ...form, montantHt: parseFloat(e.target.value) })
                }
                className="w-full px-3 py-2 rounded-lg border text-sm"
                style={inputStyle}
                required
              />
            </div>
            <div>
              <label
                className="text-xs font-medium block mb-1"
                style={{ color: "var(--text-secondary)" }}
              >
                TVA (%)
              </label>
              <input
                type="number"
                value={form.tva}
                onChange={(e) =>
                  setForm({ ...form, tva: parseFloat(e.target.value) })
                }
                className="w-full px-3 py-2 rounded-lg border text-sm"
                style={inputStyle}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label
                className="text-xs font-medium block mb-1"
                style={{ color: "var(--text-secondary)" }}
              >
                Jours prestés
              </label>
              <input
                type="number"
                value={form.joursPrestes}
                onChange={(e) =>
                  setForm({
                    ...form,
                    joursPrestes: parseInt(e.target.value),
                  })
                }
                className="w-full px-3 py-2 rounded-lg border text-sm"
                style={inputStyle}
                required
              />
            </div>
            <div>
              <label
                className="text-xs font-medium block mb-1"
                style={{ color: "var(--text-secondary)" }}
              >
                TJM
              </label>
              <input
                type="number"
                value={form.tjm}
                onChange={(e) =>
                  setForm({ ...form, tjm: parseFloat(e.target.value) })
                }
                className="w-full px-3 py-2 rounded-lg border text-sm"
                style={inputStyle}
                required
              />
            </div>
          </div>

          <div>
            <label
              className="text-xs font-medium block mb-1"
              style={{ color: "var(--text-secondary)" }}
            >
              Date de facture
            </label>
            <input
              type="date"
              value={form.dateFacture}
              onChange={(e) =>
                setForm({ ...form, dateFacture: e.target.value })
              }
              className="w-full px-3 py-2 rounded-lg border text-sm"
              style={inputStyle}
              required
            />
          </div>

          {/* TTC preview */}
          <div
            className="rounded-lg p-3 text-center"
            style={{ backgroundColor: "var(--border-color)" }}
          >
            <span
              className="text-xs"
              style={{ color: "var(--text-secondary)" }}
            >
              Total TTC :{" "}
            </span>
            <span
              className="font-bold"
              style={{ color: "var(--text-primary)" }}
            >
              {new Intl.NumberFormat("fr-FR", {
                style: "currency",
                currency: "EUR",
              }).format(form.montantHt * (1 + form.tva / 100))}
            </span>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2.5 rounded-lg border text-sm font-medium transition-colors"
              style={{
                borderColor: "var(--border-color)",
                color: "var(--text-secondary)",
                backgroundColor: "transparent",
              }}
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 px-4 py-2.5 rounded-lg text-sm font-medium text-white transition-colors disabled:opacity-50"
              style={{ backgroundColor: "var(--button-primary)" }}
            >
              {submitting ? "Création..." : "Créer la facture"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
