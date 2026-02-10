"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { formatCurrency } from "@/lib/utils";
import {
  X,
  Car,
  MapPin,
  Zap,
  Plus,
  Trash2,
  Star,
} from "lucide-react";

const BAREME_IK = 0.447;

interface TravelFavorite {
  id: string;
  label: string;
  distance: number;
  clientId: string | null;
  client: { nom: string } | null;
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

interface AddExpenseSheetProps {
  onClose: () => void;
  onCreated: () => void;
}

export default function AddExpenseSheet({ onClose, onCreated }: AddExpenseSheetProps) {
  const [mode, setMode] = useState<"manual" | "ik">("manual");
  const [saving, setSaving] = useState(false);

  // Favorites
  const [favorites, setFavorites] = useState<TravelFavorite[]>([]);
  const [loadingFavs, setLoadingFavs] = useState(true);
  const [showAddFav, setShowAddFav] = useState(false);
  const [newFavLabel, setNewFavLabel] = useState("");
  const [newFavKm, setNewFavKm] = useState("");
  const [savingFav, setSavingFav] = useState(false);

  // Manual fields
  const [label, setLabel] = useState("");
  const [montantHt, setMontantHt] = useState("");
  const [tva, setTva] = useState("20");
  const [type, setType] = useState<"NDF" | "FACTURE">("NDF");
  const [categorie, setCategorie] = useState("AUTRE");
  const [source, setSource] = useState<"PRO" | "PERSO">("PRO");
  const [datePaiement, setDatePaiement] = useState(
    new Date().toISOString().split("T")[0]
  );

  // IK fields
  const [trajet, setTrajet] = useState("");
  const [km, setKm] = useState("");
  const [dateIk, setDateIk] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [saveAsFavorite, setSaveAsFavorite] = useState(false);

  const ikMontant = parseFloat(km || "0") * BAREME_IK;

  // Load favorites
  const fetchFavorites = useCallback(async () => {
    try {
      const res = await fetch("/api/expenses/favorites");
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) setFavorites(data);
      }
    } catch (err) {
      console.error("fetch favorites error:", err);
    } finally {
      setLoadingFavs(false);
    }
  }, []);

  useEffect(() => {
    fetchFavorites();
  }, [fetchFavorites]);

  // Add favorite
  const handleAddFavorite = async () => {
    if (!newFavLabel.trim() || !newFavKm) return;
    setSavingFav(true);
    try {
      const res = await fetch("/api/expenses/favorites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          label: newFavLabel.trim(),
          distance: parseFloat(newFavKm),
        }),
      });
      if (res.ok) {
        await fetchFavorites();
        setNewFavLabel("");
        setNewFavKm("");
        setShowAddFav(false);
      }
    } catch (err) {
      console.error("add favorite error:", err);
    } finally {
      setSavingFav(false);
    }
  };

  // Delete favorite
  const handleDeleteFavorite = async (id: string) => {
    try {
      const res = await fetch(`/api/expenses/favorites?id=${id}`, { method: "DELETE" });
      if (res.ok) {
        setFavorites((prev) => prev.filter((f) => f.id !== id));
      }
    } catch (err) {
      console.error("delete favorite error:", err);
    }
  };

  const handleSubmitManual = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!label.trim() || !montantHt) return;
    setSaving(true);
    try {
      const res = await fetch("/api/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          label: label.trim(),
          montantHt: parseFloat(montantHt),
          tva: parseFloat(tva),
          type,
          categorie,
          source,
          datePaiement,
        }),
      });
      if (res.ok) onCreated();
    } catch (err) {
      console.error("create expense error:", err);
    } finally {
      setSaving(false);
    }
  };

  const handleSubmitIK = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trajet.trim() || !km) return;
    setSaving(true);
    try {
      // Create expense
      const res = await fetch("/api/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          label: trajet.trim(),
          montantHt: Math.round(ikMontant * 100) / 100,
          tva: 0,
          type: "IK",
          categorie: "TRANSPORT",
          source: "PERSO",
          datePaiement: dateIk,
          km: parseFloat(km),
          trajet: trajet.trim(),
        }),
      });

      // Save as favorite if checked
      if (saveAsFavorite && res.ok) {
        await fetch("/api/expenses/favorites", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            label: trajet.trim(),
            distance: parseFloat(km),
          }),
        });
      }

      if (res.ok) onCreated();
    } catch (err) {
      console.error("create IK error:", err);
    } finally {
      setSaving(false);
    }
  };

  const handleQuickIK = async (fav: TravelFavorite) => {
    setSaving(true);
    try {
      const res = await fetch("/api/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          label: fav.label,
          montantHt: Math.round(fav.distance * BAREME_IK * 100) / 100,
          tva: 0,
          type: "IK",
          categorie: "TRANSPORT",
          source: "PERSO",
          datePaiement: new Date().toISOString().split("T")[0],
          km: fav.distance,
          trajet: fav.label,
        }),
      });
      if (res.ok) onCreated();
    } catch (err) {
      console.error("quick IK error:", err);
    } finally {
      setSaving(false);
    }
  };

  const inputStyle = {
    backgroundColor: "var(--background-app)",
    borderColor: "var(--border-color)",
    color: "var(--text-primary)",
  };

  return (
    <>
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-40"
        style={{ backgroundColor: "rgba(0,0,0,0.4)" }}
        onClick={onClose}
      />

      {/* Sheet */}
      <motion.div
        initial={{ x: "100%" }}
        animate={{ x: 0 }}
        exit={{ x: "100%" }}
        transition={{ type: "spring", damping: 30, stiffness: 300 }}
        className="fixed right-0 top-0 bottom-0 z-50 w-full max-w-lg overflow-y-auto border-l"
        style={{
          backgroundColor: "var(--background-app)",
          borderColor: "var(--border-color)",
        }}
      >
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b" style={{ borderColor: "var(--border-color)" }}>
            <h2 className="text-lg font-bold" style={{ color: "var(--text-primary)" }}>
              Nouvelle dépense
            </h2>
            <button onClick={onClose} className="p-2 rounded-lg" style={{ color: "var(--text-secondary)" }}>
              <X size={20} />
            </button>
          </div>

          {/* Mode tabs */}
          <div className="flex border-b" style={{ borderColor: "var(--border-color)" }}>
            <button
              onClick={() => setMode("manual")}
              className="flex-1 py-3 text-sm font-medium text-center relative"
              style={{ color: mode === "manual" ? "var(--button-primary)" : "var(--text-secondary)" }}
            >
              Saisie manuelle
              {mode === "manual" && (
                <motion.div
                  layoutId="expense-tab"
                  className="absolute bottom-0 left-0 right-0 h-0.5"
                  style={{ backgroundColor: "var(--button-primary)" }}
                />
              )}
            </button>
            <button
              onClick={() => setMode("ik")}
              className="flex-1 py-3 text-sm font-medium text-center relative"
              style={{ color: mode === "ik" ? "var(--button-primary)" : "var(--text-secondary)" }}
            >
              <div className="flex items-center justify-center gap-1.5">
                <Car size={14} />
                Frais kilométriques
              </div>
              {mode === "ik" && (
                <motion.div
                  layoutId="expense-tab"
                  className="absolute bottom-0 left-0 right-0 h-0.5"
                  style={{ backgroundColor: "var(--button-primary)" }}
                />
              )}
            </button>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-6">
            {mode === "manual" ? (
              <form id="manual-form" onSubmit={handleSubmitManual} className="space-y-4">
                {/* Libellé */}
                <div>
                  <label className="text-xs font-medium mb-1 block" style={{ color: "var(--text-secondary)" }}>
                    Libellé *
                  </label>
                  <input
                    type="text"
                    required
                    value={label}
                    onChange={(e) => setLabel(e.target.value)}
                    placeholder="Repas client, Parking Troyes..."
                    className="w-full px-3 py-2.5 rounded-xl border text-sm outline-none"
                    style={inputStyle}
                  />
                </div>

                {/* Montant + TVA */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-medium mb-1 block" style={{ color: "var(--text-secondary)" }}>
                      Montant HT *
                    </label>
                    <input
                      type="number"
                      required
                      step="0.01"
                      value={montantHt}
                      onChange={(e) => setMontantHt(e.target.value)}
                      placeholder="0.00"
                      className="w-full px-3 py-2.5 rounded-xl border text-sm outline-none"
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium mb-1 block" style={{ color: "var(--text-secondary)" }}>
                      TVA (%)
                    </label>
                    <select
                      value={tva}
                      onChange={(e) => setTva(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl border text-sm outline-none"
                      style={inputStyle}
                    >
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
                    <label className="text-xs font-medium mb-1 block" style={{ color: "var(--text-secondary)" }}>
                      Type
                    </label>
                    <select
                      value={type}
                      onChange={(e) => setType(e.target.value as "NDF" | "FACTURE")}
                      className="w-full px-3 py-2.5 rounded-xl border text-sm outline-none"
                      style={inputStyle}
                    >
                      <option value="NDF">Note de frais</option>
                      <option value="FACTURE">Facture</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-medium mb-1 block" style={{ color: "var(--text-secondary)" }}>
                      Source
                    </label>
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
                  <label className="text-xs font-medium mb-1 block" style={{ color: "var(--text-secondary)" }}>
                    Catégorie
                  </label>
                  <select
                    value={categorie}
                    onChange={(e) => setCategorie(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border text-sm outline-none"
                    style={inputStyle}
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c.value} value={c.value}>{c.label}</option>
                    ))}
                  </select>
                </div>

                {/* Date */}
                <div>
                  <label className="text-xs font-medium mb-1 block" style={{ color: "var(--text-secondary)" }}>
                    Date
                  </label>
                  <input
                    type="date"
                    value={datePaiement}
                    onChange={(e) => setDatePaiement(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border text-sm outline-none"
                    style={inputStyle}
                  />
                </div>
              </form>
            ) : (
              <div className="space-y-6">
                {/* ===== Dynamic Favorites ===== */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-semibold flex items-center gap-2" style={{ color: "var(--text-primary)" }}>
                      <Zap size={14} style={{ color: "var(--status-warning)" }} />
                      Trajets favoris
                    </h3>
                    <button
                      type="button"
                      onClick={() => setShowAddFav(!showAddFav)}
                      className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all"
                      style={{
                        backgroundColor: showAddFav ? "var(--button-primary)" : "rgba(99, 102, 241, 0.08)",
                        color: showAddFav ? "#fff" : "var(--button-primary)",
                      }}
                    >
                      <Plus size={12} />
                      Ajouter
                    </button>
                  </div>

                  {/* Add favorite mini-form */}
                  <AnimatePresence>
                    {showAddFav && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        className="mb-3 overflow-hidden"
                      >
                        <div
                          className="p-4 rounded-xl border space-y-3"
                          style={{
                            backgroundColor: "var(--background-card)",
                            borderColor: "var(--border-color)",
                          }}
                        >
                          <div>
                            <label className="text-[10px] font-medium mb-1 block" style={{ color: "var(--text-secondary)" }}>
                              Nom du trajet
                            </label>
                            <input
                              type="text"
                              value={newFavLabel}
                              onChange={(e) => setNewFavLabel(e.target.value)}
                              placeholder="AR Soulaines – Reims"
                              className="w-full px-3 py-2 rounded-xl border text-sm outline-none"
                              style={inputStyle}
                            />
                          </div>
                          <div>
                            <label className="text-[10px] font-medium mb-1 block" style={{ color: "var(--text-secondary)" }}>
                              Distance (km)
                            </label>
                            <input
                              type="number"
                              step="0.1"
                              value={newFavKm}
                              onChange={(e) => setNewFavKm(e.target.value)}
                              placeholder="0"
                              className="w-full px-3 py-2 rounded-xl border text-sm outline-none"
                              style={inputStyle}
                            />
                          </div>
                          {/* Preview */}
                          {parseFloat(newFavKm || "0") > 0 && (
                            <div
                              className="flex items-center justify-between px-3 py-2 rounded-lg text-xs"
                              style={{ backgroundColor: "rgba(34, 197, 94, 0.08)" }}
                            >
                              <span style={{ color: "var(--text-secondary)" }}>
                                {newFavKm} km x {BAREME_IK} €/km
                              </span>
                              <span className="font-bold" style={{ color: "var(--status-success)" }}>
                                {formatCurrency(Math.round(parseFloat(newFavKm || "0") * BAREME_IK * 100) / 100)}
                              </span>
                            </div>
                          )}
                          <button
                            type="button"
                            onClick={handleAddFavorite}
                            disabled={savingFav || !newFavLabel.trim() || !newFavKm}
                            className="w-full py-2 rounded-xl text-xs font-semibold text-white disabled:opacity-50"
                            style={{ backgroundColor: "var(--button-primary)" }}
                          >
                            {savingFav ? "Enregistrement..." : "Enregistrer le favori"}
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Favorites list */}
                  <div className="space-y-2">
                    {loadingFavs ? (
                      <div className="flex items-center justify-center py-6">
                        <div className="w-4 h-4 border-2 border-t-transparent rounded-full animate-spin" style={{ borderColor: "var(--button-primary)", borderTopColor: "transparent" }} />
                      </div>
                    ) : favorites.length === 0 ? (
                      <div
                        className="text-center py-6 rounded-xl border border-dashed"
                        style={{ borderColor: "var(--border-color)" }}
                      >
                        <Star size={20} className="mx-auto mb-2" style={{ color: "var(--border-color)" }} />
                        <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
                          Aucun trajet favori
                        </p>
                        <p className="text-[10px] mt-0.5" style={{ color: "var(--text-secondary)" }}>
                          Cliquez sur &quot;Ajouter&quot; pour créer votre premier favori
                        </p>
                      </div>
                    ) : (
                      favorites.map((fav) => (
                        <div
                          key={fav.id}
                          className="group relative flex items-center justify-between px-4 py-3 rounded-xl border text-sm transition-all hover:scale-[1.01]"
                          style={{
                            backgroundColor: "var(--background-card)",
                            borderColor: "var(--border-color)",
                          }}
                        >
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => handleQuickIK(fav)}
                            className="flex items-center gap-3 flex-1 text-left"
                          >
                            <div
                              className="p-2 rounded-lg flex-shrink-0"
                              style={{ backgroundColor: "rgba(124, 58, 237, 0.1)" }}
                            >
                              <MapPin size={14} style={{ color: "#7c3aed" }} />
                            </div>
                            <div>
                              <p className="font-medium" style={{ color: "var(--text-primary)" }}>
                                {fav.label}
                              </p>
                              <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
                                {fav.distance} km x {BAREME_IK} €/km
                                {fav.client && (
                                  <span className="ml-1.5 opacity-70">
                                    — {fav.client.nom}
                                  </span>
                                )}
                              </p>
                            </div>
                          </button>

                          <div className="flex items-center gap-2">
                            <span className="font-bold" style={{ color: "var(--status-success)" }}>
                              {formatCurrency(Math.round(fav.distance * BAREME_IK * 100) / 100)}
                            </span>
                            {/* Delete button */}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteFavorite(fav.id);
                              }}
                              className="p-1 rounded opacity-0 group-hover:opacity-100 transition-opacity"
                              style={{ color: "var(--status-danger)" }}
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* ===== Custom IK form ===== */}
                <div
                  className="pt-5 border-t"
                  style={{ borderColor: "var(--border-color)" }}
                >
                  <h3 className="text-sm font-semibold mb-3 flex items-center gap-2" style={{ color: "var(--text-primary)" }}>
                    <Car size={14} style={{ color: "var(--button-primary)" }} />
                    Trajet personnalisé
                  </h3>
                  <form id="ik-form" onSubmit={handleSubmitIK} className="space-y-4">
                    <div>
                      <label className="text-xs font-medium mb-1 block" style={{ color: "var(--text-secondary)" }}>
                        Trajet *
                      </label>
                      <input
                        type="text"
                        required
                        value={trajet}
                        onChange={(e) => setTrajet(e.target.value)}
                        placeholder="AR Soulaines – Paris"
                        className="w-full px-3 py-2.5 rounded-xl border text-sm outline-none"
                        style={inputStyle}
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs font-medium mb-1 block" style={{ color: "var(--text-secondary)" }}>
                          Distance (km) *
                        </label>
                        <input
                          type="number"
                          required
                          step="0.1"
                          value={km}
                          onChange={(e) => setKm(e.target.value)}
                          placeholder="0"
                          className="w-full px-3 py-2.5 rounded-xl border text-sm outline-none"
                          style={inputStyle}
                        />
                      </div>
                      <div>
                        <label className="text-xs font-medium mb-1 block" style={{ color: "var(--text-secondary)" }}>
                          Date
                        </label>
                        <input
                          type="date"
                          value={dateIk}
                          onChange={(e) => setDateIk(e.target.value)}
                          className="w-full px-3 py-2.5 rounded-xl border text-sm outline-none"
                          style={inputStyle}
                        />
                      </div>
                    </div>

                    {/* IK preview */}
                    {parseFloat(km || "0") > 0 && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        className="px-4 py-3 rounded-xl"
                        style={{ backgroundColor: "rgba(34, 197, 94, 0.08)" }}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs" style={{ color: "var(--text-secondary)" }}>
                            {km} km x {BAREME_IK} €/km
                          </span>
                          <span className="font-bold text-sm" style={{ color: "var(--status-success)" }}>
                            {formatCurrency(Math.round(ikMontant * 100) / 100)}
                          </span>
                        </div>
                      </motion.div>
                    )}

                    {/* Save as favorite checkbox */}
                    {trajet.trim() && parseFloat(km || "0") > 0 && (
                      <motion.label
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="flex items-center gap-2.5 cursor-pointer px-3 py-2.5 rounded-xl border transition-all"
                        style={{
                          borderColor: saveAsFavorite ? "var(--button-primary)" : "var(--border-color)",
                          backgroundColor: saveAsFavorite ? "rgba(99, 102, 241, 0.06)" : "transparent",
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={saveAsFavorite}
                          onChange={(e) => setSaveAsFavorite(e.target.checked)}
                          className="sr-only"
                        />
                        <div
                          className="w-4 h-4 rounded border-2 flex items-center justify-center transition-all flex-shrink-0"
                          style={{
                            borderColor: saveAsFavorite ? "var(--button-primary)" : "var(--border-color)",
                            backgroundColor: saveAsFavorite ? "var(--button-primary)" : "transparent",
                          }}
                        >
                          {saveAsFavorite && (
                            <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
                              <path d="M1 4L3.5 6.5L9 1" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                            </svg>
                          )}
                        </div>
                        <div>
                          <span className="text-xs font-medium" style={{ color: "var(--text-primary)" }}>
                            Enregistrer ce trajet dans mes favoris
                          </span>
                          <p className="text-[10px]" style={{ color: "var(--text-secondary)" }}>
                            Réutilisable en 1 clic la prochaine fois
                          </p>
                        </div>
                        <Star size={14} className="ml-auto flex-shrink-0" style={{ color: saveAsFavorite ? "var(--status-warning)" : "var(--border-color)" }} />
                      </motion.label>
                    )}
                  </form>
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="p-6 border-t" style={{ borderColor: "var(--border-color)" }}>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={onClose}
                disabled={saving}
                className="flex-1 px-4 py-2.5 rounded-xl text-sm font-medium border"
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
                form={mode === "manual" ? "manual-form" : "ik-form"}
                disabled={saving}
                className="flex-1 px-4 py-2.5 rounded-xl text-sm font-semibold text-white disabled:opacity-50"
                style={{ backgroundColor: "var(--button-primary)" }}
              >
                {saving ? "Création..." : "Créer"}
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    </>
  );
}
