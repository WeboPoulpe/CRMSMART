import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// Default modules to seed when table is empty
const DEFAULT_MODULES = [
  { key: "dashboard", label: "Tableau de bord", description: "Vue d'ensemble des KPIs et indicateurs clés", icon: "LayoutDashboard", enabled: true, position: 0, category: "general", isPremium: false, price: null },
  { key: "pipeline", label: "Pipeline", description: "Gestion du pipeline commercial et suivi des deals", icon: "Kanban", enabled: true, position: 1, category: "commercial", isPremium: false, price: null },
  { key: "clients", label: "Clients Premium", description: "Gestion complète des clients avec fiches détaillées", icon: "Users", enabled: true, position: 2, category: "commercial", isPremium: false, price: null },
  { key: "invoices", label: "Factures", description: "Facturation, suivi des paiements et TVA", icon: "FileText", enabled: true, position: 3, category: "finances", isPremium: false, price: null },
  { key: "expenses", label: "Dépenses", description: "Notes de frais, IK et import CSV", icon: "Receipt", enabled: true, position: 4, category: "finances", isPremium: false, price: null },
  { key: "compta", label: "Comptabilité", description: "Export comptable et suivi financier", icon: "Calculator", enabled: true, position: 5, category: "finances", isPremium: false, price: null },
  { key: "inventory", label: "Inventaire", description: "Gestion des produits, stocks et entrepôts", icon: "Package", enabled: false, position: 6, category: "logistique", isPremium: false, price: null },
  { key: "scan_and_go", label: "Scan & Go", description: "Scannez vos produits en un instant. Ajustez le stock automatiquement par lecture de code-barre. Gain de temps garanti !", icon: "ScanLine", enabled: false, position: 7, category: "logistique", isPremium: true, price: 9.99 },
  { key: "quick_sale", label: "Vente Rapide", description: "Transformez votre appareil en caisse enregistreuse. Vente au comptoir avec scan, panier et facturation automatique.", icon: "ShoppingCart", enabled: false, position: 8, category: "logistique", isPremium: true, price: 14.99 },
];

async function ensureModulesSeeded() {
  const count = await prisma.module.count();
  if (count === 0) {
    await prisma.module.createMany({ data: DEFAULT_MODULES });
  } else {
    // Ensure premium modules exist (migration for existing DBs)
    for (const mod of DEFAULT_MODULES.filter((m) => m.isPremium)) {
      const exists = await prisma.module.findUnique({ where: { key: mod.key } });
      if (!exists) {
        await prisma.module.create({ data: mod });
      }
    }
  }
}

export async function GET() {
  try {
    await ensureModulesSeeded();
    const modules = await prisma.module.findMany({
      orderBy: { position: "asc" },
    });
    return NextResponse.json(modules);
  } catch (e) {
    console.error("GET /api/modules error:", e);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const { key, enabled } = await req.json();
    if (!key || typeof enabled !== "boolean") {
      return NextResponse.json({ error: "key et enabled requis" }, { status: 400 });
    }

    // Dashboard cannot be disabled
    if (key === "dashboard" && !enabled) {
      return NextResponse.json({ error: "Le tableau de bord ne peut pas être désactivé" }, { status: 400 });
    }

    // Premium modules cannot be enabled via simple toggle (must go through activation flow)
    const mod = await prisma.module.findUnique({ where: { key } });
    if (!mod) {
      return NextResponse.json({ error: "Module introuvable" }, { status: 404 });
    }

    if (mod.isPremium && enabled && !mod.enabled) {
      return NextResponse.json({ error: "Ce module nécessite une activation payante" }, { status: 402 });
    }

    const updated = await prisma.module.update({
      where: { key },
      data: { enabled },
    });

    return NextResponse.json(updated);
  } catch (e) {
    console.error("PATCH /api/modules error:", e);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
