"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSidebar, SIDEBAR_WIDTH, SIDEBAR_COLLAPSED_WIDTH } from "./SidebarProvider";
import {
  LayoutDashboard,
  Users,
  Receipt,
  FileText,
  Calculator,
  Kanban,
  Settings,
  LogOut,
  ChevronRight,
  PanelLeftClose,
  PanelLeftOpen,
  Package,
  Blocks,
} from "lucide-react";

// --- All available nav items mapped by module key ---
interface NavItem {
  name: string;
  href: string;
  icon: React.ComponentType<{ size?: number; strokeWidth?: number; className?: string }>;
  moduleKey: string;
}

const ALL_NAV_ITEMS: { category: string; label: string; items: NavItem[] }[] = [
  {
    category: "general",
    label: "",
    items: [
      { name: "Tableau de bord", href: "/dashboard", icon: LayoutDashboard, moduleKey: "dashboard" },
    ],
  },
  {
    category: "commercial",
    label: "Commercial",
    items: [
      { name: "Pipeline", href: "/pipeline", icon: Kanban, moduleKey: "pipeline" },
      { name: "Clients", href: "/clients", icon: Users, moduleKey: "clients" },
    ],
  },
  {
    category: "finances",
    label: "Finances",
    items: [
      { name: "Factures", href: "/invoices", icon: FileText, moduleKey: "invoices" },
      { name: "Dépenses", href: "/expenses", icon: Receipt, moduleKey: "expenses" },
      { name: "Comptabilité", href: "/compta", icon: Calculator, moduleKey: "compta" },
    ],
  },
  {
    category: "logistique",
    label: "Logistique",
    items: [
      { name: "Inventaire", href: "/inventory", icon: Package, moduleKey: "inventory" },
    ],
  },
];

export default function Sidebar() {
  const pathname = usePathname();
  const { collapsed, toggle, enabledModules, modulesLoaded } = useSidebar();

  const width = collapsed ? SIDEBAR_COLLAPSED_WIDTH : SIDEBAR_WIDTH;

  // Filter nav groups based on enabled modules
  const visibleGroups = ALL_NAV_ITEMS
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => enabledModules.has(item.moduleKey)),
    }))
    .filter((group) => group.items.length > 0);

  return (
    <aside
      className="fixed left-0 top-0 h-screen flex flex-col z-30 transition-all duration-300 ease-in-out"
      style={{
        width,
        backgroundColor: "var(--sidebar-bg)",
        borderRight: "1px solid rgba(255,255,255,0.06)",
      }}
    >
      {/* --- Logo --- */}
      <div
        className="flex items-center gap-3 px-3 pt-5 pb-3"
        style={{
          justifyContent: collapsed ? "center" : "flex-start",
          paddingLeft: collapsed ? undefined : 20,
        }}
      >
        <div
          className="w-9 h-9 rounded-xl flex items-center justify-center font-bold text-white text-xs flex-shrink-0"
          style={{
            background: "linear-gradient(135deg, var(--button-primary), #6366f1)",
            boxShadow: "0 4px 12px rgba(99,102,241,0.35)",
          }}
        >
          C
        </div>
        {!collapsed && (
          <div className="flex-1 min-w-0">
            <h1
              className="text-sm font-bold tracking-tight truncate"
              style={{ color: "var(--sidebar-text)" }}
            >
              SMARTAGENCY
            </h1>
            <p
              className="text-[10px] font-medium"
              style={{ color: "rgba(148,163,184,0.5)" }}
            >
              ERP Modulaire
            </p>
          </div>
        )}
      </div>

      {/* --- Collapse Toggle --- */}
      <div className={collapsed ? "px-2 mb-1" : "px-3 mb-1"}>
        <button
          onClick={toggle}
          className="w-full flex items-center justify-center gap-2 py-1.5 rounded-lg transition-all duration-150"
          style={{ color: "rgba(148,163,184,0.4)" }}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = "var(--sidebar-hover)";
            e.currentTarget.style.color = "var(--sidebar-text)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = "transparent";
            e.currentTarget.style.color = "rgba(148,163,184,0.4)";
          }}
          title={collapsed ? "Déplier" : "Replier"}
        >
          {collapsed ? <PanelLeftOpen size={15} /> : <PanelLeftClose size={15} />}
          {!collapsed && (
            <span className="text-[11px] font-medium">Replier</span>
          )}
        </button>
      </div>

      {/* --- Navigation --- */}
      <nav
        className="flex-1 overflow-y-auto py-2 space-y-1"
        style={{
          paddingLeft: collapsed ? 8 : 14,
          paddingRight: collapsed ? 8 : 14,
          scrollbarWidth: "thin",
          scrollbarColor: "rgba(255,255,255,0.08) transparent",
        }}
      >
        {visibleGroups.map((group, gi) => (
          <div key={gi} className={gi > 0 ? "pt-3" : ""}>
            {/* Section label */}
            {group.label && !collapsed && (
              <div className="flex items-center gap-2 px-3 mb-2">
                <p
                  className="text-[10px] font-bold uppercase tracking-[0.12em]"
                  style={{ color: "rgba(148,163,184,0.35)" }}
                >
                  {group.label}
                </p>
                <div
                  className="flex-1 h-px"
                  style={{ backgroundColor: "rgba(255,255,255,0.04)" }}
                />
              </div>
            )}
            {group.label && collapsed && (
              <div
                className="mx-auto my-2.5 w-5 border-t"
                style={{ borderColor: "rgba(255,255,255,0.06)" }}
              />
            )}

            {/* Nav items */}
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const isActive = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="flex items-center rounded-xl text-[13px] font-medium transition-all duration-200 relative group"
                    style={{
                      backgroundColor: isActive
                        ? "rgba(255,255,255,0.08)"
                        : "transparent",
                      color: isActive ? "#ffffff" : "rgba(226,232,240,0.6)",
                      padding: collapsed ? "9px 0" : "9px 12px",
                      justifyContent: collapsed ? "center" : "flex-start",
                      gap: collapsed ? 0 : 11,
                    }}
                    onMouseEnter={(e) => {
                      if (!isActive) {
                        e.currentTarget.style.backgroundColor = "var(--sidebar-hover)";
                        e.currentTarget.style.color = "var(--sidebar-text)";
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (!isActive) {
                        e.currentTarget.style.backgroundColor = "transparent";
                        e.currentTarget.style.color = "rgba(226,232,240,0.6)";
                      }
                    }}
                    title={collapsed ? item.name : undefined}
                  >
                    {/* Active indicator */}
                    {isActive && (
                      <div
                        className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-r-full"
                        style={{
                          background: "linear-gradient(180deg, var(--button-primary), #6366f1)",
                        }}
                      />
                    )}

                    {/* Icon with subtle bg on active */}
                    <div
                      className="flex items-center justify-center flex-shrink-0 rounded-lg transition-all duration-200"
                      style={{
                        width: 28,
                        height: 28,
                        backgroundColor: isActive
                          ? "rgba(99,102,241,0.15)"
                          : "transparent",
                      }}
                    >
                      <item.icon
                        size={16}
                        strokeWidth={isActive ? 2.5 : 1.8}
                      />
                    </div>

                    {!collapsed && (
                      <span className="flex-1 truncate">{item.name}</span>
                    )}
                    {!collapsed && isActive && (
                      <ChevronRight size={12} className="opacity-40" />
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* --- Bottom Section --- */}
      <div
        className="py-3 space-y-0.5"
        style={{
          borderTop: "1px solid rgba(255,255,255,0.05)",
          paddingLeft: collapsed ? 8 : 14,
          paddingRight: collapsed ? 8 : 14,
        }}
      >
        {/* Modules link */}
        <Link
          href="/modules"
          className="flex items-center rounded-xl text-[13px] font-medium transition-all duration-200 relative"
          style={{
            backgroundColor: pathname === "/modules" ? "rgba(255,255,255,0.08)" : "transparent",
            color: pathname === "/modules" ? "#ffffff" : "rgba(226,232,240,0.6)",
            padding: collapsed ? "9px 0" : "9px 12px",
            justifyContent: collapsed ? "center" : "flex-start",
            gap: collapsed ? 0 : 11,
          }}
          onMouseEnter={(e) => {
            if (pathname !== "/modules") {
              e.currentTarget.style.backgroundColor = "var(--sidebar-hover)";
              e.currentTarget.style.color = "var(--sidebar-text)";
            }
          }}
          onMouseLeave={(e) => {
            if (pathname !== "/modules") {
              e.currentTarget.style.backgroundColor = "transparent";
              e.currentTarget.style.color = "rgba(226,232,240,0.6)";
            }
          }}
          title={collapsed ? "Modules" : undefined}
        >
          {pathname === "/modules" && (
            <div
              className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-r-full"
              style={{ background: "linear-gradient(180deg, var(--button-primary), #6366f1)" }}
            />
          )}
          <div
            className="flex items-center justify-center flex-shrink-0 rounded-lg"
            style={{
              width: 28,
              height: 28,
              backgroundColor: pathname === "/modules" ? "rgba(99,102,241,0.15)" : "transparent",
            }}
          >
            <Blocks size={16} strokeWidth={pathname === "/modules" ? 2.5 : 1.8} />
          </div>
          {!collapsed && <span className="flex-1 truncate">Modules</span>}
        </Link>

        {/* Settings link */}
        <Link
          href="/settings"
          className="flex items-center rounded-xl text-[13px] font-medium transition-all duration-200 relative"
          style={{
            backgroundColor: pathname === "/settings" ? "rgba(255,255,255,0.08)" : "transparent",
            color: pathname === "/settings" ? "#ffffff" : "rgba(226,232,240,0.6)",
            padding: collapsed ? "9px 0" : "9px 12px",
            justifyContent: collapsed ? "center" : "flex-start",
            gap: collapsed ? 0 : 11,
          }}
          onMouseEnter={(e) => {
            if (pathname !== "/settings") {
              e.currentTarget.style.backgroundColor = "var(--sidebar-hover)";
              e.currentTarget.style.color = "var(--sidebar-text)";
            }
          }}
          onMouseLeave={(e) => {
            if (pathname !== "/settings") {
              e.currentTarget.style.backgroundColor = "transparent";
              e.currentTarget.style.color = "rgba(226,232,240,0.6)";
            }
          }}
          title={collapsed ? "Paramètres" : undefined}
        >
          {pathname === "/settings" && (
            <div
              className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-r-full"
              style={{ background: "linear-gradient(180deg, var(--button-primary), #6366f1)" }}
            />
          )}
          <div
            className="flex items-center justify-center flex-shrink-0 rounded-lg"
            style={{
              width: 28,
              height: 28,
              backgroundColor: pathname === "/settings" ? "rgba(99,102,241,0.15)" : "transparent",
            }}
          >
            <Settings size={16} strokeWidth={pathname === "/settings" ? 2.5 : 1.8} />
          </div>
          {!collapsed && <span className="flex-1 truncate">Paramètres</span>}
        </Link>

        {/* Profile */}
        <div
          className="flex items-center rounded-xl mt-2"
          style={{
            backgroundColor: "rgba(255,255,255,0.03)",
            padding: collapsed ? "8px 0" : "10px 12px",
            justifyContent: collapsed ? "center" : "flex-start",
            gap: collapsed ? 0 : 10,
          }}
        >
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[11px] font-bold text-white flex-shrink-0"
            style={{
              background: "linear-gradient(135deg, var(--button-primary), #8b5cf6)",
              boxShadow: "0 2px 8px rgba(139,92,246,0.25)",
            }}
          >
            CG
          </div>
          {!collapsed && (
            <>
              <div className="flex-1 min-w-0">
                <p
                  className="text-[12px] font-semibold truncate"
                  style={{ color: "var(--sidebar-text)" }}
                >
                  WEBOSMART
                </p>
                <p
                  className="text-[10px] truncate"
                  style={{ color: "rgba(148,163,184,0.4)" }}
                >
                  Administrateur
                </p>
              </div>
              <button
                className="p-1.5 rounded-lg transition-colors"
                style={{ color: "rgba(148,163,184,0.35)" }}
                onMouseEnter={(e) => (e.currentTarget.style.color = "var(--status-danger)")}
                onMouseLeave={(e) => (e.currentTarget.style.color = "rgba(148,163,184,0.35)")}
                title="Déconnexion"
              >
                <LogOut size={14} />
              </button>
            </>
          )}
        </div>
      </div>
    </aside>
  );
}
