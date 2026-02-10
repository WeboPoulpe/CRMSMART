"use client";

import { createContext, useContext, useEffect, useState, useCallback, ReactNode } from "react";
import themeConfig from "./themeConfig.json";

type ThemeMode = "light" | "dark";

interface ThemeOverrides {
  button_primary?: string;
  button_primary_hover?: string;
  background_app?: string;
  background_card?: string;
  status_success?: string;
  status_warning?: string;
  status_danger?: string;
}

interface ThemeContextType {
  mode: ThemeMode;
  toggleTheme: () => void;
  setMode: (mode: ThemeMode) => void;
  overrides: ThemeOverrides;
  setOverrides: (overrides: ThemeOverrides) => void;
  resetOverrides: () => void;
}

const ThemeContext = createContext<ThemeContextType>({
  mode: "light",
  toggleTheme: () => {},
  setMode: () => {},
  overrides: {},
  setOverrides: () => {},
  resetOverrides: () => {},
});

export function useTheme() {
  return useContext(ThemeContext);
}

const CSS_VAR_MAP: Record<string, string> = {
  sidebar_bg: "--sidebar-bg",
  sidebar_text: "--sidebar-text",
  sidebar_hover: "--sidebar-hover",
  sidebar_active: "--sidebar-active",
  button_primary: "--button-primary",
  button_primary_hover: "--button-primary-hover",
  background_app: "--background-app",
  background_card: "--background-card",
  text_primary: "--text-primary",
  text_secondary: "--text-secondary",
  border_color: "--border-color",
  status_success: "--status-success",
  status_warning: "--status-warning",
  status_danger: "--status-danger",
};

function applyThemeVariables(mode: ThemeMode, overrides: ThemeOverrides = {}) {
  const vars = { ...themeConfig[mode], ...overrides };
  const root = document.documentElement;

  for (const [key, cssVar] of Object.entries(CSS_VAR_MAP)) {
    const value = vars[key as keyof typeof vars];
    if (value) {
      root.style.setProperty(cssVar, value);
    }
  }
}

export default function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>("light");
  const [overrides, setOverridesState] = useState<ThemeOverrides>({});

  useEffect(() => {
    const savedMode = localStorage.getItem("cgr-theme") as ThemeMode | null;
    const savedOverrides = localStorage.getItem("cgr-theme-overrides");

    const m = savedMode || "light";
    const o = savedOverrides ? JSON.parse(savedOverrides) : {};

    setModeState(m);
    setOverridesState(o);
    applyThemeVariables(m, o);
  }, []);

  useEffect(() => {
    applyThemeVariables(mode, overrides);
    localStorage.setItem("cgr-theme", mode);
  }, [mode, overrides]);

  const toggleTheme = useCallback(() => {
    setModeState((prev) => (prev === "light" ? "dark" : "light"));
  }, []);

  const setMode = useCallback((m: ThemeMode) => {
    setModeState(m);
  }, []);

  const setOverrides = useCallback((newOverrides: ThemeOverrides) => {
    setOverridesState(newOverrides);
    localStorage.setItem("cgr-theme-overrides", JSON.stringify(newOverrides));
  }, []);

  const resetOverrides = useCallback(() => {
    setOverridesState({});
    localStorage.removeItem("cgr-theme-overrides");
  }, []);

  return (
    <ThemeContext.Provider value={{ mode, toggleTheme, setMode, overrides, setOverrides, resetOverrides }}>
      {children}
    </ThemeContext.Provider>
  );
}
