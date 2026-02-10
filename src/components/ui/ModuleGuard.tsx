"use client";

import { ReactNode, useState } from "react";
import { Lock, Sparkles, Loader2, CheckCircle2 } from "lucide-react";

interface ModuleGuardProps {
  moduleKey: string;
  moduleName: string;
  description: string;
  price?: number | null;
  isActive: boolean;
  children: ReactNode;
  onActivated?: () => void;
}

export default function ModuleGuard({
  moduleKey,
  moduleName,
  description,
  price,
  isActive,
  children,
  onActivated,
}: ModuleGuardProps) {
  const [activating, setActivating] = useState(false);
  const [activated, setActivated] = useState(false);

  if (isActive) {
    return <>{children}</>;
  }

  const handleActivate = async () => {
    setActivating(true);
    try {
      const res = await fetch("/api/modules/activate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: moduleKey }),
      });
      if (res.ok) {
        setActivated(true);
        setTimeout(() => {
          onActivated?.();
        }, 1500);
      }
    } catch (err) {
      console.error("Activation error:", err);
    } finally {
      setActivating(false);
    }
  };

  return (
    <div className="relative">
      {/* Blurred preview of content */}
      <div className="pointer-events-none select-none" style={{ filter: "blur(6px)", opacity: 0.3 }}>
        {children}
      </div>

      {/* Overlay */}
      <div className="absolute inset-0 flex items-center justify-center z-10">
        <div
          className="w-full max-w-md mx-4 rounded-2xl border p-8 text-center"
          style={{
            backgroundColor: "var(--background-card)",
            borderColor: "var(--border-color)",
            boxShadow: "0 25px 50px -12px rgba(0,0,0,0.25)",
          }}
        >
          {activated ? (
            <>
              <div
                className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4"
                style={{ backgroundColor: "rgba(34,197,94,0.1)" }}
              >
                <CheckCircle2 size={32} style={{ color: "var(--status-success)" }} />
              </div>
              <h3 className="text-lg font-bold mb-2" style={{ color: "var(--text-primary)" }}>
                Module activ&eacute; !
              </h3>
              <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
                {moduleName} est maintenant disponible. Rechargement...
              </p>
            </>
          ) : (
            <>
              <div
                className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4"
                style={{
                  background: "linear-gradient(135deg, var(--button-primary), #8b5cf6)",
                }}
              >
                <Lock size={28} className="text-white" />
              </div>

              <div className="flex items-center justify-center gap-2 mb-2">
                <Sparkles size={16} style={{ color: "#f59e0b" }} />
                <span
                  className="text-xs font-bold uppercase tracking-wider"
                  style={{ color: "#f59e0b" }}
                >
                  Module Premium
                </span>
                <Sparkles size={16} style={{ color: "#f59e0b" }} />
              </div>

              <h3 className="text-lg font-bold mb-2" style={{ color: "var(--text-primary)" }}>
                {moduleName}
              </h3>

              <p className="text-sm mb-6 leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                {description}
              </p>

              {price && (
                <div className="mb-6">
                  <span className="text-3xl font-bold" style={{ color: "var(--text-primary)" }}>
                    {price.toFixed(2)} &euro;
                  </span>
                  <span className="text-sm ml-1" style={{ color: "var(--text-secondary)" }}>
                    / mois
                  </span>
                </div>
              )}

              <button
                onClick={handleActivate}
                disabled={activating}
                className="w-full flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold text-white transition-all hover:scale-105 disabled:opacity-50 disabled:hover:scale-100"
                style={{
                  background: "linear-gradient(135deg, var(--button-primary), #8b5cf6)",
                  boxShadow: "0 4px 15px rgba(99,102,241,0.4)",
                }}
              >
                {activating ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    Activation en cours...
                  </>
                ) : (
                  <>
                    <Sparkles size={16} />
                    Activer le module
                  </>
                )}
              </button>

              <p className="text-xs mt-4" style={{ color: "var(--text-secondary)" }}>
                Annulable &agrave; tout moment depuis les param&egrave;tres
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
