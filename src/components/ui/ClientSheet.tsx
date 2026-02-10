"use client";

import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import { formatCurrency } from "@/lib/utils";
import {
  X,
  MapPin,
  Mail,
  Phone,
  Building2,
  FileText,
  Briefcase,
  Calendar,
  CheckCircle2,
  Clock,
  TrendingUp,
  Pencil,
  User,
  StickyNote,
  Save,
  Loader2,
} from "lucide-react";

interface Invoice {
  id: string;
  reference: string;
  montantHt: number;
  tva: number;
  joursPrestes: number;
  tjm: number;
  dateFacture: string;
  payee: boolean;
}

interface Deal {
  id: string;
  projet: string;
  montantHt: number;
  stage: string;
  dateRelance: string | null;
  notes: string | null;
}

interface ClientDetail {
  id: string;
  nom: string;
  contactName: string | null;
  streetNumber: string | null;
  streetName: string | null;
  zipCode: string | null;
  ville: string;
  zone: string;
  email: string | null;
  telephone: string | null;
  siret: string | null;
  notes: string | null;
  actif: boolean;
  createdAt: string;
  invoices: Invoice[];
  deals: Deal[];
}

const ZONE_CONFIG: Record<string, { label: string; bg: string; text: string }> = {
  FRR_PLUS: { label: "FRR+", bg: "#7c3aed", text: "#ffffff" },
  FRR: { label: "FRR", bg: "#3b82f6", text: "#ffffff" },
  STANDARD: { label: "Standard", bg: "var(--border-color)", text: "var(--text-secondary)" },
};

const STAGE_CONFIG: Record<string, { label: string; color: string }> = {
  PROSPECT: { label: "Prospect", color: "#6366f1" },
  DEVIS_ENVOYE: { label: "Devis envoyé", color: "#f59e0b" },
  SIGNE: { label: "Signé", color: "#22c55e" },
  PERDU: { label: "Perdu", color: "#ef4444" },
};

function formatDate(dateStr: string) {
  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(dateStr));
}

function formatAddress(client: ClientDetail): string | null {
  const parts: string[] = [];
  if (client.streetNumber) parts.push(client.streetNumber);
  if (client.streetName) parts.push(client.streetName);
  if (parts.length === 0) return null;
  const line1 = parts.join(" ");
  const line2Parts: string[] = [];
  if (client.zipCode) line2Parts.push(client.zipCode);
  line2Parts.push(client.ville);
  return `${line1}, ${line2Parts.join(" ")}`;
}

interface ClientSheetProps {
  clientId: string;
  onClose: () => void;
  onEdit?: (client: ClientDetail) => void;
  onUpdated?: () => void;
}

export default function ClientSheet({ clientId, onClose, onEdit, onUpdated }: ClientSheetProps) {
  const [client, setClient] = useState<ClientDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"invoices" | "deals" | "notes">("invoices");

  // Notes state
  const [notesValue, setNotesValue] = useState("");
  const [notesSaving, setNotesSaving] = useState(false);
  const [notesSaved, setNotesSaved] = useState(false);

  const loadClient = useCallback(async () => {
    try {
      const res = await fetch(`/api/clients/${clientId}`);
      if (res.ok) {
        const data = await res.json();
        setClient(data);
        setNotesValue(data.notes || "");
      }
    } catch (err) {
      console.error("ClientSheet load error:", err);
    } finally {
      setLoading(false);
    }
  }, [clientId]);

  useEffect(() => {
    loadClient();
  }, [loadClient]);

  const handleSaveNotes = async () => {
    if (!client) return;
    setNotesSaving(true);
    try {
      const res = await fetch("/api/clients", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: client.id, notes: notesValue }),
      });
      if (res.ok) {
        setClient({ ...client, notes: notesValue });
        setNotesSaved(true);
        onUpdated?.();
        setTimeout(() => setNotesSaved(false), 2000);
      }
    } catch (err) {
      console.error("save notes error:", err);
    } finally {
      setNotesSaving(false);
    }
  };

  const zc = client ? ZONE_CONFIG[client.zone] || ZONE_CONFIG.STANDARD : ZONE_CONFIG.STANDARD;

  const totalCA = client?.invoices.reduce((s, i) => s + i.montantHt, 0) ?? 0;
  const totalJours = client?.invoices.reduce((s, i) => s + i.joursPrestes, 0) ?? 0;
  const tjmMoyen = totalJours > 0 ? Math.round(totalCA / totalJours) : 0;
  const address = client ? formatAddress(client) : null;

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
        className="fixed right-0 top-0 bottom-0 z-50 w-full max-w-lg overflow-y-auto border-l"
        style={{
          backgroundColor: "var(--background-app)",
          borderColor: "var(--border-color)",
        }}
      >
        {loading || !client ? (
          <div className="flex items-center justify-center h-full">
            <div className="flex items-center gap-3">
              <div
                className="w-5 h-5 border-2 border-t-transparent rounded-full animate-spin"
                style={{ borderColor: "var(--button-primary)", borderTopColor: "transparent" }}
              />
              <p style={{ color: "var(--text-secondary)" }}>Chargement...</p>
            </div>
          </div>
        ) : (
          <div className="flex flex-col h-full">
            {/* Header */}
            <div
              className="p-6 border-b"
              style={{ borderColor: "var(--border-color)" }}
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h2
                      className="text-xl font-bold"
                      style={{ color: "var(--text-primary)" }}
                    >
                      {client.nom}
                    </h2>
                    <span
                      className="px-2.5 py-1 rounded-lg text-[11px] font-bold"
                      style={{ backgroundColor: zc.bg, color: zc.text }}
                    >
                      {zc.label}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    {client.contactName && (
                      <div className="flex items-center gap-2 text-sm" style={{ color: "var(--text-secondary)" }}>
                        <User size={14} />
                        <span>{client.contactName}</span>
                      </div>
                    )}
                    {address ? (
                      <div className="flex items-center gap-2 text-sm" style={{ color: "var(--text-secondary)" }}>
                        <MapPin size={14} />
                        <span>{address}</span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 text-sm" style={{ color: "var(--text-secondary)" }}>
                        <MapPin size={14} />
                        <span>{client.zipCode ? `${client.zipCode} ` : ""}{client.ville}</span>
                      </div>
                    )}
                    {client.email && (
                      <div className="flex items-center gap-2 text-sm" style={{ color: "var(--text-secondary)" }}>
                        <Mail size={14} />
                        <span>{client.email}</span>
                      </div>
                    )}
                    {client.telephone && (
                      <div className="flex items-center gap-2 text-sm" style={{ color: "var(--text-secondary)" }}>
                        <Phone size={14} />
                        <span>{client.telephone}</span>
                      </div>
                    )}
                    {client.siret && (
                      <div className="flex items-center gap-2 text-sm" style={{ color: "var(--text-secondary)" }}>
                        <Building2 size={14} />
                        <span>SIRET: {client.siret}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  {onEdit && (
                    <button
                      onClick={() => onEdit(client)}
                      className="p-2 rounded-lg transition-colors"
                      style={{ color: "var(--text-secondary)" }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = "var(--border-color)";
                        e.currentTarget.style.color = "var(--button-primary)";
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = "transparent";
                        e.currentTarget.style.color = "var(--text-secondary)";
                      }}
                      title="Modifier le client"
                    >
                      <Pencil size={16} />
                    </button>
                  )}
                  <button
                    onClick={onClose}
                    className="p-2 rounded-lg transition-colors"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    <X size={20} />
                  </button>
                </div>
              </div>

              {/* KPI Mini cards */}
              <div className="grid grid-cols-3 gap-3">
                <div
                  className="rounded-xl p-3 text-center"
                  style={{ backgroundColor: "var(--background-card)", border: "1px solid var(--border-color)" }}
                >
                  <TrendingUp size={16} className="mx-auto mb-1" style={{ color: "var(--status-success)" }} />
                  <p className="text-xs" style={{ color: "var(--text-secondary)" }}>CA Total</p>
                  <p className="font-bold text-sm" style={{ color: "var(--text-primary)" }}>
                    {formatCurrency(totalCA)}
                  </p>
                </div>
                <div
                  className="rounded-xl p-3 text-center"
                  style={{ backgroundColor: "var(--background-card)", border: "1px solid var(--border-color)" }}
                >
                  <Calendar size={16} className="mx-auto mb-1" style={{ color: "var(--status-warning)" }} />
                  <p className="text-xs" style={{ color: "var(--text-secondary)" }}>Jours</p>
                  <p className="font-bold text-sm" style={{ color: "var(--text-primary)" }}>
                    {totalJours}
                  </p>
                </div>
                <div
                  className="rounded-xl p-3 text-center"
                  style={{ backgroundColor: "var(--background-card)", border: "1px solid var(--border-color)" }}
                >
                  <FileText size={16} className="mx-auto mb-1" style={{ color: "var(--button-primary)" }} />
                  <p className="text-xs" style={{ color: "var(--text-secondary)" }}>TJM moy.</p>
                  <p className="font-bold text-sm" style={{ color: "var(--text-primary)" }}>
                    {formatCurrency(tjmMoyen)}
                  </p>
                </div>
              </div>
            </div>

            {/* Tabs */}
            <div className="flex border-b" style={{ borderColor: "var(--border-color)" }}>
              {([
                { key: "invoices" as const, label: "Factures", icon: FileText, count: client.invoices.length },
                { key: "deals" as const, label: "Deals", icon: Briefcase, count: client.deals.length },
                { key: "notes" as const, label: "Notes", icon: StickyNote, count: null },
              ]).map((t) => (
                <button
                  key={t.key}
                  onClick={() => setTab(t.key)}
                  className="flex-1 py-3 text-sm font-medium text-center relative"
                  style={{ color: tab === t.key ? "var(--button-primary)" : "var(--text-secondary)" }}
                >
                  <div className="flex items-center justify-center gap-2">
                    <t.icon size={14} />
                    {t.label}{t.count !== null ? ` (${t.count})` : ""}
                  </div>
                  {tab === t.key && (
                    <motion.div
                      layoutId="tab-indicator"
                      className="absolute bottom-0 left-0 right-0 h-0.5"
                      style={{ backgroundColor: "var(--button-primary)" }}
                    />
                  )}
                </button>
              ))}
            </div>

            {/* Tab Content */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {tab === "invoices" ? (
                client.invoices.length === 0 ? (
                  <p className="text-center py-8 text-sm" style={{ color: "var(--text-secondary)" }}>
                    Aucune facture
                  </p>
                ) : (
                  client.invoices.map((inv) => (
                    <div
                      key={inv.id}
                      className="rounded-xl p-4 border"
                      style={{
                        backgroundColor: "var(--background-card)",
                        borderColor: "var(--border-color)",
                      }}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-bold" style={{ color: "var(--text-primary)" }}>
                          {inv.reference}
                        </span>
                        <div className="flex items-center gap-1.5">
                          {inv.payee ? (
                            <CheckCircle2 size={14} style={{ color: "var(--status-success)" }} />
                          ) : (
                            <Clock size={14} style={{ color: "var(--status-warning)" }} />
                          )}
                          <span
                            className="text-xs font-medium"
                            style={{ color: inv.payee ? "var(--status-success)" : "var(--status-warning)" }}
                          >
                            {inv.payee ? "Payée" : "En attente"}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center justify-between text-xs" style={{ color: "var(--text-secondary)" }}>
                        <span>{formatDate(inv.dateFacture)}</span>
                        <span>{inv.joursPrestes}j x {formatCurrency(inv.tjm)}</span>
                      </div>
                      <div className="mt-2 text-right">
                        <span className="font-bold text-sm" style={{ color: "var(--text-primary)" }}>
                          {formatCurrency(inv.montantHt)} HT
                        </span>
                        <span className="text-xs ml-2" style={{ color: "var(--text-secondary)" }}>
                          ({formatCurrency(inv.montantHt * (1 + inv.tva / 100))} TTC)
                        </span>
                      </div>
                    </div>
                  ))
                )
              ) : tab === "deals" ? (
                client.deals.length === 0 ? (
                  <p className="text-center py-8 text-sm" style={{ color: "var(--text-secondary)" }}>
                    Aucun deal
                  </p>
                ) : (
                  client.deals.map((deal) => {
                    const sc = STAGE_CONFIG[deal.stage] || { label: deal.stage, color: "#6b7280" };
                    return (
                      <div
                        key={deal.id}
                        className="rounded-xl p-4 border"
                        style={{
                          backgroundColor: "var(--background-card)",
                          borderColor: "var(--border-color)",
                        }}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm font-bold" style={{ color: "var(--text-primary)" }}>
                            {deal.projet}
                          </span>
                          <span
                            className="px-2 py-0.5 rounded-full text-[10px] font-bold"
                            style={{ backgroundColor: `${sc.color}20`, color: sc.color }}
                          >
                            {sc.label}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-sm" style={{ color: "var(--text-primary)" }}>
                            {formatCurrency(deal.montantHt)}
                          </span>
                          {deal.dateRelance && (
                            <span className="text-xs flex items-center gap-1" style={{ color: "var(--text-secondary)" }}>
                              <Calendar size={11} />
                              {formatDate(deal.dateRelance)}
                            </span>
                          )}
                        </div>
                        {deal.notes && (
                          <p className="mt-2 text-xs" style={{ color: "var(--text-secondary)" }}>
                            {deal.notes}
                          </p>
                        )}
                      </div>
                    );
                  })
                )
              ) : (
                /* Notes tab */
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-medium" style={{ color: "var(--text-secondary)" }}>
                      Notes et historique de discussion
                    </p>
                    {notesSaved && (
                      <span className="text-xs flex items-center gap-1" style={{ color: "var(--status-success)" }}>
                        <CheckCircle2 size={12} />
                        Enregistré
                      </span>
                    )}
                  </div>
                  <textarea
                    value={notesValue}
                    onChange={(e) => setNotesValue(e.target.value)}
                    placeholder="Historique de discussion, particularités du client, contacts clés..."
                    className="w-full px-4 py-3 rounded-xl border text-sm outline-none focus:ring-2 resize-none"
                    style={{
                      backgroundColor: "var(--background-card)",
                      borderColor: "var(--border-color)",
                      color: "var(--text-primary)",
                      minHeight: 200,
                    }}
                  />
                  <button
                    onClick={handleSaveNotes}
                    disabled={notesSaving || notesValue === (client.notes || "")}
                    className="flex items-center justify-center gap-2 w-full px-4 py-2.5 rounded-xl text-sm font-semibold text-white transition-all disabled:opacity-50"
                    style={{ backgroundColor: "var(--button-primary)" }}
                  >
                    {notesSaving ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : (
                      <Save size={14} />
                    )}
                    {notesSaving ? "Enregistrement..." : "Enregistrer les notes"}
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </motion.div>
    </>
  );
}
