"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Header from "@/components/layout/Header";
import ClientSheet from "@/components/ui/ClientSheet";
import AddClientModal from "@/components/ui/AddClientModal";
import type { ClientFormData } from "@/components/ui/AddClientModal";
import { formatCurrency } from "@/lib/utils";
import {
  Search,
  MapPin,
  Mail,
  Phone,
  Plus,
  Briefcase,
  TrendingUp,
  Users,
  Trash2,
  X,
  AlertTriangle,
  User,
  Pencil,
} from "lucide-react";

// --- Types ---
interface ClientRow {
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
  totalHt: number;
  totalJours: number;
  invoiceCount: number;
  dealCount: number;
  dealsActifs: number;
}

type FilterKey = "ALL" | "FRR_PLUS" | "FRR" | "TOP";

const FILTERS: { key: FilterKey; label: string }[] = [
  { key: "ALL", label: "Tous" },
  { key: "FRR_PLUS", label: "Zone FRR+" },
  { key: "FRR", label: "Zone FRR" },
  { key: "TOP", label: "Top Clients" },
];

const ZONE_CONFIG: Record<string, { label: string; bg: string; text: string; glow: string }> = {
  FRR_PLUS: { label: "FRR+", bg: "#7c3aed", text: "#ffffff", glow: "rgba(124, 58, 237, 0.3)" },
  FRR: { label: "FRR", bg: "#3b82f6", text: "#ffffff", glow: "rgba(59, 130, 246, 0.3)" },
  STANDARD: { label: "Standard", bg: "var(--border-color)", text: "var(--text-secondary)", glow: "transparent" },
};

// --- Main Page ---
export default function ClientsPage() {
  const [clients, setClients] = useState<ClientRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterKey>("ALL");
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [showModal, setShowModal] = useState<"add" | ClientFormData | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ClientRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchClients = useCallback(async () => {
    try {
      const res = await fetch("/api/clients");
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data)) setClients(data);
    } catch (err) {
      console.error("fetchClients error:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchClients();
  }, [fetchClients]);

  const filtered = useMemo(() => {
    let result = clients.filter((c) => c.actif);

    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (c) =>
          c.nom.toLowerCase().includes(q) ||
          c.ville.toLowerCase().includes(q) ||
          (c.email && c.email.toLowerCase().includes(q)) ||
          (c.contactName && c.contactName.toLowerCase().includes(q))
      );
    }

    switch (filter) {
      case "FRR_PLUS":
        result = result.filter((c) => c.zone === "FRR_PLUS");
        break;
      case "FRR":
        result = result.filter((c) => c.zone === "FRR");
        break;
      case "TOP":
        result = result.filter((c) => c.totalHt >= 5000);
        break;
    }

    return result;
  }, [clients, search, filter]);

  const totalCA = useMemo(() => filtered.reduce((s, c) => s + c.totalHt, 0), [filtered]);
  const totalDeals = useMemo(() => filtered.reduce((s, c) => s + c.dealsActifs, 0), [filtered]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/clients?id=${deleteTarget.id}`, { method: "DELETE" });
      if (res.ok) {
        await fetchClients();
        setDeleteTarget(null);
      }
    } catch (err) {
      console.error("delete error:", err);
    } finally {
      setDeleting(false);
    }
  };

  const handleEditFromSheet = (client: { id: string; nom: string; contactName: string | null; streetNumber: string | null; streetName: string | null; zipCode: string | null; ville: string; zone: string; email: string | null; telephone: string | null; siret: string | null }) => {
    setSelectedClientId(null);
    setShowModal({
      id: client.id,
      nom: client.nom,
      contactName: client.contactName || "",
      streetNumber: client.streetNumber || "",
      streetName: client.streetName || "",
      zipCode: client.zipCode || "",
      ville: client.ville,
      zone: client.zone,
      email: client.email || "",
      telephone: client.telephone || "",
      siret: client.siret || "",
    });
  };

  const handleEditFromCard = (e: React.MouseEvent, client: ClientRow) => {
    e.stopPropagation();
    setShowModal({
      id: client.id,
      nom: client.nom,
      contactName: client.contactName || "",
      streetNumber: client.streetNumber || "",
      streetName: client.streetName || "",
      zipCode: client.zipCode || "",
      ville: client.ville,
      zone: client.zone,
      email: client.email || "",
      telephone: client.telephone || "",
      siret: client.siret || "",
    });
  };

  if (loading) {
    return (
      <>
        <Header title="Clients" />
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
      <Header title="Clients" />
      <div className="p-8 space-y-6">
        {/* --- Top Bar: Search + Filters + Add --- */}
        <div className="flex flex-col md:flex-row md:items-center gap-4">
          <div className="relative flex-1 max-w-md">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2"
              style={{ color: "var(--text-secondary)" }}
            />
            <input
              type="text"
              placeholder="Rechercher un client..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 rounded-xl border text-sm outline-none transition-all focus:ring-2"
              style={{
                backgroundColor: "var(--background-card)",
                borderColor: "var(--border-color)",
                color: "var(--text-primary)",
                // @ts-expect-error CSS custom property
                "--tw-ring-color": "var(--button-primary)",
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

          <div className="flex items-center gap-2">
            {FILTERS.map((f) => {
              const active = filter === f.key;
              return (
                <button
                  key={f.key}
                  onClick={() => setFilter(f.key)}
                  className="px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all"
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

          <button
            onClick={() => setShowModal("add")}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white transition-all hover:scale-105"
            style={{ backgroundColor: "var(--button-primary)" }}
          >
            <Plus size={16} />
            Nouveau client
          </button>
        </div>

        {/* --- Summary Stats Bar --- */}
        <div
          className="flex items-center gap-6 px-5 py-3 rounded-xl border"
          style={{
            backgroundColor: "var(--background-card)",
            borderColor: "var(--border-color)",
          }}
        >
          <div className="flex items-center gap-2">
            <Users size={15} style={{ color: "var(--button-primary)" }} />
            <span className="text-sm" style={{ color: "var(--text-secondary)" }}>
              {filtered.length} client{filtered.length > 1 ? "s" : ""}
            </span>
          </div>
          <div className="w-px h-4" style={{ backgroundColor: "var(--border-color)" }} />
          <div className="flex items-center gap-2">
            <TrendingUp size={15} style={{ color: "var(--status-success)" }} />
            <span className="text-sm font-medium" style={{ color: "var(--text-primary)" }}>
              {formatCurrency(totalCA)} CA
            </span>
          </div>
          <div className="w-px h-4" style={{ backgroundColor: "var(--border-color)" }} />
          <div className="flex items-center gap-2">
            <Briefcase size={15} style={{ color: "var(--status-warning)" }} />
            <span className="text-sm" style={{ color: "var(--text-secondary)" }}>
              {totalDeals} deal{totalDeals > 1 ? "s" : ""} actif{totalDeals > 1 ? "s" : ""}
            </span>
          </div>
        </div>

        {/* --- Bento Grid --- */}
        {filtered.length === 0 ? (
          <div
            className="text-center py-16 rounded-xl border"
            style={{
              backgroundColor: "var(--background-card)",
              borderColor: "var(--border-color)",
            }}
          >
            <Users size={48} className="mx-auto mb-4" style={{ color: "var(--border-color)" }} />
            <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
              {search ? "Aucun client trouvé" : "Aucun client pour ce filtre"}
            </p>
          </div>
        ) : (
          <motion.div
            layout
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5"
          >
            <AnimatePresence mode="popLayout">
              {filtered.map((client, idx) => {
                const zc = ZONE_CONFIG[client.zone] || ZONE_CONFIG.STANDARD;
                const isTop = client.totalHt >= 5000;

                return (
                  <motion.div
                    key={client.id}
                    layout
                    initial={{ opacity: 0, y: 20, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    transition={{
                      duration: 0.3,
                      delay: idx * 0.04,
                      layout: { duration: 0.25 },
                    }}
                    onClick={() => setSelectedClientId(client.id)}
                    className="group relative rounded-2xl p-5 border cursor-pointer transition-all"
                    style={{
                      backgroundColor: "var(--background-card)",
                      borderColor: "var(--border-color)",
                    }}
                    whileHover={{
                      y: -4,
                      boxShadow: `0 12px 40px ${zc.glow}`,
                      borderColor: zc.bg,
                    }}
                  >
                    {/* Top accent line */}
                    <div
                      className="absolute top-0 left-6 right-6 h-0.5 rounded-b-full opacity-0 group-hover:opacity-100 transition-opacity"
                      style={{ backgroundColor: zc.bg }}
                    />

                    {/* Header: Name + Zone badge */}
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1 min-w-0">
                        <h3
                          className="font-bold text-base truncate"
                          style={{ color: "var(--text-primary)" }}
                        >
                          {client.nom}
                        </h3>
                        {client.contactName && (
                          <div
                            className="flex items-center gap-1.5 mt-0.5 text-xs"
                            style={{ color: "var(--text-secondary)" }}
                          >
                            <User size={11} />
                            <span className="truncate">{client.contactName}</span>
                          </div>
                        )}
                        <div
                          className="flex items-center gap-1.5 mt-1 text-xs"
                          style={{ color: "var(--text-secondary)" }}
                        >
                          <MapPin size={12} />
                          <span>{client.zipCode ? `${client.zipCode} ` : ""}{client.ville}</span>
                        </div>
                      </div>
                      <span
                        className="px-2.5 py-1 rounded-lg text-[11px] font-bold flex-shrink-0"
                        style={{ backgroundColor: zc.bg, color: zc.text }}
                      >
                        {zc.label}
                      </span>
                    </div>

                    {/* Contact info */}
                    <div className="space-y-1.5 mb-4">
                      {client.email && (
                        <div
                          className="flex items-center gap-1.5 text-xs truncate"
                          style={{ color: "var(--text-secondary)" }}
                        >
                          <Mail size={11} />
                          <span className="truncate">{client.email}</span>
                        </div>
                      )}
                      {client.telephone && (
                        <div
                          className="flex items-center gap-1.5 text-xs"
                          style={{ color: "var(--text-secondary)" }}
                        >
                          <Phone size={11} />
                          <span>{client.telephone}</span>
                        </div>
                      )}
                    </div>

                    {/* Stats grid */}
                    <div
                      className="grid grid-cols-3 gap-3 pt-4 border-t"
                      style={{ borderColor: "var(--border-color)" }}
                    >
                      <div>
                        <p className="text-[10px] uppercase tracking-wider mb-0.5" style={{ color: "var(--text-secondary)" }}>
                          CA HT
                        </p>
                        <p
                          className="font-bold text-sm"
                          style={{ color: isTop ? "var(--status-success)" : "var(--text-primary)" }}
                        >
                          {formatCurrency(client.totalHt)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase tracking-wider mb-0.5" style={{ color: "var(--text-secondary)" }}>
                          Jours
                        </p>
                        <p className="font-bold text-sm" style={{ color: "var(--text-primary)" }}>
                          {client.totalJours}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase tracking-wider mb-0.5" style={{ color: "var(--text-secondary)" }}>
                          Factures
                        </p>
                        <p className="font-bold text-sm" style={{ color: "var(--text-primary)" }}>
                          {client.invoiceCount}
                        </p>
                      </div>
                    </div>

                    {/* Active deals indicator */}
                    {client.dealsActifs > 0 && (
                      <div
                        className="mt-3 flex items-center gap-1.5 text-[11px] px-2.5 py-1.5 rounded-lg"
                        style={{
                          backgroundColor: "rgba(124, 58, 237, 0.08)",
                          color: "var(--button-primary)",
                        }}
                      >
                        <Briefcase size={11} />
                        <span className="font-medium">
                          {client.dealsActifs} deal{client.dealsActifs > 1 ? "s" : ""} en cours
                        </span>
                      </div>
                    )}

                    {/* Action buttons (appear on hover) */}
                    <div className="absolute top-3 right-3 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-all">
                      <button
                        onClick={(e) => handleEditFromCard(e, client)}
                        className="p-1.5 rounded-lg transition-all"
                        style={{ color: "var(--text-secondary)" }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.backgroundColor = "var(--border-color)";
                          e.currentTarget.style.color = "var(--button-primary)";
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.backgroundColor = "transparent";
                          e.currentTarget.style.color = "var(--text-secondary)";
                        }}
                        title="Modifier"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setDeleteTarget(client);
                        }}
                        className="p-1.5 rounded-lg transition-all"
                        style={{ color: "var(--text-secondary)" }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.backgroundColor = "rgba(239,68,68,0.1)";
                          e.currentTarget.style.color = "var(--status-danger)";
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.backgroundColor = "transparent";
                          e.currentTarget.style.color = "var(--text-secondary)";
                        }}
                        title="Supprimer"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </motion.div>
        )}
      </div>

      {/* --- Client Detail Sheet --- */}
      <AnimatePresence>
        {selectedClientId && (
          <ClientSheet
            clientId={selectedClientId}
            onClose={() => setSelectedClientId(null)}
            onEdit={handleEditFromSheet}
            onUpdated={fetchClients}
          />
        )}
      </AnimatePresence>

      {/* --- Add/Edit Client Modal --- */}
      <AnimatePresence>
        {showModal && (
          <AddClientModal
            onClose={() => setShowModal(null)}
            onCreated={() => {
              setShowModal(null);
              fetchClients();
            }}
            editData={showModal === "add" ? null : showModal}
          />
        )}
      </AnimatePresence>

      {/* --- Delete Confirmation Modal --- */}
      <AnimatePresence>
        {deleteTarget && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center"
            style={{ backgroundColor: "rgba(0,0,0,0.5)" }}
            onClick={() => !deleting && setDeleteTarget(null)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="rounded-2xl p-6 border max-w-sm w-full mx-4"
              style={{
                backgroundColor: "var(--background-card)",
                borderColor: "var(--border-color)",
              }}
            >
              <div className="flex items-center gap-3 mb-4">
                <div
                  className="p-2 rounded-full"
                  style={{ backgroundColor: "rgba(239, 68, 68, 0.1)" }}
                >
                  <AlertTriangle size={20} style={{ color: "var(--status-danger)" }} />
                </div>
                <h3 className="font-bold text-lg" style={{ color: "var(--text-primary)" }}>
                  Supprimer le client
                </h3>
              </div>

              <p className="text-sm mb-1" style={{ color: "var(--text-secondary)" }}>
                Voulez-vous supprimer <strong style={{ color: "var(--text-primary)" }}>{deleteTarget.nom}</strong> ?
              </p>
              {(deleteTarget.invoiceCount > 0 || deleteTarget.dealCount > 0) && (
                <p className="text-xs mb-4 px-3 py-2 rounded-lg" style={{ backgroundColor: "rgba(245, 158, 11, 0.1)", color: "var(--status-warning)" }}>
                  Ce client a {deleteTarget.invoiceCount} facture{deleteTarget.invoiceCount > 1 ? "s" : ""} et {deleteTarget.dealCount} deal{deleteTarget.dealCount > 1 ? "s" : ""}. Il sera désactivé au lieu d&apos;être supprimé.
                </p>
              )}

              <div className="flex gap-3 mt-5">
                <button
                  onClick={() => setDeleteTarget(null)}
                  disabled={deleting}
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
                  onClick={handleDelete}
                  disabled={deleting}
                  className="flex-1 px-4 py-2.5 rounded-xl text-sm font-semibold text-white transition-colors"
                  style={{ backgroundColor: "var(--status-danger)" }}
                >
                  {deleting ? "Suppression..." : "Supprimer"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
