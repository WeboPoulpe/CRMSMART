"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import {
  DragDropContext,
  Droppable,
  Draggable,
  type DropResult,
} from "@hello-pangea/dnd";
import Header from "@/components/layout/Header";
import PeriodFilter from "@/components/ui/PeriodFilter";
import ConvertModal from "@/components/ui/ConvertModal";
import { formatCurrency } from "@/lib/utils";
import {
  GripVertical,
  AlertCircle,
  FileText,
  Calendar,
  Building2,
  Plus,
  MoreHorizontal,
  Pencil,
  Archive,
  Trash2,
  X,
  Loader2,
  Clock,
  TrendingUp,
  Eye,
  EyeOff,
  ArchiveRestore,
} from "lucide-react";

// --- Types ---
interface Deal {
  id: string;
  projet: string;
  clientId: string;
  montantHt: number;
  stage: string;
  dateRelance: string | null;
  dateCloture: string | null;
  probabilite: number;
  position: number;
  notes: string | null;
  convertedInvoiceId: string | null;
  archive: boolean;
  dateEntree: string;
  dateSortie: string | null;
  client: { nom: string; zone: string };
}

interface ClientOption {
  id: string;
  nom: string;
}

type StageKey = "PROSPECT" | "DEVIS_ENVOYE" | "SIGNE" | "PERDU";

const STAGES: { key: StageKey; label: string; accent: string }[] = [
  { key: "PROSPECT", label: "Prospect", accent: "#6366f1" },
  { key: "DEVIS_ENVOYE", label: "Devis envoyé", accent: "#f59e0b" },
  { key: "SIGNE", label: "Signé", accent: "#22c55e" },
  { key: "PERDU", label: "Perdu", accent: "#ef4444" },
];

const ZONE_BADGES: Record<string, { label: string; bg: string; text: string }> = {
  FRR: { label: "FRR", bg: "#3b82f6", text: "#ffffff" },
  FRR_PLUS: { label: "FRR+", bg: "#22c55e", text: "#ffffff" },
};

function isOverdue(dateStr: string | null): boolean {
  if (!dateStr) return false;
  return new Date(dateStr) < new Date();
}

function formatShortDate(dateStr: string): string {
  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "short",
  }).format(new Date(dateStr));
}

function formatFullDate(dateStr: string): string {
  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(dateStr));
}

// --- Card Context Menu ---
function CardMenu({
  deal,
  onEdit,
  onArchive,
  onDelete,
}: {
  deal: Deal;
  onEdit: () => void;
  onArchive: () => void;
  onDelete: () => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <button
        onClick={(e) => {
          e.stopPropagation();
          setOpen(!open);
        }}
        className="p-1 rounded transition-colors opacity-0 group-hover:opacity-100"
        style={{ color: "var(--text-secondary)" }}
        onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "var(--border-color)")}
        onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
      >
        <MoreHorizontal size={14} />
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div
            className="absolute right-0 top-full mt-1 z-50 rounded-lg border shadow-xl py-1 min-w-[160px]"
            style={{
              backgroundColor: "var(--background-card)",
              borderColor: "var(--border-color)",
            }}
          >
            <button
              onClick={() => {
                setOpen(false);
                onEdit();
              }}
              className="w-full flex items-center gap-2 px-3 py-2 text-sm transition-colors text-left"
              style={{ color: "var(--text-primary)" }}
              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "var(--sidebar-hover)")}
              onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
            >
              <Pencil size={14} />
              Éditer
            </button>
            {(deal.stage === "SIGNE" || deal.stage === "PERDU") && !deal.archive && (
              <button
                onClick={() => {
                  setOpen(false);
                  onArchive();
                }}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm transition-colors text-left"
                style={{ color: "var(--status-warning)" }}
                onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "var(--sidebar-hover)")}
                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
              >
                <Archive size={14} />
                Archiver
              </button>
            )}
            {deal.archive && (
              <button
                onClick={() => {
                  setOpen(false);
                  onArchive();
                }}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm transition-colors text-left"
                style={{ color: "var(--status-success)" }}
                onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "var(--sidebar-hover)")}
                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
              >
                <ArchiveRestore size={14} />
                Restaurer
              </button>
            )}
            <div className="my-1 border-t" style={{ borderColor: "var(--border-color)" }} />
            <button
              onClick={() => {
                setOpen(false);
                onDelete();
              }}
              className="w-full flex items-center gap-2 px-3 py-2 text-sm transition-colors text-left"
              style={{ color: "var(--status-danger)" }}
              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "var(--sidebar-hover)")}
              onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
            >
              <Trash2 size={14} />
              Supprimer
            </button>
          </div>
        </>
      )}
    </div>
  );
}

// --- Add/Edit Deal Modal ---
function DealFormModal({
  deal,
  clients,
  onClose,
  onSaved,
}: {
  deal: Deal | null;
  clients: ClientOption[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const isEdit = !!deal;
  const [form, setForm] = useState({
    projet: deal?.projet || "",
    clientId: deal?.clientId || "",
    montantHt: deal?.montantHt || 0,
    dateCloture: deal?.dateCloture
      ? new Date(deal.dateCloture).toISOString().split("T")[0]
      : "",
    probabilite: deal?.probabilite ?? 50,
    dateRelance: deal?.dateRelance
      ? new Date(deal.dateRelance).toISOString().split("T")[0]
      : "",
    notes: deal?.notes || "",
  });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    const payload = {
      ...(isEdit && { id: deal.id }),
      projet: form.projet,
      clientId: form.clientId,
      montantHt: form.montantHt,
      dateCloture: form.dateCloture || null,
      probabilite: form.probabilite,
      dateRelance: form.dateRelance || null,
      notes: form.notes || null,
    };

    const res = await fetch("/api/deals", {
      method: isEdit ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (res.ok) {
      onSaved();
    }
    setSubmitting(false);
  };

  const inputStyle = {
    backgroundColor: "var(--background-app)",
    borderColor: "var(--border-color)",
    color: "var(--text-primary)",
  };

  const montantPondere = form.montantHt * (form.probabilite / 100);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div
        className="relative w-full max-w-lg rounded-xl border shadow-2xl p-6"
        style={{
          backgroundColor: "var(--background-card)",
          borderColor: "var(--border-color)",
        }}
      >
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold" style={{ color: "var(--text-primary)" }}>
            {isEdit ? "Modifier le deal" : "Nouveau Deal"}
          </h3>
          <button onClick={onClose} className="p-1.5 rounded-lg" style={{ color: "var(--text-secondary)" }}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-medium block mb-1" style={{ color: "var(--text-secondary)" }}>
              Nom du projet
            </label>
            <input
              type="text"
              value={form.projet}
              onChange={(e) => setForm({ ...form, projet: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border text-sm"
              style={inputStyle}
              placeholder="Ex: Migration Cloud"
              required
            />
          </div>

          <div>
            <label className="text-xs font-medium block mb-1" style={{ color: "var(--text-secondary)" }}>
              Client
            </label>
            <select
              value={form.clientId}
              onChange={(e) => setForm({ ...form, clientId: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border text-sm"
              style={inputStyle}
              required
            >
              <option value="">Sélectionner un client</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nom}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium block mb-1" style={{ color: "var(--text-secondary)" }}>
                Montant estimé (HT)
              </label>
              <input
                type="number"
                step="0.01"
                value={form.montantHt}
                onChange={(e) => setForm({ ...form, montantHt: parseFloat(e.target.value) || 0 })}
                className="w-full px-3 py-2 rounded-lg border text-sm"
                style={inputStyle}
                required
              />
            </div>
            <div>
              <label className="text-xs font-medium block mb-1" style={{ color: "var(--text-secondary)" }}>
                Probabilité (%)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                value={form.probabilite}
                onChange={(e) => setForm({ ...form, probabilite: parseInt(e.target.value) || 0 })}
                className="w-full px-3 py-2 rounded-lg border text-sm"
                style={inputStyle}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium block mb-1" style={{ color: "var(--text-secondary)" }}>
                Date clôture prévue
              </label>
              <input
                type="date"
                value={form.dateCloture}
                onChange={(e) => setForm({ ...form, dateCloture: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border text-sm"
                style={inputStyle}
              />
            </div>
            <div>
              <label className="text-xs font-medium block mb-1" style={{ color: "var(--text-secondary)" }}>
                Date relance
              </label>
              <input
                type="date"
                value={form.dateRelance}
                onChange={(e) => setForm({ ...form, dateRelance: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border text-sm"
                style={inputStyle}
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-medium block mb-1" style={{ color: "var(--text-secondary)" }}>
              Notes
            </label>
            <textarea
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border text-sm resize-none"
              style={inputStyle}
              rows={2}
              placeholder="Détails, contexte..."
            />
          </div>

          <div className="rounded-lg p-3 flex items-center justify-between" style={{ backgroundColor: "var(--border-color)" }}>
            <span className="text-xs" style={{ color: "var(--text-secondary)" }}>
              Montant pondéré ({form.probabilite}%)
            </span>
            <span className="font-bold text-sm" style={{ color: "var(--text-primary)" }}>
              {formatCurrency(montantPondere)}
            </span>
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2.5 rounded-lg border text-sm font-medium"
              style={{
                borderColor: "var(--border-color)",
                color: "var(--text-secondary)",
              }}
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 px-4 py-2.5 rounded-lg text-sm font-medium text-white disabled:opacity-50"
              style={{ backgroundColor: "var(--button-primary)" }}
            >
              {submitting ? "Enregistrement..." : isEdit ? "Enregistrer" : "Créer le deal"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// --- Delete Confirmation Modal ---
function DeleteModal({
  deal,
  onClose,
  onConfirm,
}: {
  deal: Deal;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    setDeleting(true);
    const res = await fetch(`/api/deals?id=${deal.id}`, { method: "DELETE" });
    if (res.ok) {
      onConfirm();
    }
    setDeleting(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div
        className="relative w-full max-w-sm rounded-xl border shadow-2xl p-6"
        style={{
          backgroundColor: "var(--background-card)",
          borderColor: "var(--border-color)",
        }}
      >
        <div className="flex items-center gap-3 mb-4">
          <div
            className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0"
            style={{ backgroundColor: "rgba(239,68,68,0.1)" }}
          >
            <Trash2 size={20} style={{ color: "var(--status-danger)" }} />
          </div>
          <div>
            <h3 className="font-semibold" style={{ color: "var(--text-primary)" }}>
              Supprimer ce deal ?
            </h3>
            <p className="text-xs mt-0.5" style={{ color: "var(--text-secondary)" }}>
              Cette action est irréversible
            </p>
          </div>
        </div>

        <div
          className="rounded-lg p-3 mb-5 text-sm"
          style={{
            backgroundColor: "var(--background-app)",
            color: "var(--text-primary)",
          }}
        >
          <strong>{deal.projet}</strong> — {deal.client.nom}
          <br />
          <span className="text-xs" style={{ color: "var(--text-secondary)" }}>
            {formatCurrency(deal.montantHt)}
          </span>
        </div>

        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2.5 rounded-lg border text-sm font-medium"
            style={{
              borderColor: "var(--border-color)",
              color: "var(--text-secondary)",
            }}
          >
            Annuler
          </button>
          <button
            onClick={handleDelete}
            disabled={deleting}
            className="flex-1 px-4 py-2.5 rounded-lg text-sm font-medium text-white disabled:opacity-50"
            style={{ backgroundColor: "var(--status-danger)" }}
          >
            {deleting ? "Suppression..." : "Supprimer"}
          </button>
        </div>
      </div>
    </div>
  );
}

// --- Main Component ---
export default function PipelinePage() {
  const [deals, setDeals] = useState<Deal[]>([]);
  const [clients, setClients] = useState<ClientOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [showArchive, setShowArchive] = useState(false);
  const [filterMois, setFilterMois] = useState<string | null>(null);

  // Modals
  const [convertDeal, setConvertDeal] = useState<Deal | null>(null);
  const [formDeal, setFormDeal] = useState<Deal | null | "new">(null);
  const [deleteDeal, setDeleteDeal] = useState<Deal | null>(null);

  const fetchDeals = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (showArchive) params.set("archive", "true");
      if (filterMois) params.set("mois", filterMois);
      const res = await fetch(`/api/deals?${params}`);
      if (!res.ok) {
        console.error("GET /api/deals failed:", res.status);
        setLoading(false);
        return;
      }
      const data = await res.json();
      if (Array.isArray(data)) {
        setDeals(data);
      }
    } catch (err) {
      console.error("fetchDeals error:", err);
    } finally {
      setLoading(false);
    }
  }, [showArchive, filterMois]);

  const fetchClients = useCallback(async () => {
    try {
      const res = await fetch("/api/clients");
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) {
          setClients(data.map((c: { id: string; nom: string }) => ({ id: c.id, nom: c.nom })));
        }
      }
    } catch (err) {
      console.error("fetchClients error:", err);
    }
  }, []);

  useEffect(() => {
    fetchDeals();
  }, [fetchDeals]);

  useEffect(() => {
    fetchClients();
  }, [fetchClients]);

  const dealsByStage = useCallback(
    (stage: StageKey) =>
      deals
        .filter((d) => d.stage === stage)
        .sort((a, b) => a.position - b.position),
    [deals]
  );

  const stageTotal = useCallback(
    (stage: StageKey) => dealsByStage(stage).reduce((s, d) => s + d.montantHt, 0),
    [dealsByStage]
  );

  const pipelineWeighted = useMemo(
    () => deals.reduce((s, d) => s + d.montantHt * (d.probabilite / 100), 0),
    [deals]
  );

  const handleDragEnd = async (result: DropResult) => {
    const { draggableId, destination } = result;
    if (!destination) return;

    const newStage = destination.droppableId as StageKey;
    const newPosition = destination.index;

    setDeals((prev) =>
      prev.map((d) =>
        d.id === draggableId
          ? { ...d, stage: newStage, position: newPosition }
          : d
      )
    );

    await fetch("/api/deals", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: draggableId,
        stage: newStage,
        position: newPosition,
      }),
    });
  };

  const handleArchive = async (deal: Deal) => {
    const newArchive = !deal.archive;
    setDeals((prev) => prev.filter((d) => d.id !== deal.id));
    await fetch("/api/deals", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: deal.id, archive: newArchive }),
    });
  };

  const handleConverted = () => {
    setConvertDeal(null);
    fetchDeals();
  };

  const handleFormSaved = () => {
    setFormDeal(null);
    fetchDeals();
  };

  const handleDeleted = () => {
    setDeleteDeal(null);
    fetchDeals();
  };

  return (
    <>
      <Header title="Pipeline Commercial" />
      <div className="p-6 space-y-4">
        {/* --- Top Bar --- */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-3 flex-wrap">
            <button
              onClick={() => {
                setShowArchive(!showArchive);
                setLoading(true);
              }}
              className="flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-sm font-medium transition-all border"
              style={{
                backgroundColor: showArchive ? "var(--button-primary)" : "var(--background-card)",
                color: showArchive ? "#fff" : "var(--text-secondary)",
                borderColor: showArchive ? "var(--button-primary)" : "var(--border-color)",
              }}
            >
              {showArchive ? <Eye size={14} /> : <EyeOff size={14} />}
              {showArchive ? "Vue Archives" : "Actifs"}
            </button>

            <PeriodFilter mois={filterMois} onChange={(m) => { setFilterMois(m); setLoading(true); }} />

            {!loading && (
              <div className="flex items-center gap-4 ml-2">
                <div className="flex items-center gap-1.5 text-xs" style={{ color: "var(--text-secondary)" }}>
                  <TrendingUp size={14} style={{ color: "var(--button-primary)" }} />
                  Pipeline pondéré :
                  <strong className="tabular-nums" style={{ color: "var(--text-primary)" }}>
                    {formatCurrency(pipelineWeighted)}
                  </strong>
                </div>
                <span className="text-xs" style={{ color: "var(--text-secondary)" }}>
                  {deals.length} deal{deals.length > 1 ? "s" : ""}
                </span>
              </div>
            )}
          </div>

          {!showArchive && (
            <button
              onClick={() => setFormDeal("new")}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white transition-all hover:scale-105 flex-shrink-0"
              style={{ backgroundColor: "var(--button-primary)" }}
            >
              <Plus size={16} />
              Nouveau Deal
            </button>
          )}
        </div>

        {/* Loading */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 size={32} className="animate-spin" style={{ color: "var(--button-primary)" }} />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <DragDropContext onDragEnd={handleDragEnd}>
              <div className="flex gap-4 min-w-max">
                {STAGES.map((stage) => {
                  const stageDeals = dealsByStage(stage.key);
                  return (
                    <Droppable key={stage.key} droppableId={stage.key}>
                      {(provided, snapshot) => (
                        <div
                          ref={provided.innerRef}
                          {...provided.droppableProps}
                          className="w-80 flex-shrink-0 rounded-xl flex flex-col"
                          style={{
                            backgroundColor: snapshot.isDraggingOver
                              ? "var(--sidebar-hover)"
                              : "var(--background-card)",
                            border: "1px solid var(--border-color)",
                            minHeight: 400,
                            transition: "background-color 0.15s",
                          }}
                        >
                          {/* Column header */}
                          <div
                            className="px-4 py-3 border-b flex items-center justify-between"
                            style={{ borderColor: "var(--border-color)" }}
                          >
                            <div className="flex items-center gap-2">
                              <div
                                className="w-2.5 h-2.5 rounded-full"
                                style={{ backgroundColor: stage.accent }}
                              />
                              <span className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>
                                {stage.label}
                              </span>
                              <span
                                className="text-xs px-1.5 py-0.5 rounded-full"
                                style={{
                                  backgroundColor: "var(--border-color)",
                                  color: "var(--text-secondary)",
                                }}
                              >
                                {stageDeals.length}
                              </span>
                            </div>
                            <span className="text-xs font-medium tabular-nums" style={{ color: "var(--text-secondary)" }}>
                              {formatCurrency(stageTotal(stage.key))}
                            </span>
                          </div>

                          {/* Cards */}
                          <div className="p-2 flex-1 space-y-2">
                            {stageDeals.map((deal, index) => {
                              const overdueRelance = isOverdue(deal.dateRelance);
                              const overdueCloture = isOverdue(deal.dateCloture);
                              const hasOverdue = overdueRelance || overdueCloture;
                              const zoneBadge = ZONE_BADGES[deal.client.zone];

                              return (
                                <Draggable key={deal.id} draggableId={deal.id} index={index}>
                                  {(provided, snapshot) => (
                                    <div
                                      ref={provided.innerRef}
                                      {...provided.draggableProps}
                                      className="rounded-lg p-3 border-2 transition-shadow group"
                                      style={{
                                        ...provided.draggableProps.style,
                                        backgroundColor: "var(--background-app)",
                                        borderColor: hasOverdue
                                          ? "var(--status-danger)"
                                          : snapshot.isDragging
                                          ? stage.accent
                                          : "transparent",
                                        boxShadow: snapshot.isDragging
                                          ? "0 8px 25px rgba(0,0,0,0.15)"
                                          : "0 1px 3px rgba(0,0,0,0.05)",
                                      }}
                                    >
                                      {/* Top row */}
                                      <div className="flex items-start gap-2">
                                        <div
                                          {...provided.dragHandleProps}
                                          className="mt-0.5 cursor-grab active:cursor-grabbing"
                                          style={{ color: "var(--text-secondary)" }}
                                        >
                                          <GripVertical size={14} />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                          <div className="flex items-center gap-2">
                                            <h4 className="text-sm font-semibold truncate" style={{ color: "var(--text-primary)" }}>
                                              {deal.projet}
                                            </h4>
                                            {zoneBadge && (
                                              <span
                                                className="px-1.5 py-0.5 rounded text-[10px] font-bold flex-shrink-0"
                                                style={{ backgroundColor: zoneBadge.bg, color: zoneBadge.text }}
                                              >
                                                {zoneBadge.label}
                                              </span>
                                            )}
                                          </div>
                                        </div>
                                        <CardMenu
                                          deal={deal}
                                          onEdit={() => setFormDeal(deal)}
                                          onArchive={() => handleArchive(deal)}
                                          onDelete={() => setDeleteDeal(deal)}
                                        />
                                      </div>

                                      {/* Client */}
                                      <div
                                        className="flex items-center gap-1 mt-1.5 text-xs ml-5"
                                        style={{ color: "var(--text-secondary)" }}
                                      >
                                        <Building2 size={11} />
                                        <span className="truncate">{deal.client.nom}</span>
                                      </div>

                                      {/* Probabilité bar */}
                                      <div className="ml-5 mt-2">
                                        <div className="flex items-center justify-between text-[10px] mb-0.5">
                                          <span style={{ color: "var(--text-secondary)" }}>
                                            {deal.probabilite}%
                                          </span>
                                          <span className="tabular-nums" style={{ color: "var(--text-secondary)" }}>
                                            {formatCurrency(deal.montantHt * (deal.probabilite / 100))}
                                          </span>
                                        </div>
                                        <div className="w-full h-1 rounded-full" style={{ backgroundColor: "var(--border-color)" }}>
                                          <div
                                            className="h-1 rounded-full transition-all"
                                            style={{
                                              width: `${deal.probabilite}%`,
                                              backgroundColor: stage.accent,
                                            }}
                                          />
                                        </div>
                                      </div>

                                      {/* Bottom row */}
                                      <div className="flex items-center justify-between mt-2 ml-5">
                                        <span className="text-sm font-bold tabular-nums" style={{ color: "var(--text-primary)" }}>
                                          {formatCurrency(deal.montantHt)}
                                        </span>

                                        <div className="flex items-center gap-2">
                                          {deal.dateCloture && overdueCloture && (
                                            <div
                                              className="flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded-full font-medium"
                                              style={{
                                                backgroundColor: "rgba(239,68,68,0.1)",
                                                color: "var(--status-danger)",
                                              }}
                                              title={`Clôture prévue le ${formatFullDate(deal.dateCloture)}`}
                                            >
                                              <Clock size={10} />
                                              Retard
                                            </div>
                                          )}

                                          {deal.dateRelance && (
                                            <div
                                              className="flex items-center gap-1 text-[11px]"
                                              style={{
                                                color: overdueRelance
                                                  ? "var(--status-danger)"
                                                  : "var(--text-secondary)",
                                              }}
                                            >
                                              {overdueRelance && <AlertCircle size={11} />}
                                              <Calendar size={11} />
                                              {formatShortDate(deal.dateRelance)}
                                            </div>
                                          )}
                                        </div>
                                      </div>

                                      {/* Date clôture (non-overdue) */}
                                      {deal.dateCloture && !overdueCloture && (
                                        <div className="flex items-center gap-1 mt-1 ml-5 text-[10px]" style={{ color: "var(--text-secondary)" }}>
                                          <Clock size={10} />
                                          Clôture : {formatShortDate(deal.dateCloture)}
                                        </div>
                                      )}

                                      {/* Convert button for SIGNE */}
                                      {deal.stage === "SIGNE" && !deal.convertedInvoiceId && !showArchive && (
                                        <button
                                          onClick={() => setConvertDeal(deal)}
                                          className="mt-2.5 ml-5 w-[calc(100%-1.25rem)] flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-white transition-colors"
                                          style={{ backgroundColor: "var(--button-primary)" }}
                                          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "var(--button-primary-hover)")}
                                          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "var(--button-primary)")}
                                        >
                                          <FileText size={12} />
                                          Convertir en Facture
                                        </button>
                                      )}

                                      {deal.convertedInvoiceId && (
                                        <div
                                          className="mt-2 ml-5 text-[11px] text-center py-1 rounded"
                                          style={{
                                            backgroundColor: "var(--border-color)",
                                            color: "var(--status-success)",
                                          }}
                                        >
                                          Facture créée
                                        </div>
                                      )}

                                      {/* Archive info */}
                                      {showArchive && deal.dateSortie && (
                                        <div className="mt-2 ml-5 flex items-center gap-1 text-[10px]" style={{ color: "var(--text-secondary)" }}>
                                          <Archive size={10} />
                                          Archivé le {formatFullDate(deal.dateSortie)}
                                          {deal.dateEntree && (
                                            <span className="ml-1">
                                              ({Math.ceil(
                                                (new Date(deal.dateSortie).getTime() - new Date(deal.dateEntree).getTime()) /
                                                  (1000 * 60 * 60 * 24)
                                              )} jours)
                                            </span>
                                          )}
                                        </div>
                                      )}
                                    </div>
                                  )}
                                </Draggable>
                              );
                            })}
                            {provided.placeholder}

                            {stageDeals.length === 0 && (
                              <div className="py-8 text-center">
                                <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
                                  {showArchive ? "Aucun deal archivé" : "Aucun deal"}
                                </p>
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </Droppable>
                  );
                })}
              </div>
            </DragDropContext>
          </div>
        )}
      </div>

      {/* --- Modals --- */}
      {formDeal && (
        <DealFormModal
          deal={formDeal === "new" ? null : formDeal}
          clients={clients}
          onClose={() => setFormDeal(null)}
          onSaved={handleFormSaved}
        />
      )}

      {deleteDeal && (
        <DeleteModal
          deal={deleteDeal}
          onClose={() => setDeleteDeal(null)}
          onConfirm={handleDeleted}
        />
      )}

      {convertDeal && (
        <ConvertModal
          deal={convertDeal}
          onClose={() => setConvertDeal(null)}
          onConverted={handleConverted}
        />
      )}
    </>
  );
}
