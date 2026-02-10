"use client";

import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  Legend,
} from "recharts";

interface ZonageData {
  FRR: { ca_ht: number; jours: number; count: number };
  FRR_PLUS: { ca_ht: number; jours: number; count: number };
  STANDARD: { ca_ht: number; jours: number; count: number };
}

const ZONE_COLORS = {
  FRR: "#3b82f6",
  "FRR+": "#22c55e",
  Standard: "#94a3b8",
};

const ZONE_LABELS: Record<string, string> = {
  FRR: "FRR",
  FRR_PLUS: "FRR+",
  STANDARD: "Standard",
};

export default function ZonageChart({ data }: { data: ZonageData }) {
  const chartData = Object.entries(data).map(([key, val]) => ({
    name: ZONE_LABELS[key] || key,
    value: Math.round(val.ca_ht),
  }));

  const colors = chartData.map(
    (d) => ZONE_COLORS[d.name as keyof typeof ZONE_COLORS] || "#64748b"
  );

  return (
    <ResponsiveContainer width="100%" height={280}>
      <PieChart>
        <Pie
          data={chartData}
          cx="50%"
          cy="50%"
          innerRadius={60}
          outerRadius={100}
          paddingAngle={3}
          dataKey="value"
          label={({ name, percent }) =>
            `${name} ${((percent ?? 0) * 100).toFixed(0)}%`
          }
        >
          {chartData.map((_, i) => (
            <Cell key={i} fill={colors[i]} />
          ))}
        </Pie>
        <Tooltip
          contentStyle={{
            backgroundColor: "var(--background-card)",
            border: "1px solid var(--border-color)",
            borderRadius: 8,
            color: "var(--text-primary)",
          }}
          formatter={(value) =>
            new Intl.NumberFormat("fr-FR", {
              style: "currency",
              currency: "EUR",
            }).format(value as number)
          }
        />
        <Legend />
      </PieChart>
    </ResponsiveContainer>
  );
}
