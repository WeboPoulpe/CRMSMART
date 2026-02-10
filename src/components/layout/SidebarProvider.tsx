"use client";

import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from "react";

export interface ModuleData {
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

interface SidebarContextType {
  collapsed: boolean;
  toggle: () => void;
  enabledModules: Set<string>;
  allModules: ModuleData[];
  refreshModules: () => void;
  modulesLoaded: boolean;
  isModuleActive: (key: string) => boolean;
  getModule: (key: string) => ModuleData | undefined;
}

const SidebarContext = createContext<SidebarContextType>({
  collapsed: false,
  toggle: () => {},
  enabledModules: new Set(),
  allModules: [],
  refreshModules: () => {},
  modulesLoaded: false,
  isModuleActive: () => false,
  getModule: () => undefined,
});

export function useSidebar() {
  return useContext(SidebarContext);
}

export const SIDEBAR_WIDTH = 256;
export const SIDEBAR_COLLAPSED_WIDTH = 68;

export default function SidebarProvider({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [enabledModules, setEnabledModules] = useState<Set<string>>(new Set());
  const [allModules, setAllModules] = useState<ModuleData[]>([]);
  const [modulesLoaded, setModulesLoaded] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("cgr-sidebar-collapsed");
    if (saved === "true") setCollapsed(true);
  }, []);

  const fetchModules = useCallback(async () => {
    try {
      const res = await fetch("/api/modules");
      if (res.ok) {
        const data: ModuleData[] = await res.json();
        setAllModules(data);
        const enabled = new Set<string>(
          data.filter((m) => m.enabled).map((m) => m.key)
        );
        setEnabledModules(enabled);
      }
    } catch (err) {
      console.error("fetchModules error:", err);
    } finally {
      setModulesLoaded(true);
    }
  }, []);

  useEffect(() => {
    fetchModules();
  }, [fetchModules]);

  const toggle = useCallback(() => {
    setCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem("cgr-sidebar-collapsed", String(next));
      return next;
    });
  }, []);

  const refreshModules = useCallback(() => {
    fetchModules();
  }, [fetchModules]);

  const isModuleActive = useCallback(
    (key: string) => enabledModules.has(key),
    [enabledModules]
  );

  const getModule = useCallback(
    (key: string) => allModules.find((m) => m.key === key),
    [allModules]
  );

  return (
    <SidebarContext.Provider
      value={{ collapsed, toggle, enabledModules, allModules, refreshModules, modulesLoaded, isModuleActive, getModule }}
    >
      {children}
    </SidebarContext.Provider>
  );
}
