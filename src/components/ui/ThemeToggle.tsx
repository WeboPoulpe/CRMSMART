"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/theme/ThemeProvider";

export default function ThemeToggle() {
  const { mode, toggleTheme } = useTheme();

  return (
    <button
      onClick={toggleTheme}
      className="p-2 rounded-lg transition-colors border"
      style={{
        borderColor: "var(--border-color)",
        color: "var(--text-secondary)",
        backgroundColor: "var(--background-card)",
      }}
      aria-label="Toggle dark mode"
    >
      {mode === "light" ? <Moon size={18} /> : <Sun size={18} />}
    </button>
  );
}
