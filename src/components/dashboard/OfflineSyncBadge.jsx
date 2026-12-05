import { useEffect, useState } from "react";
import { CloudOff, RefreshCw } from "lucide-react";
import { getPendingSales } from "../../utils/offlineQueue";

export default function OfflineSyncBadge({
  isOnline: propIsOnline,
  compact = false,
}) {
  const [browserOnline, setBrowserOnline] = useState(() =>
    typeof navigator === "undefined" ? true : navigator.onLine
  );
  const [pendingCount, setPendingCount] = useState(0);

  const isOnline = propIsOnline !== undefined ? propIsOnline : browserOnline;

  useEffect(() => {
    if (typeof window === "undefined") return;

    const handleOnline = () => setBrowserOnline(true);
    const handleOffline = () => setBrowserOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  useEffect(() => {
    let isMounted = true;

    async function refreshPendingCount() {
      if (typeof indexedDB === "undefined") return;
      try {
        const pending = await getPendingSales();
        if (isMounted && Array.isArray(pending)) {
          setPendingCount(pending.length);
        }
      } catch {
        // Ignoré si IndexedDB est indisponible
      }
    }

    refreshPendingCount();

    if (typeof window !== "undefined") {
      window.addEventListener("vendix:offline-queue-updated", refreshPendingCount);
      window.addEventListener("online", refreshPendingCount);
    }

    return () => {
      isMounted = false;
      if (typeof window !== "undefined") {
        window.removeEventListener("vendix:offline-queue-updated", refreshPendingCount);
        window.removeEventListener("online", refreshPendingCount);
      }
    };
  }, []);

  if (compact) {
    const hasAlert = !isOnline || pendingCount > 0;
    const label = !isOnline
      ? `Hors-ligne${pendingCount > 0 ? ` (${pendingCount} en attente)` : ""}`
      : pendingCount > 0
      ? `${pendingCount} vente(s) en attente de synchronisation`
      : "En ligne et synchronisé";

    return (
      <div className="flex justify-center" title={label} aria-label={label}>
        <span className="relative flex h-3 w-3">
          <span
            className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
              hasAlert ? "bg-amber-400" : "bg-emerald-400"
            }`}
          />
          <span
            className={`relative inline-flex rounded-full h-3 w-3 ${
              hasAlert ? "bg-amber-500" : "bg-emerald-500"
            }`}
          />
        </span>
      </div>
    );
  }

  if (isOnline && pendingCount === 0) {
    return null;
  }

  if (!isOnline) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-900 shadow-2xs"
      >
        <CloudOff size={13} aria-hidden="true" />
        <span>
          Hors-ligne{pendingCount > 0 ? ` • ${pendingCount} en attente` : ""}
        </span>
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-blue-900 shadow-2xs"
    >
      <RefreshCw size={12} className="animate-spin" aria-hidden="true" />
      <span>
        {pendingCount} vente{pendingCount > 1 ? "s" : ""} à synchroniser
      </span>
    </div>
  );
}
