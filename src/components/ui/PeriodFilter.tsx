"use client";

import { ChevronLeft, ChevronRight, RotateCcw } from "lucide-react";

interface PeriodFilterProps {
  mois: string | null; // YYYY-MM or null for "all"
  onChange: (mois: string | null) => void;
}

const MONTH_NAMES = [
  "Janvier", "Février", "Mars", "Avril", "Mai", "Juin",
  "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre",
];

function parsePeriod(mois: string) {
  const [y, m] = mois.split("-").map(Number);
  return { year: y, month: m };
}

function formatPeriod(mois: string) {
  const { year, month } = parsePeriod(mois);
  return `${MONTH_NAMES[month - 1]} ${year}`;
}

function shiftMonth(mois: string, delta: number) {
  const { year, month } = parsePeriod(mois);
  const d = new Date(year, month - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export default function PeriodFilter({ mois, onChange }: PeriodFilterProps) {
  const current = mois || `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, "0")}`;

  return (
    <div className="flex items-center gap-2">
      {/* Month nav */}
      <div
        className="flex items-center gap-1 rounded-lg border px-1 py-1"
        style={{
          borderColor: "var(--border-color)",
          backgroundColor: "var(--background-card)",
        }}
      >
        <button
          onClick={() => onChange(shiftMonth(current, -1))}
          className="p-1.5 rounded-md transition-colors"
          style={{ color: "var(--text-secondary)" }}
          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "var(--border-color)")}
          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
        >
          <ChevronLeft size={16} />
        </button>

        <button
          onClick={() => onChange(mois ? current : current)}
          className="px-3 py-1 text-sm font-medium min-w-[140px] text-center"
          style={{ color: mois ? "var(--text-primary)" : "var(--text-secondary)" }}
        >
          {mois ? formatPeriod(mois) : "Toutes les périodes"}
        </button>

        <button
          onClick={() => onChange(shiftMonth(current, 1))}
          className="p-1.5 rounded-md transition-colors"
          style={{ color: "var(--text-secondary)" }}
          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "var(--border-color)")}
          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
        >
          <ChevronRight size={16} />
        </button>
      </div>

      {/* Reset button */}
      {mois && (
        <button
          onClick={() => onChange(null)}
          className="flex items-center gap-1 px-2.5 py-2 rounded-lg border text-xs font-medium transition-colors"
          style={{
            borderColor: "var(--border-color)",
            color: "var(--text-secondary)",
            backgroundColor: "var(--background-card)",
          }}
        >
          <RotateCcw size={12} />
          Tout
        </button>
      )}
    </div>
  );
}
