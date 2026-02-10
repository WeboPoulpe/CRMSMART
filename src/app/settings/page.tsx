"use client";

import { useState, useEffect, useCallback } from "react";
import Header from "@/components/layout/Header";
import { useTheme } from "@/theme/ThemeProvider";
import {
  Palette,
  Briefcase,
  Shield,
  Sun,
  Moon,
  RotateCcw,
  Save,
  Loader2,
  CheckCircle2,
  Eye,
  EyeOff,
  Plus,
  X,
  Car,
  Calculator,
  Repeat,
  Pencil,
  Trash2,
  Info,
  ToggleLeft,
  ToggleRight,
  CreditCard,
  Crown,
  Sparkles,
  ScanLine,
  ShoppingCart,
} from "lucide-react";

// --- Types ---
type TabKey = "apparence" | "metier" | "securite" | "abonnements" | "facturation";

interface RecurringExpenseRow {
  id: string;
  label: string;
  montantHt: number;
  tva: number;
  type: string;
  categorie: string;
  source: string;
  dayOfMonth: number;
  startDate: string;
  active: boolean;
}

interface SettingsData {
  tjm_default: string;
  bareme_ik: string;
  tva_default: string;
  custom_categories: string;
  theme_overrides: string;
  company_name: string;
}

// --- Color Presets ---
const COLOR_PRESETS = [
  { label: "Bleu (Défaut)", primary: "#3b82f6", hover: "#2563eb" },
  { label: "Indigo", primary: "#6366f1", hover: "#4f46e5" },
  { label: "Violet", primary: "#8b5cf6", hover: "#7c3aed" },
  { label: "Rose", primary: "#ec4899", hover: "#db2777" },
  { label: "Émeraude", primary: "#10b981", hover: "#059669" },
  { label: "Ambre", primary: "#f59e0b", hover: "#d97706" },
  { label: "Rouge", primary: "#ef4444", hover: "#dc2626" },
  { label: "Cyan", primary: "#06b6d4", hover: "#0891b2" },
];

// --- Color Picker Component ---
function ColorField({
  label,
  value,
  onChange,
  description,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  description?: string;
}) {
  return (
    <div className="flex items-center justify-between py-3">
      <div>
        <p className="text-sm font-medium" style={{ color: "var(--text-primary)" }}>
          {label}
        </p>
        {description && (
          <p className="text-xs mt-0.5" style={{ color: "var(--text-secondary)" }}>
            {description}
          </p>
        )}
      </div>
      <div className="flex items-center gap-2">
        <input
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-8 h-8 rounded-lg border cursor-pointer"
          style={{ borderColor: "var(--border-color)" }}
        />
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-24 px-2 py-1.5 rounded-lg border text-xs font-mono"
          style={{
            backgroundColor: "var(--background-app)",
            borderColor: "var(--border-color)",
            color: "var(--text-primary)",
          }}
        />
      </div>
    </div>
  );
}

// --- Main Page ---
export default function SettingsPage() {
  const { mode, setMode, overrides, setOverrides, resetOverrides } = useTheme();
  const [activeTab, setActiveTab] = useState<TabKey>("apparence");
  const [settings, setSettings] = useState<SettingsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  // Local form state for colors
  const [localColors, setLocalColors] = useState({
    button_primary: overrides.button_primary || "#3b82f6",
    button_primary_hover: overrides.button_primary_hover || "#2563eb",
    background_app: overrides.background_app || "",
    background_card: overrides.background_card || "",
    status_success: overrides.status_success || "#22c55e",
    status_warning: overrides.status_warning || "#f59e0b",
    status_danger: overrides.status_danger || "#ef4444",
  });

  // Business form state
  const [tjm, setTjm] = useState("900");
  const [baremeIk, setBaremeIk] = useState("0.447");
  const [tvaDefault, setTvaDefault] = useState("20");
  const [customCategories, setCustomCategories] = useState<string[]>([]);
  const [newCategory, setNewCategory] = useState("");

  // Security form state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);

  // Fetch settings
  const fetchSettings = useCallback(async () => {
    try {
      const res = await fetch("/api/settings");
      if (res.ok) {
        const data = await res.json();
        setSettings(data);
        setTjm(data.tjm_default);
        setBaremeIk(data.bareme_ik);
        setTvaDefault(data.tva_default);
        try {
          setCustomCategories(JSON.parse(data.custom_categories));
        } catch {
          setCustomCategories([]);
        }
        // Load theme overrides from DB
        try {
          const dbOverrides = JSON.parse(data.theme_overrides);
          if (Object.keys(dbOverrides).length > 0) {
            setLocalColors((prev) => ({ ...prev, ...dbOverrides }));
          }
        } catch {
          // ignore
        }
      }
    } catch (err) {
      console.error("Fetch settings error:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  // Apply color changes live
  const applyColors = () => {
    const clean: Record<string, string> = {};
    for (const [key, value] of Object.entries(localColors)) {
      if (value) clean[key] = value;
    }
    setOverrides(clean);
  };

  // Save all settings
  const handleSave = async () => {
    setSaving(true);
    setSaved(false);

    // Apply theme overrides
    applyColors();

    // Save to DB
    const clean: Record<string, string> = {};
    for (const [key, value] of Object.entries(localColors)) {
      if (value) clean[key] = value;
    }

    await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tjm_default: tjm,
        bareme_ik: baremeIk,
        tva_default: tvaDefault,
        custom_categories: JSON.stringify(customCategories),
        theme_overrides: JSON.stringify(clean),
      }),
    });

    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleReset = () => {
    resetOverrides();
    setLocalColors({
      button_primary: "#3b82f6",
      button_primary_hover: "#2563eb",
      background_app: "",
      background_card: "",
      status_success: "#22c55e",
      status_warning: "#f59e0b",
      status_danger: "#ef4444",
    });
  };

  const addCategory = () => {
    if (newCategory.trim() && !customCategories.includes(newCategory.trim().toUpperCase())) {
      setCustomCategories([...customCategories, newCategory.trim().toUpperCase()]);
      setNewCategory("");
    }
  };

  const removeCategory = (cat: string) => {
    setCustomCategories(customCategories.filter((c) => c !== cat));
  };

  // --- Recurring Expenses State ---
  const [recurringExpenses, setRecurringExpenses] = useState<RecurringExpenseRow[]>([]);
  const [recurringLoading, setRecurringLoading] = useState(false);
  const [showAddRecurring, setShowAddRecurring] = useState(false);
  const [editingRecurring, setEditingRecurring] = useState<RecurringExpenseRow | null>(null);
  const [recurringForm, setRecurringForm] = useState({
    label: "",
    montantHt: "",
    tva: "20",
    type: "NDF",
    categorie: "AUTRE",
    source: "PRO",
    dayOfMonth: "1",
  });

  const fetchRecurring = useCallback(async () => {
    setRecurringLoading(true);
    try {
      const res = await fetch("/api/recurring-expenses");
      if (res.ok) setRecurringExpenses(await res.json());
    } catch (err) {
      console.error("Fetch recurring error:", err);
    } finally {
      setRecurringLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === "abonnements") fetchRecurring();
  }, [activeTab, fetchRecurring]);

  const resetRecurringForm = () => {
    setRecurringForm({ label: "", montantHt: "", tva: "20", type: "NDF", categorie: "AUTRE", source: "PRO", dayOfMonth: "1" });
    setEditingRecurring(null);
    setShowAddRecurring(false);
  };

  const handleSaveRecurring = async () => {
    if (!recurringForm.label || !recurringForm.montantHt) return;
    const payload = {
      ...recurringForm,
      montantHt: parseFloat(recurringForm.montantHt),
      tva: parseFloat(recurringForm.tva),
      dayOfMonth: parseInt(recurringForm.dayOfMonth),
    };

    if (editingRecurring) {
      await fetch("/api/recurring-expenses", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: editingRecurring.id, ...payload }),
      });
    } else {
      await fetch("/api/recurring-expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    }
    resetRecurringForm();
    fetchRecurring();
  };

  const handleDeleteRecurring = async (id: string) => {
    await fetch(`/api/recurring-expenses?id=${id}`, { method: "DELETE" });
    fetchRecurring();
  };

  const handleToggleRecurring = async (r: RecurringExpenseRow) => {
    await fetch("/api/recurring-expenses", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: r.id, active: !r.active }),
    });
    setRecurringExpenses((prev) => prev.map((x) => (x.id === r.id ? { ...x, active: !x.active } : x)));
  };

  const startEditRecurring = (r: RecurringExpenseRow) => {
    setEditingRecurring(r);
    setRecurringForm({
      label: r.label,
      montantHt: String(r.montantHt),
      tva: String(r.tva),
      type: r.type,
      categorie: r.categorie,
      source: r.source,
      dayOfMonth: String(r.dayOfMonth),
    });
    setShowAddRecurring(true);
  };

  // --- Facturation state ---
  interface PremiumModule {
    key: string;
    label: string;
    icon: string | null;
    enabled: boolean;
    price: number | null;
  }
  const [premiumModules, setPremiumModules] = useState<PremiumModule[]>([]);
  const [premiumLoading, setPremiumLoading] = useState(false);

  const fetchPremiumModules = useCallback(async () => {
    setPremiumLoading(true);
    try {
      const res = await fetch("/api/modules");
      if (res.ok) {
        const data = await res.json();
        setPremiumModules(data.filter((m: { isPremium: boolean }) => m.isPremium));
      }
    } catch (err) {
      console.error("Fetch premium modules error:", err);
    } finally {
      setPremiumLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === "facturation") fetchPremiumModules();
  }, [activeTab, fetchPremiumModules]);

  const PREMIUM_ICON_MAP: Record<string, React.ComponentType<{ size?: number; style?: React.CSSProperties }>> = {
    ScanLine,
    ShoppingCart,
  };

  const tabs: { key: TabKey; label: string; icon: typeof Palette }[] = [
    { key: "apparence", label: "Apparence", icon: Palette },
    { key: "metier", label: "Metier", icon: Briefcase },
    { key: "abonnements", label: "Abonnements", icon: Repeat },
    { key: "facturation", label: "Facturation", icon: CreditCard },
    { key: "securite", label: "Securite", icon: Shield },
  ];

  const inputStyle = {
    backgroundColor: "var(--background-app)",
    borderColor: "var(--border-color)",
    color: "var(--text-primary)",
  };

  return (
    <>
      <Header title="Paramètres" />
      <div className="p-6 md:p-8 max-w-4xl">
        {/* --- Tabs --- */}
        <div
          className="flex items-center gap-1 p-1 rounded-xl mb-8 w-fit"
          style={{ backgroundColor: "var(--background-app)", border: "1px solid var(--border-color)" }}
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all"
                style={{
                  backgroundColor: active ? "var(--background-card)" : "transparent",
                  color: active ? "var(--text-primary)" : "var(--text-secondary)",
                  boxShadow: active ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
                }}
              >
                <tab.icon size={15} />
                {tab.label}
              </button>
            );
          })}
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 size={32} className="animate-spin" style={{ color: "var(--button-primary)" }} />
          </div>
        ) : (
          <div className="space-y-6">
            {/* ==================== APPARENCE ==================== */}
            {activeTab === "apparence" && (
              <>
                {/* Mode sombre/clair */}
                <div
                  className="rounded-xl border p-6"
                  style={{ backgroundColor: "var(--background-card)", borderColor: "var(--border-color)" }}
                >
                  <h3 className="font-semibold mb-4" style={{ color: "var(--text-primary)" }}>
                    Mode d&apos;affichage
                  </h3>
                  <div className="flex items-center gap-4">
                    <button
                      onClick={() => setMode("light")}
                      className="flex-1 flex items-center gap-3 px-4 py-3.5 rounded-xl border-2 transition-all"
                      style={{
                        borderColor: mode === "light" ? "var(--button-primary)" : "var(--border-color)",
                        backgroundColor: mode === "light" ? "rgba(59,130,246,0.05)" : "transparent",
                      }}
                    >
                      <Sun size={20} style={{ color: mode === "light" ? "var(--button-primary)" : "var(--text-secondary)" }} />
                      <div className="text-left">
                        <p className="text-sm font-medium" style={{ color: "var(--text-primary)" }}>Mode Clair</p>
                        <p className="text-xs" style={{ color: "var(--text-secondary)" }}>Interface lumineuse</p>
                      </div>
                    </button>
                    <button
                      onClick={() => setMode("dark")}
                      className="flex-1 flex items-center gap-3 px-4 py-3.5 rounded-xl border-2 transition-all"
                      style={{
                        borderColor: mode === "dark" ? "var(--button-primary)" : "var(--border-color)",
                        backgroundColor: mode === "dark" ? "rgba(59,130,246,0.05)" : "transparent",
                      }}
                    >
                      <Moon size={20} style={{ color: mode === "dark" ? "var(--button-primary)" : "var(--text-secondary)" }} />
                      <div className="text-left">
                        <p className="text-sm font-medium" style={{ color: "var(--text-primary)" }}>Mode Sombre</p>
                        <p className="text-xs" style={{ color: "var(--text-secondary)" }}>Réduit la fatigue oculaire</p>
                      </div>
                    </button>
                  </div>
                </div>

                {/* Presets */}
                <div
                  className="rounded-xl border p-6"
                  style={{ backgroundColor: "var(--background-card)", borderColor: "var(--border-color)" }}
                >
                  <h3 className="font-semibold mb-1" style={{ color: "var(--text-primary)" }}>
                    Couleur Primaire
                  </h3>
                  <p className="text-xs mb-4" style={{ color: "var(--text-secondary)" }}>
                    Choisissez un thème prédéfini ou personnalisez les couleurs
                  </p>

                  <div className="flex flex-wrap gap-2 mb-6">
                    {COLOR_PRESETS.map((preset) => {
                      const isActive = localColors.button_primary === preset.primary;
                      return (
                        <button
                          key={preset.primary}
                          onClick={() => {
                            setLocalColors({
                              ...localColors,
                              button_primary: preset.primary,
                              button_primary_hover: preset.hover,
                            });
                          }}
                          className="flex items-center gap-2 px-3 py-2 rounded-lg border-2 text-xs font-medium transition-all"
                          style={{
                            borderColor: isActive ? preset.primary : "var(--border-color)",
                            backgroundColor: isActive ? `${preset.primary}10` : "transparent",
                            color: "var(--text-primary)",
                          }}
                        >
                          <div
                            className="w-4 h-4 rounded-full"
                            style={{ backgroundColor: preset.primary }}
                          />
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>

                  {/* Custom color pickers */}
                  <div className="divide-y" style={{ borderColor: "var(--border-color)" }}>
                    <ColorField
                      label="Couleur Primaire"
                      value={localColors.button_primary}
                      onChange={(v) => setLocalColors({ ...localColors, button_primary: v })}
                      description="Boutons, liens actifs, accents"
                    />
                    <ColorField
                      label="Primaire Hover"
                      value={localColors.button_primary_hover}
                      onChange={(v) => setLocalColors({ ...localColors, button_primary_hover: v })}
                      description="Survol des boutons"
                    />
                    <ColorField
                      label="Succès"
                      value={localColors.status_success}
                      onChange={(v) => setLocalColors({ ...localColors, status_success: v })}
                      description="Statuts positifs, validations"
                    />
                    <ColorField
                      label="Avertissement"
                      value={localColors.status_warning}
                      onChange={(v) => setLocalColors({ ...localColors, status_warning: v })}
                      description="Alertes, en attente"
                    />
                    <ColorField
                      label="Danger"
                      value={localColors.status_danger}
                      onChange={(v) => setLocalColors({ ...localColors, status_danger: v })}
                      description="Erreurs, suppressions"
                    />
                  </div>
                </div>

                {/* Preview */}
                <div
                  className="rounded-xl border p-6"
                  style={{ backgroundColor: "var(--background-card)", borderColor: "var(--border-color)" }}
                >
                  <h3 className="font-semibold mb-4" style={{ color: "var(--text-primary)" }}>
                    Aperçu en direct
                  </h3>
                  <div className="flex flex-wrap gap-3">
                    <button
                      className="px-4 py-2 rounded-lg text-sm font-medium text-white"
                      style={{ backgroundColor: localColors.button_primary }}
                    >
                      Bouton primaire
                    </button>
                    <span
                      className="px-3 py-1.5 rounded-full text-xs font-medium text-white"
                      style={{ backgroundColor: localColors.status_success }}
                    >
                      Payée
                    </span>
                    <span
                      className="px-3 py-1.5 rounded-full text-xs font-medium text-white"
                      style={{ backgroundColor: localColors.status_warning }}
                    >
                      En attente
                    </span>
                    <span
                      className="px-3 py-1.5 rounded-full text-xs font-medium text-white"
                      style={{ backgroundColor: localColors.status_danger }}
                    >
                      Retard
                    </span>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => {
                      applyColors();
                    }}
                    className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium border transition-all"
                    style={{
                      borderColor: "var(--button-primary)",
                      color: "var(--button-primary)",
                      backgroundColor: "transparent",
                    }}
                  >
                    <Eye size={16} />
                    Prévisualiser
                  </button>
                  <button
                    onClick={handleReset}
                    className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium border transition-all"
                    style={{
                      borderColor: "var(--border-color)",
                      color: "var(--text-secondary)",
                    }}
                  >
                    <RotateCcw size={16} />
                    Réinitialiser
                  </button>
                </div>
              </>
            )}

            {/* ==================== METIER ==================== */}
            {activeTab === "metier" && (
              <>
                {/* Business defaults */}
                <div
                  className="rounded-xl border p-6"
                  style={{ backgroundColor: "var(--background-card)", borderColor: "var(--border-color)" }}
                >
                  <h3 className="font-semibold mb-1" style={{ color: "var(--text-primary)" }}>
                    Paramètres par défaut
                  </h3>
                  <p className="text-xs mb-5" style={{ color: "var(--text-secondary)" }}>
                    Valeurs utilisées lors de la création de nouvelles entrées
                  </p>

                  <div className="space-y-4">
                    {/* TJM */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div
                          className="w-9 h-9 rounded-lg flex items-center justify-center"
                          style={{ backgroundColor: "rgba(59,130,246,0.1)" }}
                        >
                          <Calculator size={16} style={{ color: "var(--button-primary)" }} />
                        </div>
                        <div>
                          <p className="text-sm font-medium" style={{ color: "var(--text-primary)" }}>
                            TJM par défaut
                          </p>
                          <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
                            Taux Journalier Moyen
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          value={tjm}
                          onChange={(e) => setTjm(e.target.value)}
                          className="w-24 px-3 py-2 rounded-lg border text-sm text-right"
                          style={inputStyle}
                        />
                        <span className="text-sm" style={{ color: "var(--text-secondary)" }}>€/j</span>
                      </div>
                    </div>

                    {/* Barème IK */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div
                          className="w-9 h-9 rounded-lg flex items-center justify-center"
                          style={{ backgroundColor: "rgba(34,197,94,0.1)" }}
                        >
                          <Car size={16} style={{ color: "var(--status-success)" }} />
                        </div>
                        <div>
                          <p className="text-sm font-medium" style={{ color: "var(--text-primary)" }}>
                            Barème IK
                          </p>
                          <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
                            Indemnité kilométrique par km
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          step="0.001"
                          value={baremeIk}
                          onChange={(e) => setBaremeIk(e.target.value)}
                          className="w-24 px-3 py-2 rounded-lg border text-sm text-right"
                          style={inputStyle}
                        />
                        <span className="text-sm" style={{ color: "var(--text-secondary)" }}>€/km</span>
                      </div>
                    </div>

                    {/* TVA */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div
                          className="w-9 h-9 rounded-lg flex items-center justify-center"
                          style={{ backgroundColor: "rgba(245,158,11,0.1)" }}
                        >
                          <Calculator size={16} style={{ color: "var(--status-warning)" }} />
                        </div>
                        <div>
                          <p className="text-sm font-medium" style={{ color: "var(--text-primary)" }}>
                            TVA par défaut
                          </p>
                          <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
                            Taux appliqué automatiquement
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          value={tvaDefault}
                          onChange={(e) => setTvaDefault(e.target.value)}
                          className="w-24 px-3 py-2 rounded-lg border text-sm text-right"
                          style={inputStyle}
                        />
                        <span className="text-sm" style={{ color: "var(--text-secondary)" }}>%</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Custom Categories */}
                <div
                  className="rounded-xl border p-6"
                  style={{ backgroundColor: "var(--background-card)", borderColor: "var(--border-color)" }}
                >
                  <h3 className="font-semibold mb-1" style={{ color: "var(--text-primary)" }}>
                    Catégories de dépenses
                  </h3>
                  <p className="text-xs mb-4" style={{ color: "var(--text-secondary)" }}>
                    Catégories par défaut + catégories personnalisées
                  </p>

                  {/* Default categories (read-only) */}
                  <div className="flex flex-wrap gap-2 mb-4">
                    {["TRANSPORT", "HEBERGEMENT", "RESTAURATION", "FOURNITURES", "LOGICIEL", "TELECOM", "AUTRE"].map((cat) => (
                      <span
                        key={cat}
                        className="px-3 py-1.5 rounded-lg text-xs font-medium"
                        style={{
                          backgroundColor: "var(--background-app)",
                          color: "var(--text-secondary)",
                          border: "1px solid var(--border-color)",
                        }}
                      >
                        {cat}
                      </span>
                    ))}
                  </div>

                  {/* Custom categories */}
                  {customCategories.length > 0 && (
                    <div className="flex flex-wrap gap-2 mb-4">
                      {customCategories.map((cat) => (
                        <span
                          key={cat}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium"
                          style={{
                            backgroundColor: "rgba(59,130,246,0.1)",
                            color: "var(--button-primary)",
                            border: "1px solid rgba(59,130,246,0.2)",
                          }}
                        >
                          {cat}
                          <button
                            onClick={() => removeCategory(cat)}
                            className="hover:opacity-70"
                          >
                            <X size={12} />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Add category */}
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={newCategory}
                      onChange={(e) => setNewCategory(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && addCategory()}
                      placeholder="Nouvelle catégorie..."
                      className="flex-1 px-3 py-2 rounded-lg border text-sm"
                      style={inputStyle}
                    />
                    <button
                      onClick={addCategory}
                      disabled={!newCategory.trim()}
                      className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-white disabled:opacity-40"
                      style={{ backgroundColor: "var(--button-primary)" }}
                    >
                      <Plus size={14} />
                      Ajouter
                    </button>
                  </div>
                </div>
              </>
            )}

            {/* ==================== SECURITE ==================== */}
            {activeTab === "securite" && (
              <div
                className="rounded-xl border p-6"
                style={{ backgroundColor: "var(--background-card)", borderColor: "var(--border-color)" }}
              >
                <h3 className="font-semibold mb-1" style={{ color: "var(--text-primary)" }}>
                  Modification du mot de passe
                </h3>
                <p className="text-xs mb-5" style={{ color: "var(--text-secondary)" }}>
                  Changez votre mot de passe d&apos;accès à l&apos;application
                </p>

                <div className="space-y-4 max-w-md">
                  <div>
                    <label className="text-xs font-medium block mb-1" style={{ color: "var(--text-secondary)" }}>
                      Mot de passe actuel
                    </label>
                    <div className="relative">
                      <input
                        type={showPasswords ? "text" : "password"}
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-lg border text-sm pr-10"
                        style={inputStyle}
                      />
                      <button
                        onClick={() => setShowPasswords(!showPasswords)}
                        className="absolute right-3 top-1/2 -translate-y-1/2"
                        style={{ color: "var(--text-secondary)" }}
                      >
                        {showPasswords ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-medium block mb-1" style={{ color: "var(--text-secondary)" }}>
                      Nouveau mot de passe
                    </label>
                    <input
                      type={showPasswords ? "text" : "password"}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-lg border text-sm"
                      style={inputStyle}
                    />
                  </div>

                  <div>
                    <label className="text-xs font-medium block mb-1" style={{ color: "var(--text-secondary)" }}>
                      Confirmer le mot de passe
                    </label>
                    <input
                      type={showPasswords ? "text" : "password"}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-lg border text-sm"
                      style={inputStyle}
                    />
                    {confirmPassword && confirmPassword !== newPassword && (
                      <p className="text-xs mt-1" style={{ color: "var(--status-danger)" }}>
                        Les mots de passe ne correspondent pas
                      </p>
                    )}
                  </div>

                  <button
                    disabled={!currentPassword || !newPassword || newPassword !== confirmPassword}
                    className="flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium text-white disabled:opacity-40 mt-2"
                    style={{ backgroundColor: "var(--button-primary)" }}
                  >
                    <Shield size={16} />
                    Mettre à jour le mot de passe
                  </button>
                </div>
              </div>
            )}

            {/* ==================== ABONNEMENTS ==================== */}
            {activeTab === "abonnements" && (
              <>
                {/* Info box */}
                <div
                  className="rounded-xl border p-5 flex items-start gap-3"
                  style={{
                    backgroundColor: "rgba(59,130,246,0.05)",
                    borderColor: "rgba(59,130,246,0.2)",
                  }}
                >
                  <Info size={18} className="mt-0.5 flex-shrink-0" style={{ color: "var(--button-primary)" }} />
                  <div>
                    <p className="text-sm font-medium mb-1" style={{ color: "var(--text-primary)" }}>
                      Comment fonctionnent les dépenses récurrentes ?
                    </p>
                    <p className="text-xs leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                      Chaque dépense récurrente active génère automatiquement une ligne de dépense
                      dans le module Notes de Frais au début de chaque mois. Le jour du mois indiqué
                      détermine la date de paiement de la dépense générée. Les dépenses générées
                      portent un badge &laquo;Récurrent&raquo; et sont liées à leur abonnement source.
                    </p>
                  </div>
                </div>

                {/* Add / Edit form */}
                {showAddRecurring ? (
                  <div
                    className="rounded-xl border p-6"
                    style={{ backgroundColor: "var(--background-card)", borderColor: "var(--border-color)" }}
                  >
                    <h3 className="font-semibold mb-4" style={{ color: "var(--text-primary)" }}>
                      {editingRecurring ? "Modifier l'abonnement" : "Nouvel abonnement"}
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Label */}
                      <div className="md:col-span-2">
                        <label className="text-xs font-medium block mb-1" style={{ color: "var(--text-secondary)" }}>
                          Libellé *
                        </label>
                        <input
                          type="text"
                          value={recurringForm.label}
                          onChange={(e) => setRecurringForm({ ...recurringForm, label: e.target.value })}
                          placeholder="Ex: Abonnement Office 365"
                          className="w-full px-3 py-2.5 rounded-lg border text-sm"
                          style={inputStyle}
                        />
                      </div>

                      {/* Montant HT */}
                      <div>
                        <label className="text-xs font-medium block mb-1" style={{ color: "var(--text-secondary)" }}>
                          Montant HT *
                        </label>
                        <div className="relative">
                          <input
                            type="number"
                            step="0.01"
                            value={recurringForm.montantHt}
                            onChange={(e) => setRecurringForm({ ...recurringForm, montantHt: e.target.value })}
                            placeholder="0.00"
                            className="w-full px-3 py-2.5 rounded-lg border text-sm pr-8"
                            style={inputStyle}
                          />
                          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs" style={{ color: "var(--text-secondary)" }}>€</span>
                        </div>
                      </div>

                      {/* TVA */}
                      <div>
                        <label className="text-xs font-medium block mb-1" style={{ color: "var(--text-secondary)" }}>
                          TVA (%)
                        </label>
                        <select
                          value={recurringForm.tva}
                          onChange={(e) => setRecurringForm({ ...recurringForm, tva: e.target.value })}
                          className="w-full px-3 py-2.5 rounded-lg border text-sm"
                          style={inputStyle}
                        >
                          <option value="0">0%</option>
                          <option value="5.5">5.5%</option>
                          <option value="10">10%</option>
                          <option value="20">20%</option>
                        </select>
                      </div>

                      {/* Type */}
                      <div>
                        <label className="text-xs font-medium block mb-1" style={{ color: "var(--text-secondary)" }}>
                          Type
                        </label>
                        <select
                          value={recurringForm.type}
                          onChange={(e) => setRecurringForm({ ...recurringForm, type: e.target.value })}
                          className="w-full px-3 py-2.5 rounded-lg border text-sm"
                          style={inputStyle}
                        >
                          <option value="NDF">Note de Frais</option>
                          <option value="FACTURE">Facture</option>
                          <option value="IK">Indemnité Kilométrique</option>
                        </select>
                      </div>

                      {/* Catégorie */}
                      <div>
                        <label className="text-xs font-medium block mb-1" style={{ color: "var(--text-secondary)" }}>
                          Catégorie
                        </label>
                        <select
                          value={recurringForm.categorie}
                          onChange={(e) => setRecurringForm({ ...recurringForm, categorie: e.target.value })}
                          className="w-full px-3 py-2.5 rounded-lg border text-sm"
                          style={inputStyle}
                        >
                          <option value="TRANSPORT">Transport</option>
                          <option value="HEBERGEMENT">Hébergement</option>
                          <option value="RESTAURATION">Restauration</option>
                          <option value="FOURNITURES">Fournitures</option>
                          <option value="LOGICIEL">Logiciel</option>
                          <option value="TELECOM">Télécom</option>
                          <option value="AUTRE">Autre</option>
                        </select>
                      </div>

                      {/* Source */}
                      <div>
                        <label className="text-xs font-medium block mb-1" style={{ color: "var(--text-secondary)" }}>
                          Source
                        </label>
                        <select
                          value={recurringForm.source}
                          onChange={(e) => setRecurringForm({ ...recurringForm, source: e.target.value })}
                          className="w-full px-3 py-2.5 rounded-lg border text-sm"
                          style={inputStyle}
                        >
                          <option value="PRO">Professionnel</option>
                          <option value="PERSO">Personnel</option>
                        </select>
                      </div>

                      {/* Jour du mois */}
                      <div>
                        <label className="text-xs font-medium block mb-1" style={{ color: "var(--text-secondary)" }}>
                          Jour du mois (1-28)
                        </label>
                        <input
                          type="number"
                          min="1"
                          max="28"
                          value={recurringForm.dayOfMonth}
                          onChange={(e) => setRecurringForm({ ...recurringForm, dayOfMonth: e.target.value })}
                          className="w-full px-3 py-2.5 rounded-lg border text-sm"
                          style={inputStyle}
                        />
                      </div>
                    </div>

                    <div className="flex items-center gap-2 mt-5">
                      <button
                        onClick={handleSaveRecurring}
                        disabled={!recurringForm.label || !recurringForm.montantHt}
                        className="flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium text-white disabled:opacity-40"
                        style={{ backgroundColor: "var(--button-primary)" }}
                      >
                        <Save size={15} />
                        {editingRecurring ? "Mettre à jour" : "Créer l'abonnement"}
                      </button>
                      <button
                        onClick={resetRecurringForm}
                        className="px-4 py-2.5 rounded-lg text-sm font-medium border"
                        style={{ borderColor: "var(--border-color)", color: "var(--text-secondary)" }}
                      >
                        Annuler
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={() => setShowAddRecurring(true)}
                    className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium text-white"
                    style={{ backgroundColor: "var(--button-primary)" }}
                  >
                    <Plus size={16} />
                    Ajouter un abonnement
                  </button>
                )}

                {/* List */}
                <div
                  className="rounded-xl border overflow-hidden"
                  style={{ backgroundColor: "var(--background-card)", borderColor: "var(--border-color)" }}
                >
                  {recurringLoading ? (
                    <div className="flex items-center justify-center py-12">
                      <Loader2 size={24} className="animate-spin" style={{ color: "var(--button-primary)" }} />
                    </div>
                  ) : recurringExpenses.length === 0 ? (
                    <div className="text-center py-12">
                      <Repeat size={32} className="mx-auto mb-3 opacity-30" style={{ color: "var(--text-secondary)" }} />
                      <p className="text-sm font-medium" style={{ color: "var(--text-secondary)" }}>
                        Aucun abonnement récurrent
                      </p>
                      <p className="text-xs mt-1" style={{ color: "var(--text-secondary)" }}>
                        Créez votre premier abonnement pour automatiser vos dépenses fixes
                      </p>
                    </div>
                  ) : (
                    <div className="divide-y" style={{ borderColor: "var(--border-color)" }}>
                      {recurringExpenses.map((r) => {
                        const ttc = r.montantHt * (1 + r.tva / 100);
                        return (
                          <div
                            key={r.id}
                            className="flex items-center justify-between px-5 py-4 transition-colors"
                            style={{ opacity: r.active ? 1 : 0.5 }}
                          >
                            <div className="flex items-center gap-4 min-w-0 flex-1">
                              {/* Toggle active */}
                              <button onClick={() => handleToggleRecurring(r)} title={r.active ? "Désactiver" : "Activer"}>
                                {r.active ? (
                                  <ToggleRight size={24} style={{ color: "var(--status-success)" }} />
                                ) : (
                                  <ToggleLeft size={24} style={{ color: "var(--text-secondary)" }} />
                                )}
                              </button>

                              <div className="min-w-0">
                                <p className="text-sm font-medium truncate" style={{ color: "var(--text-primary)" }}>
                                  {r.label}
                                </p>
                                <div className="flex items-center gap-2 mt-0.5">
                                  <span className="text-xs" style={{ color: "var(--text-secondary)" }}>
                                    {r.type === "NDF" ? "Note de Frais" : r.type === "FACTURE" ? "Facture" : "IK"}
                                  </span>
                                  <span className="text-xs" style={{ color: "var(--text-secondary)" }}>·</span>
                                  <span className="text-xs" style={{ color: "var(--text-secondary)" }}>
                                    Le {r.dayOfMonth} de chaque mois
                                  </span>
                                  <span className="text-xs" style={{ color: "var(--text-secondary)" }}>·</span>
                                  <span
                                    className="text-xs px-1.5 py-0.5 rounded"
                                    style={{
                                      backgroundColor: r.source === "PRO" ? "rgba(59,130,246,0.1)" : "rgba(245,158,11,0.1)",
                                      color: r.source === "PRO" ? "var(--button-primary)" : "var(--status-warning)",
                                    }}
                                  >
                                    {r.source}
                                  </span>
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-4">
                              <div className="text-right">
                                <p className="text-sm font-semibold tabular-nums" style={{ color: "var(--text-primary)" }}>
                                  {ttc.toFixed(2)} €
                                </p>
                                <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
                                  {r.montantHt.toFixed(2)} € HT · TVA {r.tva}%
                                </p>
                              </div>

                              <div className="flex items-center gap-1">
                                <button
                                  onClick={() => startEditRecurring(r)}
                                  className="p-1.5 rounded-lg transition-colors hover:opacity-70"
                                  style={{ color: "var(--text-secondary)" }}
                                  title="Modifier"
                                >
                                  <Pencil size={14} />
                                </button>
                                <button
                                  onClick={() => handleDeleteRecurring(r.id)}
                                  className="p-1.5 rounded-lg transition-colors hover:opacity-70"
                                  style={{ color: "var(--status-danger)" }}
                                  title="Supprimer"
                                >
                                  <Trash2 size={14} />
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Monthly summary */}
                {recurringExpenses.filter((r) => r.active).length > 0 && (
                  <div
                    className="rounded-xl border p-5"
                    style={{ backgroundColor: "var(--background-card)", borderColor: "var(--border-color)" }}
                  >
                    <h4 className="text-sm font-semibold mb-3" style={{ color: "var(--text-primary)" }}>
                      Récapitulatif mensuel
                    </h4>
                    <div className="grid grid-cols-3 gap-4">
                      {(() => {
                        const active = recurringExpenses.filter((r) => r.active);
                        const totalHt = active.reduce((s, r) => s + r.montantHt, 0);
                        const totalTva = active.reduce((s, r) => s + r.montantHt * (r.tva / 100), 0);
                        const totalTtc = totalHt + totalTva;
                        return (
                          <>
                            <div className="text-center">
                              <p className="text-xs mb-1" style={{ color: "var(--text-secondary)" }}>Total HT</p>
                              <p className="text-lg font-bold tabular-nums" style={{ color: "var(--text-primary)" }}>
                                {totalHt.toFixed(2)} €
                              </p>
                            </div>
                            <div className="text-center">
                              <p className="text-xs mb-1" style={{ color: "var(--text-secondary)" }}>TVA</p>
                              <p className="text-lg font-bold tabular-nums" style={{ color: "var(--status-warning)" }}>
                                {totalTva.toFixed(2)} €
                              </p>
                            </div>
                            <div className="text-center">
                              <p className="text-xs mb-1" style={{ color: "var(--text-secondary)" }}>Total TTC</p>
                              <p className="text-lg font-bold tabular-nums" style={{ color: "var(--button-primary)" }}>
                                {totalTtc.toFixed(2)} €
                              </p>
                            </div>
                          </>
                        );
                      })()}
                    </div>
                  </div>
                )}
              </>
            )}

            {/* ==================== FACTURATION ==================== */}
            {activeTab === "facturation" && (
              <>
                {/* Header */}
                <div
                  className="rounded-xl border p-5 flex items-start gap-3"
                  style={{
                    background: "linear-gradient(135deg, rgba(139,92,246,0.08), rgba(99,102,241,0.08))",
                    borderColor: "rgba(139,92,246,0.2)",
                  }}
                >
                  <Crown size={18} className="mt-0.5 flex-shrink-0" style={{ color: "#8b5cf6" }} />
                  <div>
                    <p className="text-sm font-medium mb-1" style={{ color: "var(--text-primary)" }}>
                      Modules Premium & Facturation
                    </p>
                    <p className="text-xs leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                      Retrouvez ici l&apos;ensemble de vos modules premium souscrits.
                      Chaque module peut etre active ou desactive individuellement.
                      La facturation est mensuelle et sans engagement.
                    </p>
                  </div>
                </div>

                {/* Premium modules list */}
                <div
                  className="rounded-xl border overflow-hidden"
                  style={{ backgroundColor: "var(--background-card)", borderColor: "var(--border-color)" }}
                >
                  {premiumLoading ? (
                    <div className="flex items-center justify-center py-12">
                      <Loader2 size={24} className="animate-spin" style={{ color: "var(--button-primary)" }} />
                    </div>
                  ) : premiumModules.length === 0 ? (
                    <div className="text-center py-12">
                      <Sparkles size={32} className="mx-auto mb-3 opacity-30" style={{ color: "var(--text-secondary)" }} />
                      <p className="text-sm font-medium" style={{ color: "var(--text-secondary)" }}>
                        Aucun module premium disponible
                      </p>
                    </div>
                  ) : (
                    <div className="divide-y" style={{ borderColor: "var(--border-color)" }}>
                      {premiumModules.map((pm) => {
                        const PmIcon = PREMIUM_ICON_MAP[pm.icon || ""] || Sparkles;
                        return (
                          <div
                            key={pm.key}
                            className="flex items-center justify-between px-5 py-4"
                          >
                            <div className="flex items-center gap-4">
                              <div
                                className="w-10 h-10 rounded-xl flex items-center justify-center"
                                style={{
                                  background: pm.enabled
                                    ? "linear-gradient(135deg, #8b5cf6, #6366f1)"
                                    : "rgba(245,158,11,0.1)",
                                }}
                              >
                                <PmIcon size={20} style={{ color: pm.enabled ? "white" : "#f59e0b" }} />
                              </div>
                              <div>
                                <p className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>
                                  {pm.label}
                                </p>
                                <div className="flex items-center gap-2 mt-0.5">
                                  <span
                                    className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-full"
                                    style={{
                                      background: pm.enabled
                                        ? "rgba(34,197,94,0.1)"
                                        : "rgba(245,158,11,0.1)",
                                      color: pm.enabled
                                        ? "var(--status-success)"
                                        : "#f59e0b",
                                    }}
                                  >
                                    {pm.enabled ? "Actif" : "Non souscrit"}
                                  </span>
                                  {pm.price && (
                                    <span className="text-xs" style={{ color: "var(--text-secondary)" }}>
                                      {pm.price.toFixed(2)} &euro;/mois
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>

                            <div>
                              {pm.enabled ? (
                                <span
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium"
                                  style={{
                                    backgroundColor: "rgba(34,197,94,0.1)",
                                    color: "var(--status-success)",
                                  }}
                                >
                                  <CheckCircle2 size={14} />
                                  Souscrit
                                </span>
                              ) : (
                                <a
                                  href="/modules"
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white"
                                  style={{
                                    background: "linear-gradient(135deg, var(--button-primary), #8b5cf6)",
                                  }}
                                >
                                  <Sparkles size={12} />
                                  Souscrire
                                </a>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Monthly cost summary */}
                {premiumModules.filter((pm) => pm.enabled).length > 0 && (
                  <div
                    className="rounded-xl border p-5"
                    style={{ backgroundColor: "var(--background-card)", borderColor: "var(--border-color)" }}
                  >
                    <h4 className="text-sm font-semibold mb-3" style={{ color: "var(--text-primary)" }}>
                      Resume facturation
                    </h4>
                    <div className="space-y-2 mb-4">
                      {premiumModules
                        .filter((pm) => pm.enabled)
                        .map((pm) => (
                          <div key={pm.key} className="flex items-center justify-between">
                            <span className="text-sm" style={{ color: "var(--text-secondary)" }}>
                              {pm.label}
                            </span>
                            <span className="text-sm font-semibold tabular-nums" style={{ color: "var(--text-primary)" }}>
                              {(pm.price || 0).toFixed(2)} &euro;
                            </span>
                          </div>
                        ))}
                    </div>
                    <div
                      className="flex items-center justify-between pt-3 border-t"
                      style={{ borderColor: "var(--border-color)" }}
                    >
                      <span className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>
                        Total mensuel
                      </span>
                      <span className="text-lg font-bold tabular-nums" style={{ color: "var(--button-primary)" }}>
                        {premiumModules
                          .filter((pm) => pm.enabled)
                          .reduce((sum, pm) => sum + (pm.price || 0), 0)
                          .toFixed(2)}{" "}
                        &euro;/mois
                      </span>
                    </div>
                  </div>
                )}
              </>
            )}

            {/* --- Global Save Button --- */}
            {activeTab !== "securite" && activeTab !== "abonnements" && activeTab !== "facturation" && (
              <div className="flex items-center gap-3 pt-2">
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-semibold text-white transition-all hover:scale-105 disabled:opacity-50"
                  style={{
                    background: "linear-gradient(135deg, var(--button-primary), #6366f1)",
                    boxShadow: "0 4px 15px rgba(99,102,241,0.3)",
                  }}
                >
                  {saving ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : saved ? (
                    <CheckCircle2 size={16} />
                  ) : (
                    <Save size={16} />
                  )}
                  {saved ? "Enregistré !" : saving ? "Enregistrement..." : "Enregistrer les modifications"}
                </button>

                {saved && (
                  <span className="text-xs font-medium" style={{ color: "var(--status-success)" }}>
                    Paramètres sauvegardés avec succès
                  </span>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
}
