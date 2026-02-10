"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

interface ChartDataPoint {
  mois: string;
  revenus: number;
  depenses: number;
  previsionnel: number;
}

interface RevenueChartProps {
  data: ChartDataPoint[];
}

const MONTH_LABELS: Record<string, string> = {
  "01": "Jan", "02": "Fév", "03": "Mar", "04": "Avr",
  "05": "Mai", "06": "Jun", "07": "Jul", "08": "Aoû",
  "09": "Sep", "10": "Oct", "11": "Nov", "12": "Déc",
};

function formatMonth(mois: string) {
  const [, m] = mois.split("-");
  return MONTH_LABELS[m] || m;
}

export default function RevenueChart({ data }: RevenueChartProps) {
  return (
    <ResponsiveContainer width="100%" height={320}>
      <BarChart data={data} margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
        <XAxis
          dataKey="mois"
          tickFormatter={formatMonth}
          tick={{ fill: "var(--text-secondary)", fontSize: 12 }}
        />
        <YAxis
          tick={{ fill: "var(--text-secondary)", fontSize: 12 }}
          tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`}
        />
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
          labelFormatter={(label) => formatMonth(String(label))}
        />
        <Legend />
        <Bar
          dataKey="revenus"
          name="Revenus HT"
          fill="var(--status-success)"
          radius={[4, 4, 0, 0]}
        />
        <Bar
          dataKey="depenses"
          name="Dépenses HT"
          fill="var(--status-danger)"
          radius={[4, 4, 0, 0]}
        />
        <Bar
          dataKey="previsionnel"
          name="Prévisionnel"
          fill="var(--button-primary)"
          radius={[4, 4, 0, 0]}
          opacity={0.6}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}
