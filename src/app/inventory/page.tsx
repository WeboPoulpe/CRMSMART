"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import Header from "@/components/layout/Header";
import BarcodeScanner from "@/components/inventory/BarcodeScanner";
import ModuleGuard from "@/components/ui/ModuleGuard";
import { useSidebar } from "@/components/layout/SidebarProvider";
import { formatCurrency } from "@/lib/utils";
import {
  Package,
  Search,
  Plus,
  Pencil,
  Trash2,
  Warehouse,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  X,
  Loader2,
  Barcode,
  Save,
  ArrowUpDown,
  ArrowDownToLine,
  ArrowUpFromLine,
  RotateCcw,
  ScanLine,
  ShoppingCart,
  Minus,
  Download,
  Receipt,
  RefreshCw,
  Lock,
} from "lucide-react";

// --- Types ---
interface StockEntry {
  id: string;
  quantity: number;
  minQuantity: number;
  warehouse: { id: string; name: string };
}

interface ProductRow {
  id: string;
  name: string;
  reference: string | null;
  barcode: string | null;
  description: string | null;
  prixAchat: number;
  prixVente: number;
  tva: number;
  unite: string;
  totalStock: number;
  minStock: number;
  valeurStock: number;
  stocks: StockEntry[];
}

interface WarehouseRow {
  id: string;
  name: string;
  address: string | null;
  isDefault: boolean;
  productCount: number;
  totalQuantity: number;
}

interface MovementRow {
  id: string;
  productId: string;
  warehouseId: string;
  type: string;
  quantity: number;
  reason: string | null;
  reference: string | null;
  createdAt: string;
  product: { name: string; reference: string | null; barcode: string | null };
  warehouse: { name: string };
}

interface CartItem {
  productId: string;
  name: string;
  prixVente: number;
  tva: number;
  quantity: number;
}

type ModalMode = null | "add" | "edit";
type TabKey = "products" | "warehouses" | "movements" | "scanner" | "quick-sale";

// --- Main Page ---
export default function InventoryPage() {
  const { isModuleActive, getModule, refreshModules } = useSidebar();
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [warehouses, setWarehouses] = useState<WarehouseRow[]>([]);
  const [movements, setMovements] = useState<MovementRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState<ModalMode>(null);
  const [editingProduct, setEditingProduct] = useState<ProductRow | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ProductRow | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [tab, setTab] = useState<TabKey>("products");

  // Warehouse form
  const [showAddWarehouse, setShowAddWarehouse] = useState(false);
  const [whName, setWhName] = useState("");
  const [whAddress, setWhAddress] = useState("");

  // Product form
  const [form, setForm] = useState({
    name: "",
    reference: "",
    barcode: "",
    description: "",
    prixAchat: "",
    prixVente: "",
    tva: "20",
    unite: "unité",
  });

  // Stock adjustment modal
  const [adjustProduct, setAdjustProduct] = useState<ProductRow | null>(null);
  const [adjustType, setAdjustType] = useState<"ENTREE" | "SORTIE" | "CORRECTION">("ENTREE");
  const [adjustQty, setAdjustQty] = useState("");
  const [adjustWarehouse, setAdjustWarehouse] = useState("");
  const [adjustReason, setAdjustReason] = useState("");
  const [adjustError, setAdjustError] = useState("");
  const [adjustSaving, setAdjustSaving] = useState(false);

  // Scanner
  const [scannerOpen, setScannerOpen] = useState(false);
  const [lastScanned, setLastScanned] = useState<string | null>(null);
  const [scanResult, setScanResult] = useState<string | null>(null);

  // Quick sale
  const [cart, setCart] = useState<CartItem[]>([]);
  const [quickSaleScanner, setQuickSaleScanner] = useState(false);
  const [quickSaleError, setQuickSaleError] = useState("");
  const [quickSaleLoading, setQuickSaleLoading] = useState(false);
  const [quickSaleSuccess, setQuickSaleSuccess] = useState<{ reference: string; totalHt: number } | null>(null);

  // Movements loading
  const [movementsLoading, setMovementsLoading] = useState(false);

  const fetchProducts = useCallback(async () => {
    try {
      const res = await fetch("/api/products");
      if (res.ok) setProducts(await res.json());
    } catch (err) {
      console.error("fetchProducts error:", err);
    }
  }, []);

  const fetchWarehouses = useCallback(async () => {
    try {
      const res = await fetch("/api/warehouses");
      if (res.ok) setWarehouses(await res.json());
    } catch (err) {
      console.error("fetchWarehouses error:", err);
    }
  }, []);

  const fetchMovements = useCallback(async () => {
    setMovementsLoading(true);
    try {
      const res = await fetch("/api/stock-movements");
      if (res.ok) setMovements(await res.json());
    } catch (err) {
      console.error("fetchMovements error:", err);
    } finally {
      setMovementsLoading(false);
    }
  }, []);

  useEffect(() => {
    Promise.all([fetchProducts(), fetchWarehouses()]).finally(() => setLoading(false));
  }, [fetchProducts, fetchWarehouses]);

  useEffect(() => {
    if (tab === "movements") fetchMovements();
  }, [tab, fetchMovements]);

  const filtered = useMemo(() => {
    if (!search.trim()) return products;
    const q = search.toLowerCase();
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.reference || "").toLowerCase().includes(q) ||
        (p.barcode || "").toLowerCase().includes(q)
    );
  }, [products, search]);

  const totalProducts = products.length;
  const totalValue = products.reduce((sum, p) => sum + p.valeurStock, 0);
  const lowStockCount = products.filter(
    (p) => p.totalStock > 0 && p.totalStock <= p.minStock
  ).length;
  const outOfStockCount = products.filter((p) => p.totalStock === 0).length;

  const resetForm = () => {
    setForm({ name: "", reference: "", barcode: "", description: "", prixAchat: "", prixVente: "", tva: "20", unite: "unité" });
    setEditingProduct(null);
    setModal(null);
  };

  const openEdit = (p: ProductRow) => {
    setEditingProduct(p);
    setForm({
      name: p.name,
      reference: p.reference || "",
      barcode: p.barcode || "",
      description: p.description || "",
      prixAchat: String(p.prixAchat),
      prixVente: String(p.prixVente),
      tva: String(p.tva),
      unite: p.unite,
    });
    setModal("edit");
  };

  const handleSaveProduct = async () => {
    if (!form.name.trim()) return;
    setSaving(true);

    const payload = { ...form };
    try {
      if (modal === "edit" && editingProduct) {
        await fetch("/api/products", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: editingProduct.id, ...payload }),
        });
      } else {
        await fetch("/api/products", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      }
      await fetchProducts();
      resetForm();
    } catch (err) {
      console.error("save error:", err);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await fetch(`/api/products?id=${deleteTarget.id}`, { method: "DELETE" });
      await fetchProducts();
      setDeleteTarget(null);
    } catch (err) {
      console.error("delete error:", err);
    } finally {
      setDeleting(false);
    }
  };

  const handleAddWarehouse = async () => {
    if (!whName.trim()) return;
    await fetch("/api/warehouses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: whName, address: whAddress, isDefault: warehouses.length === 0 }),
    });
    setWhName("");
    setWhAddress("");
    setShowAddWarehouse(false);
    fetchWarehouses();
  };

  const handleDeleteWarehouse = async (id: string) => {
    await fetch(`/api/warehouses?id=${id}`, { method: "DELETE" });
    fetchWarehouses();
    fetchProducts();
  };

  // Stock adjustment
  const openAdjustModal = (p: ProductRow) => {
    setAdjustProduct(p);
    setAdjustType("ENTREE");
    setAdjustQty("");
    setAdjustWarehouse(warehouses.length > 0 ? warehouses[0].id : "");
    setAdjustReason("");
    setAdjustError("");
  };

  const handleAdjustSubmit = async () => {
    if (!adjustProduct || !adjustQty || !adjustWarehouse) return;
    const qty = parseInt(adjustQty);
    if (isNaN(qty) || qty <= 0) {
      setAdjustError("La quantité doit être un nombre positif.");
      return;
    }

    if (adjustType === "SORTIE") {
      const stockEntry = adjustProduct.stocks.find((s) => s.warehouse.id === adjustWarehouse);
      const currentQty = stockEntry ? stockEntry.quantity : 0;
      if (qty > currentQty) {
        setAdjustError(`Stock insuffisant. Stock actuel dans cet entrepôt : ${currentQty}`);
        return;
      }
    }

    setAdjustSaving(true);
    setAdjustError("");
    try {
      const res = await fetch("/api/stock-movements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: adjustProduct.id,
          warehouseId: adjustWarehouse,
          type: adjustType,
          quantity: qty,
          reason: adjustReason || null,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setAdjustError(data.error || "Erreur lors de l'ajustement.");
        return;
      }
      await fetchProducts();
      setAdjustProduct(null);
    } catch (err) {
      console.error("adjust error:", err);
      setAdjustError("Erreur réseau.");
    } finally {
      setAdjustSaving(false);
    }
  };

  // Scanner handler
  const handleScan = (barcode: string) => {
    setScannerOpen(false);
    setLastScanned(barcode);
    const found = products.find((p) => p.barcode === barcode);
    if (found) {
      setScanResult(`Produit trouvé : ${found.name}`);
      openAdjustModal(found);
    } else {
      setScanResult(`Code-barre non trouvé. Création d'un produit...`);
      resetForm();
      setForm((f) => ({ ...f, barcode }));
      setModal("add");
    }
  };

  // Quick sale scanner handler
  const handleQuickSaleScan = (barcode: string) => {
    setQuickSaleScanner(false);
    setQuickSaleError("");
    const found = products.find((p) => p.barcode === barcode);
    if (!found) {
      setQuickSaleError(`Produit non trouvé pour le code-barre : ${barcode}`);
      return;
    }
    setCart((prev) => {
      const existing = prev.find((c) => c.productId === found.id);
      if (existing) {
        return prev.map((c) =>
          c.productId === found.id ? { ...c, quantity: c.quantity + 1 } : c
        );
      }
      return [
        ...prev,
        { productId: found.id, name: found.name, prixVente: found.prixVente, tva: found.tva, quantity: 1 },
      ];
    });
  };

  const updateCartQty = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) => (c.productId === productId ? { ...c, quantity: c.quantity + delta } : c))
        .filter((c) => c.quantity > 0)
    );
  };

  const removeCartItem = (productId: string) => {
    setCart((prev) => prev.filter((c) => c.productId !== productId));
  };

  const cartTotalHt = cart.reduce((sum, c) => sum + c.prixVente * c.quantity, 0);
  const cartTva = cart.reduce((sum, c) => sum + c.prixVente * c.quantity * (c.tva / 100), 0);
  const cartTotalTtc = cartTotalHt + cartTva;

  const handleQuickSale = async () => {
    if (cart.length === 0) return;
    setQuickSaleLoading(true);
    setQuickSaleError("");
    try {
      const res = await fetch("/api/quick-sale", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: cart.map((c) => ({ productId: c.productId, quantity: c.quantity })),
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setQuickSaleError(data.error || "Erreur lors de la vente.");
        return;
      }
      const data = await res.json();
      setQuickSaleSuccess({ reference: data.reference, totalHt: data.totalHt });
      setCart([]);
      await fetchProducts();
    } catch (err) {
      console.error("quick sale error:", err);
      setQuickSaleError("Erreur réseau.");
    } finally {
      setQuickSaleLoading(false);
    }
  };

  const handleExport = () => {
    window.open("/api/inventory/export", "_blank");
  };

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };

  const getMovementBadge = (type: string) => {
    switch (type) {
      case "ENTREE":
        return { label: "Entrée", color: "var(--status-success)" };
      case "SORTIE":
        return { label: "Sortie", color: "var(--button-primary)" };
      case "CORRECTION":
        return { label: "Correction", color: "var(--status-warning)" };
      case "VENTE":
        return { label: "Vente", color: "#a855f7" };
      default:
        return { label: type, color: "var(--text-secondary)" };
    }
  };

  const inputStyle = {
    backgroundColor: "var(--background-app)",
    borderColor: "var(--border-color)",
    color: "var(--text-primary)",
  };

  const getStockStatus = (p: ProductRow) => {
    if (p.totalStock === 0) return { label: "Rupture", color: "var(--status-danger)", icon: XCircle };
    if (p.totalStock > 0 && p.totalStock <= p.minStock)
      return { label: "Stock bas", color: "var(--status-warning)", icon: AlertTriangle };
    return { label: "OK", color: "var(--status-success)", icon: CheckCircle2 };
  };

  const tabs: { key: TabKey; label: string; icon: React.ElementType }[] = [
    { key: "products", label: "Produits", icon: Package },
    { key: "warehouses", label: "Entrepôts", icon: Warehouse },
    { key: "movements", label: "Mouvements", icon: ArrowUpDown },
    { key: "scanner", label: "Scanner", icon: ScanLine },
    { key: "quick-sale", label: "Vente Rapide", icon: ShoppingCart },
  ];

  return (
    <>
      <Header title="Inventaire" />
      <div className="p-6 md:p-8 max-w-7xl">
        {/* KPI Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          {[
            { label: "Produits", value: totalProducts, color: "var(--button-primary)" },
            { label: "Valeur stock", value: formatCurrency(totalValue), color: "var(--status-success)" },
            { label: "Stock bas", value: lowStockCount, color: "var(--status-warning)" },
            { label: "Ruptures", value: outOfStockCount, color: "var(--status-danger)" },
          ].map((kpi) => (
            <div
              key={kpi.label}
              className="rounded-xl border p-4"
              style={{ backgroundColor: "var(--background-card)", borderColor: "var(--border-color)" }}
            >
              <p className="text-xs font-medium mb-1" style={{ color: "var(--text-secondary)" }}>
                {kpi.label}
              </p>
              <p className="text-xl font-bold tabular-nums" style={{ color: kpi.color }}>
                {kpi.value}
              </p>
            </div>
          ))}
        </div>

        {/* Tabs + Actions Row */}
        <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
          <div
            className="flex items-center gap-1 p-1 rounded-xl"
            style={{ backgroundColor: "var(--background-app)", border: "1px solid var(--border-color)" }}
          >
            {tabs.map((t) => {
              const Icon = t.icon;
              const premiumKey = t.key === "scanner" ? "scan_and_go" : t.key === "quick-sale" ? "quick_sale" : null;
              const isLocked = premiumKey ? !isModuleActive(premiumKey) : false;
              return (
                <button
                  key={t.key}
                  onClick={() => setTab(t.key)}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all"
                  style={{
                    backgroundColor: tab === t.key ? "var(--background-card)" : "transparent",
                    color: tab === t.key ? "var(--text-primary)" : "var(--text-secondary)",
                    boxShadow: tab === t.key ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
                  }}
                >
                  <Icon size={15} />
                  {t.label}
                  {isLocked && <Lock size={12} style={{ color: "#f59e0b" }} />}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleExport}
              className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium border"
              style={{ borderColor: "var(--border-color)", color: "var(--text-primary)", backgroundColor: "var(--background-card)" }}
            >
              <Download size={16} />
              Exporter
            </button>

            {tab === "products" && (
              <>
                <div className="relative">
                  <Search
                    size={16}
                    className="absolute left-3 top-1/2 -translate-y-1/2"
                    style={{ color: "var(--text-secondary)" }}
                  />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Rechercher..."
                    className="pl-9 pr-4 py-2 rounded-xl border text-sm w-56"
                    style={inputStyle}
                  />
                </div>
                <button
                  onClick={() => { resetForm(); setModal("add"); }}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium text-white"
                  style={{ backgroundColor: "var(--button-primary)" }}
                >
                  <Plus size={16} />
                  Produit
                </button>
              </>
            )}
            {tab === "warehouses" && (
              <button
                onClick={() => setShowAddWarehouse(true)}
                className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium text-white"
                style={{ backgroundColor: "var(--button-primary)" }}
              >
                <Plus size={16} />
                Entrepôt
              </button>
            )}
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 size={32} className="animate-spin" style={{ color: "var(--button-primary)" }} />
          </div>
        ) : tab === "products" ? (
          /* --- Products Table --- */
          <div
            className="rounded-xl border overflow-hidden"
            style={{ backgroundColor: "var(--background-card)", borderColor: "var(--border-color)" }}
          >
            {filtered.length === 0 ? (
              <div className="text-center py-16">
                <Package size={40} className="mx-auto mb-3 opacity-20" style={{ color: "var(--text-secondary)" }} />
                <p className="text-sm font-medium" style={{ color: "var(--text-secondary)" }}>
                  Aucun produit
                </p>
                <p className="text-xs mt-1" style={{ color: "var(--text-secondary)" }}>
                  Ajoutez votre premier produit pour commencer
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr style={{ borderBottom: "1px solid var(--border-color)" }}>
                      {["Produit", "Référence", "Code-barre", "Prix achat", "Prix vente", "Stock", "Statut", "Actions"].map((h) => (
                        <th
                          key={h}
                          className="text-left px-4 py-3 text-xs font-semibold uppercase tracking-wider"
                          style={{ color: "var(--text-secondary)" }}
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((p) => {
                      const status = getStockStatus(p);
                      const StatusIcon = status.icon;
                      return (
                        <tr
                          key={p.id}
                          className="transition-colors"
                          style={{ borderBottom: "1px solid var(--border-color)" }}
                          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "var(--background-app)")}
                          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
                        >
                          <td className="px-4 py-3">
                            <p className="font-medium" style={{ color: "var(--text-primary)" }}>{p.name}</p>
                            {p.description && (
                              <p className="text-xs truncate max-w-[200px]" style={{ color: "var(--text-secondary)" }}>
                                {p.description}
                              </p>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <span className="text-xs font-mono" style={{ color: "var(--text-secondary)" }}>
                              {p.reference || "—"}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            {p.barcode ? (
                              <span className="flex items-center gap-1 text-xs font-mono" style={{ color: "var(--text-secondary)" }}>
                                <Barcode size={12} />
                                {p.barcode}
                              </span>
                            ) : (
                              <span className="text-xs" style={{ color: "var(--text-secondary)" }}>—</span>
                            )}
                          </td>
                          <td className="px-4 py-3 tabular-nums" style={{ color: "var(--text-primary)" }}>
                            {formatCurrency(p.prixAchat)}
                          </td>
                          <td className="px-4 py-3 tabular-nums font-medium" style={{ color: "var(--text-primary)" }}>
                            {formatCurrency(p.prixVente)}
                          </td>
                          <td className="px-4 py-3">
                            <span className="font-semibold tabular-nums" style={{ color: "var(--text-primary)" }}>
                              {p.totalStock}
                            </span>
                            <span className="text-xs ml-1" style={{ color: "var(--text-secondary)" }}>
                              {p.unite}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium"
                              style={{ backgroundColor: status.color + "15", color: status.color }}
                            >
                              <StatusIcon size={12} />
                              {status.label}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-1">
                              <button
                                onClick={() => openAdjustModal(p)}
                                className="p-1.5 rounded-lg transition-colors hover:opacity-70"
                                style={{ color: "var(--button-primary)" }}
                                title="Ajuster le stock"
                              >
                                <ArrowUpDown size={14} />
                              </button>
                              <button
                                onClick={() => openEdit(p)}
                                className="p-1.5 rounded-lg transition-colors hover:opacity-70"
                                style={{ color: "var(--text-secondary)" }}
                                title="Modifier"
                              >
                                <Pencil size={14} />
                              </button>
                              <button
                                onClick={() => setDeleteTarget(p)}
                                className="p-1.5 rounded-lg transition-colors hover:opacity-70"
                                style={{ color: "var(--status-danger)" }}
                                title="Supprimer"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : tab === "warehouses" ? (
          /* --- Warehouses --- */
          <div className="space-y-4">
            {showAddWarehouse && (
              <div
                className="rounded-xl border p-5"
                style={{ backgroundColor: "var(--background-card)", borderColor: "var(--border-color)" }}
              >
                <h3 className="font-semibold mb-4" style={{ color: "var(--text-primary)" }}>
                  Nouvel entrepôt
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-medium block mb-1" style={{ color: "var(--text-secondary)" }}>Nom *</label>
                    <input
                      type="text"
                      value={whName}
                      onChange={(e) => setWhName(e.target.value)}
                      placeholder="Entrepôt principal"
                      className="w-full px-3 py-2.5 rounded-lg border text-sm"
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium block mb-1" style={{ color: "var(--text-secondary)" }}>Adresse</label>
                    <input
                      type="text"
                      value={whAddress}
                      onChange={(e) => setWhAddress(e.target.value)}
                      placeholder="12 rue de l'industrie, 10000 Troyes"
                      className="w-full px-3 py-2.5 rounded-lg border text-sm"
                      style={inputStyle}
                    />
                  </div>
                </div>
                <div className="flex items-center gap-2 mt-4">
                  <button
                    onClick={handleAddWarehouse}
                    disabled={!whName.trim()}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-white disabled:opacity-40"
                    style={{ backgroundColor: "var(--button-primary)" }}
                  >
                    <Save size={15} />
                    Créer
                  </button>
                  <button
                    onClick={() => { setShowAddWarehouse(false); setWhName(""); setWhAddress(""); }}
                    className="px-4 py-2 rounded-lg text-sm border"
                    style={{ borderColor: "var(--border-color)", color: "var(--text-secondary)" }}
                  >
                    Annuler
                  </button>
                </div>
              </div>
            )}

            {warehouses.length === 0 ? (
              <div
                className="rounded-xl border text-center py-16"
                style={{ backgroundColor: "var(--background-card)", borderColor: "var(--border-color)" }}
              >
                <Warehouse size={40} className="mx-auto mb-3 opacity-20" style={{ color: "var(--text-secondary)" }} />
                <p className="text-sm font-medium" style={{ color: "var(--text-secondary)" }}>
                  Aucun entrepôt
                </p>
                <p className="text-xs mt-1" style={{ color: "var(--text-secondary)" }}>
                  Créez votre premier entrepôt pour gérer les stocks
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {warehouses.map((w) => (
                  <div
                    key={w.id}
                    className="rounded-xl border p-5"
                    style={{ backgroundColor: "var(--background-card)", borderColor: "var(--border-color)" }}
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div
                          className="w-10 h-10 rounded-xl flex items-center justify-center"
                          style={{ backgroundColor: "rgba(59,130,246,0.1)" }}
                        >
                          <Warehouse size={20} style={{ color: "var(--button-primary)" }} />
                        </div>
                        <div>
                          <h3 className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>
                            {w.name}
                          </h3>
                          {w.isDefault && (
                            <span className="text-[10px] font-medium px-1.5 py-0.5 rounded" style={{ backgroundColor: "rgba(34,197,94,0.1)", color: "var(--status-success)" }}>
                              Par défaut
                            </span>
                          )}
                        </div>
                      </div>
                      <button
                        onClick={() => handleDeleteWarehouse(w.id)}
                        className="p-1.5 rounded-lg hover:opacity-70"
                        style={{ color: "var(--status-danger)" }}
                        title="Supprimer"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                    {w.address && (
                      <p className="text-xs mb-3" style={{ color: "var(--text-secondary)" }}>{w.address}</p>
                    )}
                    <div className="flex items-center gap-4">
                      <div>
                        <p className="text-lg font-bold tabular-nums" style={{ color: "var(--text-primary)" }}>{w.productCount}</p>
                        <p className="text-[10px]" style={{ color: "var(--text-secondary)" }}>produits</p>
                      </div>
                      <div>
                        <p className="text-lg font-bold tabular-nums" style={{ color: "var(--button-primary)" }}>{w.totalQuantity}</p>
                        <p className="text-[10px]" style={{ color: "var(--text-secondary)" }}>unités</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : tab === "movements" ? (
          /* --- Movements Tab --- */
          <div
            className="rounded-xl border overflow-hidden"
            style={{ backgroundColor: "var(--background-card)", borderColor: "var(--border-color)" }}
          >
            {movementsLoading ? (
              <div className="flex items-center justify-center py-20">
                <Loader2 size={32} className="animate-spin" style={{ color: "var(--button-primary)" }} />
              </div>
            ) : movements.length === 0 ? (
              <div className="text-center py-16">
                <ArrowUpDown size={40} className="mx-auto mb-3 opacity-20" style={{ color: "var(--text-secondary)" }} />
                <p className="text-sm font-medium" style={{ color: "var(--text-secondary)" }}>
                  Aucun mouvement de stock
                </p>
                <p className="text-xs mt-1" style={{ color: "var(--text-secondary)" }}>
                  Les mouvements apparaîtront ici après un ajustement ou une vente
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr style={{ borderBottom: "1px solid var(--border-color)" }}>
                      {["Date", "Produit", "Entrepôt", "Type", "Quantité", "Motif"].map((h) => (
                        <th
                          key={h}
                          className="text-left px-4 py-3 text-xs font-semibold uppercase tracking-wider"
                          style={{ color: "var(--text-secondary)" }}
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {movements.map((m) => {
                      const badge = getMovementBadge(m.type);
                      return (
                        <tr
                          key={m.id}
                          className="transition-colors"
                          style={{ borderBottom: "1px solid var(--border-color)" }}
                          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "var(--background-app)")}
                          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
                        >
                          <td className="px-4 py-3 tabular-nums text-xs" style={{ color: "var(--text-secondary)" }}>
                            {formatDate(m.createdAt)}
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-medium" style={{ color: "var(--text-primary)" }}>{m.product.name}</p>
                            {m.product.reference && (
                              <p className="text-xs font-mono" style={{ color: "var(--text-secondary)" }}>
                                {m.product.reference}
                              </p>
                            )}
                          </td>
                          <td className="px-4 py-3 text-sm" style={{ color: "var(--text-primary)" }}>
                            {m.warehouse.name}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium"
                              style={{ backgroundColor: badge.color + "15", color: badge.color }}
                            >
                              {badge.label}
                            </span>
                          </td>
                          <td className="px-4 py-3 tabular-nums font-semibold" style={{ color: "var(--text-primary)" }}>
                            {m.type === "SORTIE" || m.type === "VENTE" ? `-${m.quantity}` : `+${m.quantity}`}
                          </td>
                          <td className="px-4 py-3 text-xs" style={{ color: "var(--text-secondary)" }}>
                            {m.reason || "—"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : tab === "scanner" ? (
          /* --- Scanner Tab --- */
          <ModuleGuard
            moduleKey="scan_and_go"
            moduleName="Scan & Go"
            description="Optimisez votre gestion avec le Scan & Go. Scannez vos produits en un instant et ajustez le stock automatiquement. Gain de temps garanti !"
            price={getModule("scan_and_go")?.price}
            isActive={isModuleActive("scan_and_go")}
            onActivated={refreshModules}
          >
            <div className="space-y-6">
              <div
                className="rounded-xl border p-8 text-center"
                style={{ backgroundColor: "var(--background-card)", borderColor: "var(--border-color)" }}
              >
                <div
                  className="w-20 h-20 rounded-2xl flex items-center justify-center mx-auto mb-6"
                  style={{ backgroundColor: "rgba(59,130,246,0.1)" }}
                >
                  <ScanLine size={40} style={{ color: "var(--button-primary)" }} />
                </div>
                <h2 className="text-lg font-semibold mb-2" style={{ color: "var(--text-primary)" }}>
                  Scanner de codes-barres
                </h2>
                <p className="text-sm mb-6 max-w-md mx-auto" style={{ color: "var(--text-secondary)" }}>
                  Scannez un code-barre pour ajuster le stock d&apos;un produit existant ou créer un nouveau produit.
                </p>
                <button
                  onClick={() => setScannerOpen(true)}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-medium text-white"
                  style={{ backgroundColor: "var(--button-primary)" }}
                >
                  <ScanLine size={18} />
                  Ouvrir le scanner
                </button>
              </div>

              {lastScanned && (
                <div
                  className="rounded-xl border p-5"
                  style={{ backgroundColor: "var(--background-card)", borderColor: "var(--border-color)" }}
                >
                  <h3 className="text-sm font-semibold mb-2" style={{ color: "var(--text-primary)" }}>
                    Dernier scan
                  </h3>
                  <div className="flex items-center gap-3">
                    <span
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-mono"
                      style={{ backgroundColor: "var(--background-app)", color: "var(--text-primary)" }}
                    >
                      <Barcode size={14} />
                      {lastScanned}
                    </span>
                    {scanResult && (
                      <span className="text-sm" style={{ color: "var(--text-secondary)" }}>
                        {scanResult}
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>
          </ModuleGuard>
        ) : tab === "quick-sale" ? (
          /* --- Quick Sale Tab --- */
          <ModuleGuard
            moduleKey="quick_sale"
            moduleName="Vente Rapide"
            description="Transformez votre appareil en caisse enregistreuse. Vente au comptoir avec scan, panier et facturation automatique. Boostez vos ventes !"
            price={getModule("quick_sale")?.price}
            isActive={isModuleActive("quick_sale")}
            onActivated={refreshModules}
          >
          <div className="space-y-6">
            {quickSaleSuccess ? (
              <div
                className="rounded-xl border p-8 text-center"
                style={{ backgroundColor: "var(--background-card)", borderColor: "var(--border-color)" }}
              >
                <div
                  className="w-20 h-20 rounded-2xl flex items-center justify-center mx-auto mb-6"
                  style={{ backgroundColor: "rgba(34,197,94,0.1)" }}
                >
                  <CheckCircle2 size={40} style={{ color: "var(--status-success)" }} />
                </div>
                <h2 className="text-lg font-semibold mb-2" style={{ color: "var(--text-primary)" }}>
                  Vente enregistrée !
                </h2>
                <p className="text-sm mb-1" style={{ color: "var(--text-secondary)" }}>
                  Référence facture :
                </p>
                <p className="text-xl font-bold font-mono mb-1" style={{ color: "var(--button-primary)" }}>
                  {quickSaleSuccess.reference}
                </p>
                <p className="text-sm mb-6" style={{ color: "var(--text-secondary)" }}>
                  Total HT : {formatCurrency(quickSaleSuccess.totalHt)}
                </p>
                <button
                  onClick={() => setQuickSaleSuccess(null)}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-medium text-white"
                  style={{ backgroundColor: "var(--button-primary)" }}
                >
                  <RefreshCw size={16} />
                  Nouvelle vente
                </button>
              </div>
            ) : (
              <>
                {/* Scan button + error */}
                <div className="flex items-center gap-4 flex-wrap">
                  <button
                    onClick={() => setQuickSaleScanner(true)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium text-white"
                    style={{ backgroundColor: "var(--button-primary)" }}
                  >
                    <ScanLine size={16} />
                    Scanner un produit
                  </button>
                  {quickSaleError && (
                    <span className="text-sm font-medium" style={{ color: "var(--status-danger)" }}>
                      {quickSaleError}
                    </span>
                  )}
                </div>

                {/* Cart */}
                <div
                  className="rounded-xl border overflow-hidden"
                  style={{ backgroundColor: "var(--background-card)", borderColor: "var(--border-color)" }}
                >
                  {cart.length === 0 ? (
                    <div className="text-center py-16">
                      <ShoppingCart size={40} className="mx-auto mb-3 opacity-20" style={{ color: "var(--text-secondary)" }} />
                      <p className="text-sm font-medium" style={{ color: "var(--text-secondary)" }}>
                        Panier vide
                      </p>
                      <p className="text-xs mt-1" style={{ color: "var(--text-secondary)" }}>
                        Scannez un produit pour commencer
                      </p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr style={{ borderBottom: "1px solid var(--border-color)" }}>
                            {["Produit", "Prix unit. HT", "Qté", "Sous-total", ""].map((h) => (
                              <th
                                key={h}
                                className="text-left px-4 py-3 text-xs font-semibold uppercase tracking-wider"
                                style={{ color: "var(--text-secondary)" }}
                              >
                                {h}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {cart.map((item) => (
                            <tr
                              key={item.productId}
                              style={{ borderBottom: "1px solid var(--border-color)" }}
                            >
                              <td className="px-4 py-3 font-medium" style={{ color: "var(--text-primary)" }}>
                                {item.name}
                              </td>
                              <td className="px-4 py-3 tabular-nums" style={{ color: "var(--text-primary)" }}>
                                {formatCurrency(item.prixVente)}
                              </td>
                              <td className="px-4 py-3">
                                <div className="flex items-center gap-2">
                                  <button
                                    onClick={() => updateCartQty(item.productId, -1)}
                                    className="w-7 h-7 rounded-lg flex items-center justify-center border"
                                    style={{ borderColor: "var(--border-color)", color: "var(--text-secondary)" }}
                                  >
                                    <Minus size={14} />
                                  </button>
                                  <span className="w-8 text-center tabular-nums font-semibold" style={{ color: "var(--text-primary)" }}>
                                    {item.quantity}
                                  </span>
                                  <button
                                    onClick={() => updateCartQty(item.productId, 1)}
                                    className="w-7 h-7 rounded-lg flex items-center justify-center border"
                                    style={{ borderColor: "var(--border-color)", color: "var(--text-secondary)" }}
                                  >
                                    <Plus size={14} />
                                  </button>
                                </div>
                              </td>
                              <td className="px-4 py-3 tabular-nums font-medium" style={{ color: "var(--text-primary)" }}>
                                {formatCurrency(item.prixVente * item.quantity)}
                              </td>
                              <td className="px-4 py-3">
                                <button
                                  onClick={() => removeCartItem(item.productId)}
                                  className="p-1.5 rounded-lg hover:opacity-70"
                                  style={{ color: "var(--status-danger)" }}
                                >
                                  <Trash2 size={14} />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* Totals + Validate */}
                {cart.length > 0 && (
                  <div
                    className="rounded-xl border p-5"
                    style={{ backgroundColor: "var(--background-card)", borderColor: "var(--border-color)" }}
                  >
                    <div className="flex flex-col items-end gap-2 mb-5">
                      <div className="flex items-center gap-8">
                        <span className="text-sm" style={{ color: "var(--text-secondary)" }}>Total HT</span>
                        <span className="text-sm font-semibold tabular-nums" style={{ color: "var(--text-primary)" }}>
                          {formatCurrency(cartTotalHt)}
                        </span>
                      </div>
                      <div className="flex items-center gap-8">
                        <span className="text-sm" style={{ color: "var(--text-secondary)" }}>TVA</span>
                        <span className="text-sm tabular-nums" style={{ color: "var(--text-secondary)" }}>
                          {formatCurrency(cartTva)}
                        </span>
                      </div>
                      <div
                        className="flex items-center gap-8 pt-2 border-t"
                        style={{ borderColor: "var(--border-color)" }}
                      >
                        <span className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>Total TTC</span>
                        <span className="text-lg font-bold tabular-nums" style={{ color: "var(--button-primary)" }}>
                          {formatCurrency(cartTotalTtc)}
                        </span>
                      </div>
                    </div>
                    <div className="flex justify-end">
                      <button
                        onClick={handleQuickSale}
                        disabled={quickSaleLoading}
                        className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-medium text-white disabled:opacity-40"
                        style={{ backgroundColor: "var(--status-success)" }}
                      >
                        {quickSaleLoading ? (
                          <Loader2 size={16} className="animate-spin" />
                        ) : (
                          <Receipt size={16} />
                        )}
                        Valider la Vente
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
          </ModuleGuard>
        ) : null}
      </div>

      {/* --- Stock Adjustment Modal --- */}
      {adjustProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div
            className="w-full max-w-md mx-4 rounded-2xl border shadow-2xl"
            style={{ backgroundColor: "var(--background-card)", borderColor: "var(--border-color)" }}
          >
            <div className="flex items-center justify-between p-5 border-b" style={{ borderColor: "var(--border-color)" }}>
              <div>
                <h2 className="text-lg font-semibold" style={{ color: "var(--text-primary)" }}>
                  Ajuster le stock
                </h2>
                <p className="text-xs mt-0.5" style={{ color: "var(--text-secondary)" }}>
                  {adjustProduct.name}
                </p>
              </div>
              <button
                onClick={() => setAdjustProduct(null)}
                className="p-1 rounded-lg hover:opacity-70"
                style={{ color: "var(--text-secondary)" }}
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {/* Type */}
              <div>
                <label className="text-xs font-medium block mb-2" style={{ color: "var(--text-secondary)" }}>Type</label>
                <div className="flex items-center gap-2">
                  {([
                    { key: "ENTREE" as const, label: "Entrée", icon: ArrowDownToLine, color: "var(--status-success)" },
                    { key: "SORTIE" as const, label: "Sortie", icon: ArrowUpFromLine, color: "var(--button-primary)" },
                    { key: "CORRECTION" as const, label: "Correction", icon: RotateCcw, color: "var(--status-warning)" },
                  ]).map((t) => {
                    const Icon = t.icon;
                    const selected = adjustType === t.key;
                    return (
                      <button
                        key={t.key}
                        onClick={() => setAdjustType(t.key)}
                        className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border transition-all flex-1 justify-center"
                        style={{
                          borderColor: selected ? t.color : "var(--border-color)",
                          backgroundColor: selected ? t.color + "15" : "transparent",
                          color: selected ? t.color : "var(--text-secondary)",
                        }}
                      >
                        <Icon size={14} />
                        {t.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Quantity */}
              <div>
                <label className="text-xs font-medium block mb-1" style={{ color: "var(--text-secondary)" }}>Quantité *</label>
                <input
                  type="number"
                  min="1"
                  value={adjustQty}
                  onChange={(e) => setAdjustQty(e.target.value)}
                  placeholder="0"
                  className="w-full px-3 py-2.5 rounded-lg border text-sm"
                  style={inputStyle}
                />
              </div>

              {/* Warehouse */}
              <div>
                <label className="text-xs font-medium block mb-1" style={{ color: "var(--text-secondary)" }}>Entrepôt *</label>
                <select
                  value={adjustWarehouse}
                  onChange={(e) => setAdjustWarehouse(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg border text-sm"
                  style={inputStyle}
                >
                  {warehouses.length === 0 && <option value="">Aucun entrepôt</option>}
                  {warehouses.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Reason */}
              <div>
                <label className="text-xs font-medium block mb-1" style={{ color: "var(--text-secondary)" }}>Motif</label>
                <input
                  type="text"
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  placeholder="Réception commande, inventaire..."
                  className="w-full px-3 py-2.5 rounded-lg border text-sm"
                  style={inputStyle}
                />
              </div>

              {/* Error */}
              {adjustError && (
                <div
                  className="flex items-center gap-2 px-3 py-2.5 rounded-lg text-xs font-medium"
                  style={{ backgroundColor: "var(--status-danger)" + "15", color: "var(--status-danger)" }}
                >
                  <AlertTriangle size={14} />
                  {adjustError}
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 p-5 border-t" style={{ borderColor: "var(--border-color)" }}>
              <button
                onClick={handleAdjustSubmit}
                disabled={!adjustQty || !adjustWarehouse || adjustSaving}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium text-white disabled:opacity-40"
                style={{ backgroundColor: "var(--button-primary)" }}
              >
                {adjustSaving ? <Loader2 size={15} className="animate-spin" /> : <ArrowUpDown size={15} />}
                Appliquer
              </button>
              <button
                onClick={() => setAdjustProduct(null)}
                className="px-5 py-2.5 rounded-xl text-sm font-medium border"
                style={{ borderColor: "var(--border-color)", color: "var(--text-secondary)" }}
              >
                Annuler
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- Product Modal --- */}
      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div
            className="w-full max-w-lg mx-4 rounded-2xl border shadow-2xl max-h-[90vh] overflow-y-auto"
            style={{ backgroundColor: "var(--background-card)", borderColor: "var(--border-color)" }}
          >
            <div className="flex items-center justify-between p-5 border-b" style={{ borderColor: "var(--border-color)" }}>
              <h2 className="text-lg font-semibold" style={{ color: "var(--text-primary)" }}>
                {modal === "edit" ? "Modifier le produit" : "Nouveau produit"}
              </h2>
              <button onClick={resetForm} className="p-1 rounded-lg hover:opacity-70" style={{ color: "var(--text-secondary)" }}>
                <X size={20} />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div>
                <label className="text-xs font-medium block mb-1" style={{ color: "var(--text-secondary)" }}>Nom du produit *</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Câble RJ45 Cat6"
                  className="w-full px-3 py-2.5 rounded-lg border text-sm"
                  style={inputStyle}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-medium block mb-1" style={{ color: "var(--text-secondary)" }}>Référence</label>
                  <input
                    type="text"
                    value={form.reference}
                    onChange={(e) => setForm({ ...form, reference: e.target.value })}
                    placeholder="REF-001"
                    className="w-full px-3 py-2.5 rounded-lg border text-sm"
                    style={inputStyle}
                  />
                </div>
                <div>
                  <label className="text-xs font-medium block mb-1" style={{ color: "var(--text-secondary)" }}>Code-barre</label>
                  <input
                    type="text"
                    value={form.barcode}
                    onChange={(e) => setForm({ ...form, barcode: e.target.value })}
                    placeholder="3760123456789"
                    className="w-full px-3 py-2.5 rounded-lg border text-sm"
                    style={inputStyle}
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-medium block mb-1" style={{ color: "var(--text-secondary)" }}>Description</label>
                <textarea
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Description du produit..."
                  rows={2}
                  className="w-full px-3 py-2.5 rounded-lg border text-sm resize-none"
                  style={inputStyle}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-medium block mb-1" style={{ color: "var(--text-secondary)" }}>Prix d&apos;achat HT</label>
                  <div className="relative">
                    <input
                      type="number"
                      step="0.01"
                      value={form.prixAchat}
                      onChange={(e) => setForm({ ...form, prixAchat: e.target.value })}
                      placeholder="0.00"
                      className="w-full px-3 py-2.5 rounded-lg border text-sm pr-8"
                      style={inputStyle}
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs" style={{ color: "var(--text-secondary)" }}>€</span>
                  </div>
                </div>
                <div>
                  <label className="text-xs font-medium block mb-1" style={{ color: "var(--text-secondary)" }}>Prix de vente HT</label>
                  <div className="relative">
                    <input
                      type="number"
                      step="0.01"
                      value={form.prixVente}
                      onChange={(e) => setForm({ ...form, prixVente: e.target.value })}
                      placeholder="0.00"
                      className="w-full px-3 py-2.5 rounded-lg border text-sm pr-8"
                      style={inputStyle}
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs" style={{ color: "var(--text-secondary)" }}>€</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-medium block mb-1" style={{ color: "var(--text-secondary)" }}>TVA (%)</label>
                  <select
                    value={form.tva}
                    onChange={(e) => setForm({ ...form, tva: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-lg border text-sm"
                    style={inputStyle}
                  >
                    <option value="0">0%</option>
                    <option value="5.5">5.5%</option>
                    <option value="10">10%</option>
                    <option value="20">20%</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-medium block mb-1" style={{ color: "var(--text-secondary)" }}>Unité</label>
                  <select
                    value={form.unite}
                    onChange={(e) => setForm({ ...form, unite: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-lg border text-sm"
                    style={inputStyle}
                  >
                    <option value="unité">Unité</option>
                    <option value="kg">Kilogramme</option>
                    <option value="m">Mètre</option>
                    <option value="L">Litre</option>
                    <option value="lot">Lot</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 p-5 border-t" style={{ borderColor: "var(--border-color)" }}>
              <button
                onClick={handleSaveProduct}
                disabled={!form.name.trim() || saving}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium text-white disabled:opacity-40"
                style={{ backgroundColor: "var(--button-primary)" }}
              >
                {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
                {modal === "edit" ? "Mettre à jour" : "Créer le produit"}
              </button>
              <button
                onClick={resetForm}
                className="px-5 py-2.5 rounded-xl text-sm font-medium border"
                style={{ borderColor: "var(--border-color)", color: "var(--text-secondary)" }}
              >
                Annuler
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- Delete Confirmation --- */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div
            className="w-full max-w-sm mx-4 rounded-2xl border shadow-2xl p-6"
            style={{ backgroundColor: "var(--background-card)", borderColor: "var(--border-color)" }}
          >
            <div className="flex items-center gap-3 mb-4">
              <div
                className="w-10 h-10 rounded-full flex items-center justify-center"
                style={{ backgroundColor: "rgba(239,68,68,0.1)" }}
              >
                <AlertTriangle size={20} style={{ color: "var(--status-danger)" }} />
              </div>
              <div>
                <h3 className="font-semibold" style={{ color: "var(--text-primary)" }}>Supprimer le produit</h3>
                <p className="text-xs" style={{ color: "var(--text-secondary)" }}>Cette action est irréversible</p>
              </div>
            </div>
            <p className="text-sm mb-5" style={{ color: "var(--text-secondary)" }}>
              Voulez-vous vraiment supprimer <strong style={{ color: "var(--text-primary)" }}>{deleteTarget.name}</strong> et tous ses stocks associés ?
            </p>
            <div className="flex items-center gap-2">
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-white disabled:opacity-40"
                style={{ backgroundColor: "var(--status-danger)" }}
              >
                {deleting ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                Supprimer
              </button>
              <button
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-lg text-sm border"
                style={{ borderColor: "var(--border-color)", color: "var(--text-secondary)" }}
              >
                Annuler
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- Barcode Scanner (Scanner tab) --- */}
      <BarcodeScanner open={scannerOpen} onClose={() => setScannerOpen(false)} onScan={handleScan} />

      {/* --- Barcode Scanner (Quick Sale tab) --- */}
      <BarcodeScanner open={quickSaleScanner} onClose={() => setQuickSaleScanner(false)} onScan={handleQuickSaleScan} />
    </>
  );
}
