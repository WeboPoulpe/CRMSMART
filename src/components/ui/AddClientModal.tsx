"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { X, MapPin, Sparkles, User } from "lucide-react";

const FRR_PLUS_CITIES = [
  "soulaines", "connantre", "givry", "vitry-le-françois", "saint-dizier",
  "bar-sur-aube", "brienne-le-château", "joinville", "wassy",
];
const STANDARD_CITIES = [
  "paris", "lyon", "marseille", "toulouse", "bordeaux",
  "nantes", "strasbourg", "lille", "reims", "troyes",
];

function detectZone(ville: string): "FRR" | "FRR_PLUS" | "STANDARD" {
  const lower = ville.toLowerCase().trim();
  if (FRR_PLUS_CITIES.some((c) => lower.includes(c))) return "FRR_PLUS";
  if (STANDARD_CITIES.some((c) => lower.includes(c))) return "STANDARD";
  return "FRR";
}

const ZONE_LABELS: Record<string, { label: string; bg: string; text: string }> = {
  FRR_PLUS: { label: "FRR+", bg: "#7c3aed", text: "#ffffff" },
  FRR: { label: "FRR", bg: "#3b82f6", text: "#ffffff" },
  STANDARD: { label: "Standard", bg: "var(--border-color)", text: "var(--text-secondary)" },
};

export interface ClientFormData {
  id?: string;
  nom: string;
  contactName: string;
  streetNumber: string;
  streetName: string;
  zipCode: string;
  ville: string;
  zone?: string;
  email: string;
  telephone: string;
  siret: string;
}

interface AddClientModalProps {
  onClose: () => void;
  onCreated: () => void;
  editData?: ClientFormData | null;
}

export default function AddClientModal({ onClose, onCreated, editData }: AddClientModalProps) {
  const isEdit = !!editData?.id;

  const [nom, setNom] = useState(editData?.nom || "");
  const [contactName, setContactName] = useState(editData?.contactName || "");
  const [streetNumber, setStreetNumber] = useState(editData?.streetNumber || "");
  const [streetName, setStreetName] = useState(editData?.streetName || "");
  const [zipCode, setZipCode] = useState(editData?.zipCode || "");
  const [ville, setVille] = useState(editData?.ville || "");
  const [email, setEmail] = useState(editData?.email || "");
  const [telephone, setTelephone] = useState(editData?.telephone || "");
  const [siret, setSiret] = useState(editData?.siret || "");
  const [zoneOverride, setZoneOverride] = useState<string | null>(editData?.zone || null);
  const [saving, setSaving] = useState(false);

  const autoZone = detectZone(ville);
  const zone = zoneOverride || autoZone;
  const zc = ZONE_LABELS[zone];

  useEffect(() => {
    if (!isEdit) setZoneOverride(null);
  }, [ville, isEdit]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nom.trim() || !ville.trim()) return;

    setSaving(true);
    try {
      const payload = {
        ...(isEdit && { id: editData.id }),
        nom: nom.trim(),
        contactName: contactName.trim() || null,
        streetNumber: streetNumber.trim() || null,
        streetName: streetName.trim() || null,
        zipCode: zipCode.trim() || null,
        ville: ville.trim(),
        zone,
        email: email.trim() || null,
        telephone: telephone.trim() || null,
        siret: siret.trim() || null,
      };

      const res = await fetch("/api/clients", {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        onCreated();
      }
    } catch (err) {
      console.error("save client error:", err);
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
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50"
        style={{ backgroundColor: "rgba(0,0,0,0.5)" }}
        onClick={onClose}
      />

      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        transition={{ type: "spring", damping: 25, stiffness: 300 }}
        className="fixed inset-0 z-50 flex items-center justify-center pointer-events-none"
      >
        <form
          onSubmit={handleSubmit}
          onClick={(e) => e.stopPropagation()}
          className="pointer-events-auto rounded-2xl border w-full max-w-lg mx-4 overflow-hidden max-h-[90vh] flex flex-col"
          style={{
            backgroundColor: "var(--background-card)",
            borderColor: "var(--border-color)",
          }}
        >
          {/* Header */}
          <div
            className="flex items-center justify-between px-6 py-4 border-b flex-shrink-0"
            style={{ borderColor: "var(--border-color)" }}
          >
            <h2 className="text-lg font-bold" style={{ color: "var(--text-primary)" }}>
              {isEdit ? "Modifier le client" : "Nouveau client"}
            </h2>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg"
              style={{ color: "var(--text-secondary)" }}
            >
              <X size={18} />
            </button>
          </div>

          {/* Form fields */}
          <div className="p-6 space-y-4 overflow-y-auto flex-1">
            {/* Nom de l'entreprise */}
            <div>
              <label className="text-xs font-medium mb-1 block" style={{ color: "var(--text-secondary)" }}>
                Nom de l&apos;entreprise *
              </label>
              <input
                type="text"
                required
                value={nom}
                onChange={(e) => setNom(e.target.value)}
                placeholder="CGR Conseil"
                className="w-full px-3 py-2.5 rounded-xl border text-sm outline-none focus:ring-2"
                style={inputStyle}
              />
            </div>

            {/* Nom du contact */}
            <div>
              <label className="text-xs font-medium mb-1 block" style={{ color: "var(--text-secondary)" }}>
                Nom du contact
              </label>
              <div className="relative">
                <User
                  size={14}
                  className="absolute left-3 top-1/2 -translate-y-1/2"
                  style={{ color: "var(--text-secondary)" }}
                />
                <input
                  type="text"
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  placeholder="Jean Dupont"
                  className="w-full pl-8 pr-4 py-2.5 rounded-xl border text-sm outline-none focus:ring-2"
                  style={inputStyle}
                />
              </div>
            </div>

            {/* Adresse : Numéro + Rue sur une ligne */}
            <div>
              <label className="text-xs font-medium mb-1 block" style={{ color: "var(--text-secondary)" }}>
                Adresse
              </label>
              <div className="grid grid-cols-[80px_1fr] gap-2">
                <input
                  type="text"
                  value={streetNumber}
                  onChange={(e) => setStreetNumber(e.target.value)}
                  placeholder="N°"
                  className="w-full px-3 py-2.5 rounded-xl border text-sm outline-none focus:ring-2"
                  style={inputStyle}
                />
                <input
                  type="text"
                  value={streetName}
                  onChange={(e) => setStreetName(e.target.value)}
                  placeholder="Rue de la Paix"
                  className="w-full px-3 py-2.5 rounded-xl border text-sm outline-none focus:ring-2"
                  style={inputStyle}
                />
              </div>
            </div>

            {/* Code postal + Ville sur une ligne */}
            <div className="grid grid-cols-[120px_1fr] gap-2">
              <div>
                <label className="text-xs font-medium mb-1 block" style={{ color: "var(--text-secondary)" }}>
                  Code postal
                </label>
                <input
                  type="text"
                  value={zipCode}
                  onChange={(e) => setZipCode(e.target.value)}
                  placeholder="75001"
                  className="w-full px-3 py-2.5 rounded-xl border text-sm outline-none focus:ring-2"
                  style={inputStyle}
                />
              </div>
              <div>
                <label className="text-xs font-medium mb-1 block" style={{ color: "var(--text-secondary)" }}>
                  Ville *
                </label>
                <div className="relative">
                  <MapPin
                    size={14}
                    className="absolute left-3 top-1/2 -translate-y-1/2"
                    style={{ color: "var(--text-secondary)" }}
                  />
                  <input
                    type="text"
                    required
                    value={ville}
                    onChange={(e) => setVille(e.target.value)}
                    placeholder="Soulaines-Dhuys"
                    className="w-full pl-8 pr-4 py-2.5 rounded-xl border text-sm outline-none focus:ring-2"
                    style={inputStyle}
                  />
                </div>
              </div>
            </div>

            {/* Auto-zonage indicator */}
            {ville.trim() && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                className="flex items-center gap-2"
              >
                <Sparkles size={12} style={{ color: "var(--button-primary)" }} />
                <span className="text-xs" style={{ color: "var(--text-secondary)" }}>
                  Zone détectée :
                </span>
                <span
                  className="px-2 py-0.5 rounded text-[10px] font-bold"
                  style={{ backgroundColor: zc.bg, color: zc.text }}
                >
                  {zc.label}
                </span>
                <div className="flex gap-1 ml-auto">
                  {(["FRR_PLUS", "FRR", "STANDARD"] as const).map((z) => {
                    if (z === zone) return null;
                    const lbl = ZONE_LABELS[z];
                    return (
                      <button
                        key={z}
                        type="button"
                        onClick={() => setZoneOverride(z)}
                        className="px-1.5 py-0.5 rounded text-[9px] font-medium border"
                        style={{
                          borderColor: "var(--border-color)",
                          color: "var(--text-secondary)",
                        }}
                      >
                        {lbl.label}
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            )}

            {/* Email + Téléphone */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium mb-1 block" style={{ color: "var(--text-secondary)" }}>
                  Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="contact@entreprise.fr"
                  className="w-full px-3 py-2.5 rounded-xl border text-sm outline-none focus:ring-2"
                  style={inputStyle}
                />
              </div>
              <div>
                <label className="text-xs font-medium mb-1 block" style={{ color: "var(--text-secondary)" }}>
                  Téléphone
                </label>
                <input
                  type="tel"
                  value={telephone}
                  onChange={(e) => setTelephone(e.target.value)}
                  placeholder="01 23 45 67 89"
                  className="w-full px-3 py-2.5 rounded-xl border text-sm outline-none focus:ring-2"
                  style={inputStyle}
                />
              </div>
            </div>

            {/* SIRET */}
            <div>
              <label className="text-xs font-medium mb-1 block" style={{ color: "var(--text-secondary)" }}>
                SIRET
              </label>
              <input
                type="text"
                value={siret}
                onChange={(e) => setSiret(e.target.value)}
                placeholder="123 456 789 00012"
                className="w-full px-3 py-2.5 rounded-xl border text-sm outline-none focus:ring-2"
                style={inputStyle}
              />
            </div>
          </div>

          {/* Footer */}
          <div
            className="flex gap-3 px-6 py-4 border-t flex-shrink-0"
            style={{ borderColor: "var(--border-color)" }}
          >
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="flex-1 px-4 py-2.5 rounded-xl text-sm font-medium border transition-colors"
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
              disabled={saving || !nom.trim() || !ville.trim()}
              className="flex-1 px-4 py-2.5 rounded-xl text-sm font-semibold text-white transition-all disabled:opacity-50"
              style={{ backgroundColor: "var(--button-primary)" }}
            >
              {saving ? "Enregistrement..." : isEdit ? "Enregistrer" : "Créer le client"}
            </button>
          </div>
        </form>
      </motion.div>
    </>
  );
}
