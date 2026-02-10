"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { X, Camera, Loader2 } from "lucide-react";

interface BarcodeScannerProps {
  open: boolean;
  onClose: () => void;
  onScan: (barcode: string) => void;
}

function playBeep() {
  try {
    const ctx = new AudioContext();
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.connect(gain);
    gain.connect(ctx.destination);
    oscillator.frequency.value = 1200;
    oscillator.type = "sine";
    gain.gain.value = 0.3;
    oscillator.start();
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);
    oscillator.stop(ctx.currentTime + 0.15);
  } catch {
    // Audio not supported, silently fail
  }
}

export default function BarcodeScanner({ open, onClose, onScan }: BarcodeScannerProps) {
  const scannerRef = useRef<HTMLDivElement>(null);
  const html5QrCodeRef = useRef<unknown>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const hasScannedRef = useRef(false);

  const handleScan = useCallback(
    (decodedText: string) => {
      if (hasScannedRef.current) return;
      hasScannedRef.current = true;
      playBeep();
      onScan(decodedText);
    },
    [onScan]
  );

  useEffect(() => {
    if (!open) {
      hasScannedRef.current = false;
      return;
    }

    let scanner: { clear: () => Promise<void>; stop: () => Promise<void> } | null = null;

    const startScanner = async () => {
      try {
        setLoading(true);
        setError(null);

        const { Html5Qrcode } = await import("html5-qrcode");

        if (!scannerRef.current) return;

        const scannerId = "barcode-scanner-region";
        // Ensure element exists
        if (!document.getElementById(scannerId)) {
          const div = document.createElement("div");
          div.id = scannerId;
          scannerRef.current.appendChild(div);
        }

        const html5QrCode = new Html5Qrcode(scannerId);
        html5QrCodeRef.current = html5QrCode;
        scanner = html5QrCode as unknown as typeof scanner;

        await html5QrCode.start(
          { facingMode: "environment" },
          {
            fps: 10,
            qrbox: { width: 280, height: 150 },
            aspectRatio: 1.5,
          },
          (decodedText: string) => {
            handleScan(decodedText);
            html5QrCode.stop().catch(() => {});
          },
          () => {
            // Scan failure (keep scanning)
          }
        );

        setLoading(false);
      } catch (err) {
        console.error("Scanner error:", err);
        setError("Impossible d'accéder à la caméra. Vérifiez les permissions.");
        setLoading(false);
      }
    };

    // Small delay to let the DOM render
    const timeout = setTimeout(startScanner, 200);

    return () => {
      clearTimeout(timeout);
      if (scanner) {
        scanner.stop().catch(() => {});
        scanner.clear().catch(() => {});
      }
    };
  }, [open, handleScan]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
      <div
        className="w-full max-w-md mx-4 rounded-2xl border shadow-2xl overflow-hidden"
        style={{ backgroundColor: "var(--background-card)", borderColor: "var(--border-color)" }}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between p-4 border-b"
          style={{ borderColor: "var(--border-color)" }}
        >
          <div className="flex items-center gap-2">
            <Camera size={18} style={{ color: "var(--button-primary)" }} />
            <h3 className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>
              Scanner un code-barre
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:opacity-70"
            style={{ color: "var(--text-secondary)" }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Scanner area */}
        <div className="relative bg-black" style={{ minHeight: 300 }}>
          <div ref={scannerRef} className="w-full" />

          {/* Viewfinder overlay */}
          <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
            <div className="relative" style={{ width: 280, height: 150 }}>
              {/* Corners */}
              <div className="absolute top-0 left-0 w-6 h-6 border-t-2 border-l-2 rounded-tl" style={{ borderColor: "var(--button-primary)" }} />
              <div className="absolute top-0 right-0 w-6 h-6 border-t-2 border-r-2 rounded-tr" style={{ borderColor: "var(--button-primary)" }} />
              <div className="absolute bottom-0 left-0 w-6 h-6 border-b-2 border-l-2 rounded-bl" style={{ borderColor: "var(--button-primary)" }} />
              <div className="absolute bottom-0 right-0 w-6 h-6 border-b-2 border-r-2 rounded-br" style={{ borderColor: "var(--button-primary)" }} />

              {/* Scanning line animation */}
              <div
                className="absolute left-2 right-2 h-0.5 animate-pulse"
                style={{
                  backgroundColor: "var(--button-primary)",
                  top: "50%",
                  opacity: 0.6,
                }}
              />
            </div>
          </div>

          {/* Loading state */}
          {loading && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/80">
              <div className="text-center">
                <Loader2 size={32} className="animate-spin mx-auto mb-2 text-white" />
                <p className="text-white text-sm">Activation de la caméra...</p>
              </div>
            </div>
          )}

          {/* Error state */}
          {error && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/80">
              <div className="text-center px-6">
                <Camera size={32} className="mx-auto mb-2 text-red-400" />
                <p className="text-red-400 text-sm">{error}</p>
              </div>
            </div>
          )}
        </div>

        {/* Footer hint */}
        <div className="p-3 text-center">
          <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
            Placez le code-barre dans le cadre. La détection est automatique.
          </p>
        </div>
      </div>
    </div>
  );
}
