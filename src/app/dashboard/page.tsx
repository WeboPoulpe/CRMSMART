"use client";

import { useState, useEffect, useCallback } from "react";
import Header from "@/components/layout/Header";
import RevenueChart from "@/components/ui/RevenueChart";
import ZonageChart from "@/components/ui/ZonageChart";
import PeriodFilter from "@/components/ui/PeriodFilter";
import {
  TrendingUp,
  TrendingDown,
  Users,
  FileText,
  Calculator,
  Calendar,
  Car,
  MapPin,
  Briefcase,
} from "lucide-react";
import { formatCurrency } from "@/lib/utils";

interface KPIData {
  global: {
    totalRevenusHT: number;
    totalRevenusTTC: number;
    totalDepensesHT: number;
    resultatNet: number;
    totalJours: number;
    tjmMoyen: number;
    tvaCollectee: number;
    tvaDeductible: number;
    tvaADeclarer: number;
    clientsActifs: number;
  };
  zonage: {
    FRR: { ca_ht: number; jours: number; count: number };
    FRR_PLUS: { ca_ht: number; jours: number; count: number };
    STANDARD: { ca_ht: number; jours: number; count: number };
  };
  ik: {
    totalKm: number;
    totalBareme: number;
    bareme: number;
    nbTrajets: number;
    trajetPlusFrequent: string | null;
  };
  previsionnel: {
    signe: number;
    devisEnvoye: number;
    total: number;
  };
  chartData: { mois: string; revenus: number; depenses: number; previsionnel: number }[];
}

export default function DashboardPage() {
  const [data, setData] = useState<KPIData | null>(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (period) params.set("mois", period);
    const res = await fetch(`/api/kpis?${params.toString()}`);
    const json = await res.json();
    setData(json);
    setLoading(false);
  }, [period]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  if (loading || !data) {
    return (
      <>
        <Header title="Dashboard" />
        <div className="p-8 flex items-center justify-center h-64">
          <p style={{ color: "var(--text-secondary)" }}>Chargement...</p>
        </div>
      </>
    );
  }

  const { global: g, ik, previsionnel } = data;

  const stats = [
    { label: "CA TTC", value: formatCurrency(g.totalRevenusTTC), icon: TrendingUp, color: "var(--status-success)" },
    { label: "CA HT", value: formatCurrency(g.totalRevenusHT), icon: TrendingUp, color: "var(--status-success)" },
    { label: "Dépenses HT", value: formatCurrency(g.totalDepensesHT), icon: TrendingDown, color: "var(--status-danger)" },
    { label: "Résultat Net", value: formatCurrency(g.resultatNet), icon: Calculator, color: g.resultatNet >= 0 ? "var(--status-success)" : "var(--status-danger)" },
    { label: "TJM Moyen", value: formatCurrency(g.tjmMoyen), icon: FileText, color: "var(--button-primary)" },
    { label: "Jours prestés", value: g.totalJours.toString(), icon: Calendar, color: "var(--status-warning)" },
    { label: "Clients actifs", value: g.clientsActifs.toString(), icon: Users, color: "var(--button-primary)" },
    { label: "TVA à déclarer", value: formatCurrency(g.tvaADeclarer), icon: Calculator, color: "var(--status-warning)" },
  ];

  return (
    <>
      <Header title="Dashboard" />
      <div className="p-8 space-y-6">
        {/* Period filter */}
        <div className="flex items-center justify-between">
          <PeriodFilter mois={period} onChange={setPeriod} />
          {period && (
            <span
              className="text-xs px-2 py-1 rounded-full"
              style={{ backgroundColor: "var(--border-color)", color: "var(--text-secondary)" }}
            >
              Filtré
            </span>
          )}
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="rounded-xl p-5 border"
              style={{
                backgroundColor: "var(--background-card)",
                borderColor: "var(--border-color)",
              }}
            >
              <div className="flex items-center justify-between mb-3">
                <p className="text-sm font-medium" style={{ color: "var(--text-secondary)" }}>
                  {stat.label}
                </p>
                <stat.icon size={18} style={{ color: stat.color }} />
              </div>
              <p className="text-2xl font-bold" style={{ color: "var(--text-primary)" }}>
                {stat.value}
              </p>
            </div>
          ))}
        </div>

        {/* IK + Prévisionnel row */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* IK Card */}
          <div
            className="rounded-xl p-5 border"
            style={{
              backgroundColor: "var(--background-card)",
              borderColor: "var(--border-color)",
            }}
          >
            <div className="flex items-center gap-2 mb-4">
              <Car size={18} style={{ color: "var(--button-primary)" }} />
              <h3 className="font-semibold text-sm" style={{ color: "var(--text-primary)" }}>
                Frais Kilométriques
              </h3>
              <span
                className="text-[10px] px-1.5 py-0.5 rounded-full font-medium"
                style={{ backgroundColor: "var(--border-color)", color: "var(--text-secondary)" }}
              >
                Barème {ik.bareme} €/km
              </span>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div>
                <p className="text-xs" style={{ color: "var(--text-secondary)" }}>Total KM</p>
                <p className="text-lg font-bold" style={{ color: "var(--text-primary)" }}>
                  {ik.totalKm.toLocaleString("fr-FR")}
                </p>
              </div>
              <div>
                <p className="text-xs" style={{ color: "var(--text-secondary)" }}>Montant IK</p>
                <p className="text-lg font-bold" style={{ color: "var(--text-primary)" }}>
                  {formatCurrency(ik.totalBareme)}
                </p>
              </div>
              <div>
                <p className="text-xs" style={{ color: "var(--text-secondary)" }}>Nb trajets</p>
                <p className="text-lg font-bold" style={{ color: "var(--text-primary)" }}>
                  {ik.nbTrajets}
                </p>
              </div>
            </div>

            {ik.trajetPlusFrequent && (
              <div
                className="mt-4 flex items-center gap-1.5 text-xs px-3 py-2 rounded-lg"
                style={{ backgroundColor: "var(--border-color)", color: "var(--text-secondary)" }}
              >
                <MapPin size={12} />
                <span>Trajet le plus fréquent :</span>
                <span className="font-semibold" style={{ color: "var(--text-primary)" }}>
                  {ik.trajetPlusFrequent}
                </span>
              </div>
            )}
          </div>

          {/* Prévisionnel Pipeline Card */}
          <div
            className="rounded-xl p-5 border"
            style={{
              backgroundColor: "var(--background-card)",
              borderColor: "var(--border-color)",
            }}
          >
            <div className="flex items-center gap-2 mb-4">
              <Briefcase size={18} style={{ color: "var(--button-primary)" }} />
              <h3 className="font-semibold text-sm" style={{ color: "var(--text-primary)" }}>
                Pipeline Prévisionnel
              </h3>
            </div>

            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full" style={{ backgroundColor: "#22c55e" }} />
                  <span className="text-sm" style={{ color: "var(--text-secondary)" }}>Signé</span>
                </div>
                <span className="font-semibold" style={{ color: "var(--status-success)" }}>
                  {formatCurrency(previsionnel.signe)}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full" style={{ backgroundColor: "#f59e0b" }} />
                  <span className="text-sm" style={{ color: "var(--text-secondary)" }}>Devis envoyé</span>
                </div>
                <span className="font-semibold" style={{ color: "var(--status-warning)" }}>
                  {formatCurrency(previsionnel.devisEnvoye)}
                </span>
              </div>

              <div
                className="pt-3 mt-2 border-t flex justify-between items-center"
                style={{ borderColor: "var(--border-color)" }}
              >
                <span className="text-sm font-medium" style={{ color: "var(--text-primary)" }}>
                  Total prévisionnel
                </span>
                <span
                  className="text-lg font-bold"
                  style={{ color: "var(--button-primary)" }}
                >
                  {formatCurrency(previsionnel.total)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Charts row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Revenue vs Expenses + Prévisionnel chart */}
          <div
            className="lg:col-span-2 rounded-xl p-6 border"
            style={{
              backgroundColor: "var(--background-card)",
              borderColor: "var(--border-color)",
            }}
          >
            <h3 className="font-semibold mb-4" style={{ color: "var(--text-primary)" }}>
              Revenus vs Dépenses vs Prévisionnel
            </h3>
            <RevenueChart data={data.chartData} />
          </div>

          {/* Zonage pie chart */}
          <div
            className="rounded-xl p-6 border"
            style={{
              backgroundColor: "var(--background-card)",
              borderColor: "var(--border-color)",
            }}
          >
            <h3 className="font-semibold mb-4" style={{ color: "var(--text-primary)" }}>
              CA par Zone
            </h3>
            <ZonageChart data={data.zonage} />
          </div>
        </div>
      </div>
    </>
  );
}
