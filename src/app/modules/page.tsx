"use client";

import { useState, useEffect, useCallback } from "react";
import Header from "@/components/layout/Header";
import { useSidebar } from "@/components/layout/SidebarProvider";
import {
  LayoutDashboard,
  Kanban,
  Users,
  FileText,
  Receipt,
  Calculator,
  Package,
  Loader2,
  Search,
  Zap,
  Lock,
  ScanLine,
  ShoppingCart,
  Sparkles,
  CheckCircle2,
  Crown,
} from "lucide-react";

interface ModuleRow {
  id: string;
  key: string;
  label: string;
  description: string | null;
  icon: string | null;
  enabled: boolean;
  position: number;
  category: string;
  isPremium: boolean;
  price: number | null;
}

type FilterKey = "all" | "commercial" | "finances" | "logistique" | "premium";

const ICON_MAP: Record<string, React.ComponentType<{ size?: number; className?: string; style?: React.CSSProperties }>> = {
  LayoutDashboard,
  Kanban,
  Users,
  FileText,
  Receipt,
  Calculator,
  Package,
  ScanLine,
  ShoppingCart,
};

const CATEGORY_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  general: { label: "General", color: "#6366f1", bg: "rgba(99,102,241,0.1)" },
  commercial: { label: "Commercial", color: "#3b82f6", bg: "rgba(59,130,246,0.1)" },
  finances: { label: "Finances", color: "#22c55e", bg: "rgba(34,197,94,0.1)" },
  logistique: { label: "Logistique", color: "#f59e0b", bg: "rgba(245,158,11,0.1)" },
};

const FILTERS: { key: FilterKey; label: string }[] = [
  { key: "all", label: "Tous" },
  { key: "commercial", label: "Commercial" },
  { key: "finances", label: "Finances" },
  { key: "logistique", label: "Logistique" },
  { key: "premium", label: "Premium" },
];

export default function ModulesPage() {
  const [modules, setModules] = useState<ModuleRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState<string | null>(null);
  const [activating, setActivating] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterKey>("all");
  const [search, setSearch] = useState("");
  const { refreshModules } = useSidebar();

  const fetchModules = useCallback(async () => {
    try {
      const res = await fetch("/api/modules");
      if (res.ok) setModules(await res.json());
    } catch (err) {
      console.error("fetchModules error:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchModules();
  }, [fetchModules]);

  const handleToggle = async (mod: ModuleRow) => {
    if (mod.key === "dashboard") return;
    if (mod.isPremium && !mod.enabled) return; // Premium modules use activation flow
    setToggling(mod.key);
    try {
      const res = await fetch("/api/modules", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: mod.key, enabled: !mod.enabled }),
      });
      if (res.ok) {
        setModules((prev) =>
          prev.map((m) => (m.key === mod.key ? { ...m, enabled: !m.enabled } : m))
        );
        refreshModules();
      }
    } catch (err) {
      console.error("toggle error:", err);
    } finally {
      setToggling(null);
    }
  };

  const handleActivate = async (mod: ModuleRow) => {
    setActivating(mod.key);
    try {
      const res = await fetch("/api/modules/activate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: mod.key }),
      });
      if (res.ok) {
        setModules((prev) =>
          prev.map((m) => (m.key === mod.key ? { ...m, enabled: true } : m))
        );
        refreshModules();
      }
    } catch (err) {
      console.error("activate error:", err);
    } finally {
      setActivating(null);
    }
  };

  const filtered = modules.filter((m) => {
    if (filter === "premium" && !m.isPremium) return false;
    if (filter !== "all" && filter !== "premium" && m.category !== filter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        m.label.toLowerCase().includes(q) ||
        (m.description || "").toLowerCase().includes(q)
      );
    }
    return true;
  });

  const activeCount = modules.filter((m) => m.enabled).length;
  const totalCount = modules.length;
  const premiumCount = modules.filter((m) => m.isPremium).length;
  const premiumActiveCount = modules.filter((m) => m.isPremium && m.enabled).length;

  return (
    <>
      <Header title="Modules" />
      <div className="p-6 md:p-8 max-w-6xl">
        {/* Stats bar */}
        <div
          className="flex items-center gap-6 mb-6 p-4 rounded-xl border"
          style={{ backgroundColor: "var(--background-card)", borderColor: "var(--border-color)" }}
        >
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center"
              style={{ background: "linear-gradient(135deg, var(--button-primary), #6366f1)" }}
            >
              <Zap size={20} className="text-white" />
            </div>
            <div>
              <p className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>
                {activeCount} / {totalCount} modules actifs
              </p>
              <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
                Activez les modules dont vous avez besoin
              </p>
            </div>
          </div>

          <div className="h-8 w-px" style={{ backgroundColor: "var(--border-color)" }} />

          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center"
              style={{ background: "linear-gradient(135deg, #f59e0b, #ef4444)" }}
            >
              <Crown size={20} className="text-white" />
            </div>
            <div>
              <p className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>
                {premiumActiveCount} / {premiumCount} modules premium
              </p>
              <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
                Fonctionnalites avancees
              </p>
            </div>
          </div>
        </div>

        {/* Search + Filters */}
        <div className="flex items-center gap-3 mb-6 flex-wrap">
          <div className="relative flex-1 min-w-[200px] max-w-md">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2"
              style={{ color: "var(--text-secondary)" }}
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher un module..."
              className="w-full pl-9 pr-4 py-2.5 rounded-xl border text-sm"
              style={{
                backgroundColor: "var(--background-card)",
                borderColor: "var(--border-color)",
                color: "var(--text-primary)",
              }}
            />
          </div>
          <div
            className="flex items-center gap-1 p-1 rounded-xl"
            style={{ backgroundColor: "var(--background-app)", border: "1px solid var(--border-color)" }}
          >
            {FILTERS.map((f) => (
              <button
                key={f.key}
                onClick={() => setFilter(f.key)}
                className="px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1"
                style={{
                  backgroundColor: filter === f.key ? "var(--background-card)" : "transparent",
                  color: filter === f.key ? "var(--text-primary)" : "var(--text-secondary)",
                  boxShadow: filter === f.key ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
                }}
              >
                {f.key === "premium" && <Sparkles size={12} style={{ color: "#f59e0b" }} />}
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Modules Grid */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 size={32} className="animate-spin" style={{ color: "var(--button-primary)" }} />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((mod) => {
              const Icon = ICON_MAP[mod.icon || ""] || Package;
              const cat = CATEGORY_CONFIG[mod.category] || CATEGORY_CONFIG.general;
              const isDashboard = mod.key === "dashboard";
              const isToggling = toggling === mod.key;
              const isActivating = activating === mod.key;

              return (
                <div
                  key={mod.id}
                  className="relative rounded-xl border p-5 transition-all duration-200"
                  style={{
                    backgroundColor: "var(--background-card)",
                    borderColor: mod.isPremium
                      ? mod.enabled ? "#8b5cf640" : "#f59e0b40"
                      : mod.enabled ? cat.color + "40" : "var(--border-color)",
                    boxShadow: mod.enabled ? `0 0 20px ${mod.isPremium ? "#8b5cf6" : cat.color}10` : "none",
                  }}
                >
                  {/* Premium badge */}
                  {mod.isPremium && (
                    <div
                      className="absolute top-3 right-3 flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider"
                      style={{
                        background: mod.enabled
                          ? "linear-gradient(135deg, #8b5cf6, #6366f1)"
                          : "linear-gradient(135deg, #f59e0b, #ef4444)",
                        color: "white",
                      }}
                    >
                      <Sparkles size={10} />
                      Premium
                    </div>
                  )}

                  {/* Header */}
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-10 h-10 rounded-xl flex items-center justify-center"
                        style={{
                          backgroundColor: mod.isPremium && !mod.enabled
                            ? "rgba(245,158,11,0.1)"
                            : mod.enabled ? cat.bg : "var(--background-app)",
                        }}
                      >
                        <Icon
                          size={20}
                          style={{
                            color: mod.isPremium && !mod.enabled
                              ? "#f59e0b"
                              : mod.enabled ? cat.color : "var(--text-secondary)",
                          }}
                        />
                      </div>
                      <div>
                        <h3
                          className="text-sm font-semibold"
                          style={{ color: "var(--text-primary)" }}
                        >
                          {mod.label}
                        </h3>
                        <span
                          className="text-[10px] font-medium px-1.5 py-0.5 rounded"
                          style={{ backgroundColor: cat.bg, color: cat.color }}
                        >
                          {cat.label}
                        </span>
                      </div>
                    </div>

                    {/* Toggle (non-premium, non-dashboard only) */}
                    {!mod.isPremium && !isDashboard && (
                      <button
                        onClick={() => handleToggle(mod)}
                        disabled={isToggling}
                        className="relative w-11 h-6 rounded-full transition-all duration-200 flex-shrink-0"
                        style={{
                          backgroundColor: mod.enabled ? cat.color : "var(--border-color)",
                        }}
                      >
                        <div
                          className="absolute top-1 w-4 h-4 rounded-full bg-white shadow-sm transition-all duration-200"
                          style={{
                            left: mod.enabled ? "calc(100% - 20px)" : "4px",
                          }}
                        />
                      </button>
                    )}

                    {isDashboard && (
                      <div
                        className="flex items-center gap-1 px-2 py-1 rounded-lg"
                        style={{ backgroundColor: "var(--background-app)" }}
                        title="Module obligatoire"
                      >
                        <Lock size={12} style={{ color: "var(--text-secondary)" }} />
                        <span className="text-[10px] font-medium" style={{ color: "var(--text-secondary)" }}>
                          Requis
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Description */}
                  <p
                    className="text-xs leading-relaxed mb-3"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    {mod.description}
                  </p>

                  {/* Premium: Price + Activate button */}
                  {mod.isPremium && (
                    <div className="mb-3">
                      {mod.price && !mod.enabled && (
                        <div className="flex items-baseline gap-1 mb-3">
                          <span className="text-xl font-bold" style={{ color: "var(--text-primary)" }}>
                            {mod.price.toFixed(2)} &euro;
                          </span>
                          <span className="text-xs" style={{ color: "var(--text-secondary)" }}>
                            / mois
                          </span>
                        </div>
                      )}

                      {!mod.enabled ? (
                        <button
                          onClick={() => handleActivate(mod)}
                          disabled={isActivating}
                          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white transition-all hover:scale-105 disabled:opacity-50 disabled:hover:scale-100"
                          style={{
                            background: "linear-gradient(135deg, var(--button-primary), #8b5cf6)",
                            boxShadow: "0 4px 15px rgba(99,102,241,0.3)",
                          }}
                        >
                          {isActivating ? (
                            <Loader2 size={14} className="animate-spin" />
                          ) : (
                            <Sparkles size={14} />
                          )}
                          {isActivating ? "Activation..." : "Activer le module"}
                        </button>
                      ) : (
                        <button
                          onClick={() => handleToggle(mod)}
                          disabled={isToggling}
                          className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-medium border transition-all"
                          style={{
                            borderColor: "var(--border-color)",
                            color: "var(--text-secondary)",
                          }}
                        >
                          Desactiver
                        </button>
                      )}
                    </div>
                  )}

                  {/* Status indicator */}
                  <div className="flex items-center gap-1.5">
                    <div
                      className="w-1.5 h-1.5 rounded-full"
                      style={{
                        backgroundColor: mod.enabled ? "var(--status-success)" : "var(--text-secondary)",
                        opacity: mod.enabled ? 1 : 0.4,
                      }}
                    />
                    <span
                      className="text-[11px] font-medium"
                      style={{
                        color: mod.enabled ? "var(--status-success)" : "var(--text-secondary)",
                      }}
                    >
                      {mod.enabled
                        ? mod.isPremium ? "Actif (Premium)" : "Actif"
                        : mod.isPremium ? "Non souscrit" : "Inactif"}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
