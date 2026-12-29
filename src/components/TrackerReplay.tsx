import { useEffect, useState } from "react";
import type { FingerprintSignal } from "../lib/types";

interface TrackerReplayProps {
  open: boolean;
  onClose: () => void;
  signals: FingerprintSignal[];
  spoofedIds: Set<string>;
  totalBits: number;
  maxBits: number;
  uniqueness: string;
  combinedHash: string;
}

const TRACKERS = [
  { name: "AD_EXCHANGE_RTB", minBits: 12, action: "Cross-site profile linked across Incognito" },
  { name: "ANTIFRAUD_SDK", minBits: 16, action: "Hardware hash matched previous session" },
  { name: "ANALYTICS_BEACON", minBits: 10, action: "Device re-identified post-cookie wipe" },
  { name: "DATA_BROKER_SYNC", minBits: 20, action: "Deterministic identity graph collision" },
];

export function TrackerReplay({
  open,
  onClose,
  signals,
  spoofedIds,
  totalBits,
  maxBits,
  uniqueness,
  combinedHash,
}: TrackerReplayProps) {
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!open) {
      setStep(0);
      return;
    }
    const timers = [
      setTimeout(() => setStep(1), 220),
      setTimeout(() => setStep(2), 620),
      setTimeout(() => setStep(3), 1080),
      setTimeout(() => setStep(4), 1520),
    ];
    return () => timers.forEach(clearTimeout);
  }, [open]);

  if (!open) return null;

  const exposed = signals.filter((s) => !spoofedIds.has(s.id));
  const eliminatedPct = maxBits > 0 ? Math.round(((maxBits - totalBits) / maxBits) * 100) : 0;
  const maxPool = Math.pow(2, maxBits);
  const baselineUniqueness =
    maxPool >= 1e9
      ? `1 in ${(maxPool / 1e9).toFixed(1)}B`
      : maxPool >= 1e6
      ? `1 in ${(maxPool / 1e6).toFixed(1)}M`
      : `1 in ${Math.round(maxPool).toLocaleString()}`;

  return (
    <div data-surface="dark" className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl border border-slate-200/15 bg-[#070d14]/95 p-6 font-mono text-slate-200 shadow-2xl rounded-none"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200/10 pb-4">
          <div className="flex items-center gap-3">
            <span className="inline-block h-2 w-2 bg-amber-500" />
            <span className="text-xs tracking-[0.22em] text-slate-100">
              THREAT REPLAY · {combinedHash.slice(0, 12)}
            </span>
          </div>
          <button
            onClick={onClose}
            className="border border-slate-200/20 px-2.5 py-1 text-[10px] tracking-[0.2em] text-slate-400 hover:border-amber-500 hover:text-amber-400 transition rounded-none cursor-pointer"
          >
            ESC
          </button>
        </div>

        {/* Before vs After Diff */}
        <div className="mt-5 grid grid-cols-3 border border-slate-200/10 divide-x divide-slate-200/10">
          <div className="p-3.5">
            <div className="text-[10px] tracking-[0.18em] text-slate-500">BASELINE</div>
            <div className="mt-1 text-lg font-semibold text-slate-300">{baselineUniqueness}</div>
            <div className="text-[10px] text-slate-500">{maxBits.toFixed(1)} bits raw</div>
          </div>
          <div className="p-3.5">
            <div className="text-[10px] tracking-[0.18em] text-amber-500/80">CURRENT</div>
            <div className="mt-1 text-lg font-semibold text-white">{uniqueness}</div>
            <div className="text-[10px] text-amber-400/80">{totalBits.toFixed(1)} bits active</div>
          </div>
          <div className="p-3.5">
            <div className="text-[10px] tracking-[0.18em] text-slate-500">MITIGATED</div>
            <div className="mt-1 text-lg font-semibold text-emerald-400">{eliminatedPct}%</div>
            <div className="text-[10px] text-slate-500">
              {spoofedIds.size} / {signals.length} masked
            </div>
          </div>
        </div>

        {/* Simulated Tracker Probes */}
        <div className="mt-5 space-y-2">
          <div className="text-[10px] tracking-[0.2em] text-slate-500 mb-2">
            CROSS-SITE LINKABILITY PROBE
          </div>
          {TRACKERS.map((t, i) => {
            const visible = step > i;
            const linked = totalBits >= t.minBits;
            return (
              <div
                key={t.name}
                className={`flex items-center justify-between border px-3 py-2.5 text-[11px] transition-all duration-300 rounded-none ${
                  !visible
                    ? "opacity-15 border-slate-200/5"
                    : linked
                    ? "opacity-100 border-amber-500/35 bg-amber-500/[0.06]"
                    : "opacity-100 border-emerald-500/25 bg-emerald-500/[0.04]"
                }`}
              >
                <div>
                  <span className="text-slate-200 font-semibold">{t.name}</span>
                  <span className="ml-3 text-slate-400">
                    {linked ? t.action : "Insufficient entropy — probe failed"}
                  </span>
                </div>
                <span
                  className={`text-[10px] tracking-[0.15em] ${
                    linked ? "text-amber-400" : "text-emerald-400"
                  }`}
                >
                  {visible ? (linked ? "TRACKED" : "BLOCKED") : "..."}
                </span>
              </div>
            );
          })}
        </div>

        {/* Exposed Vector Summary */}
        <div className="mt-5 border-t border-slate-200/10 pt-3 flex items-center justify-between text-[10px] text-slate-500">
          <span>
            {exposed.length > 0
              ? `LEAKING: ${exposed.slice(0, 4).map((e) => e.category.toUpperCase()).join(" · ")}`
              : "ALL VECTORS MASKED — ZERO LEAKAGE"}
          </span>
          <span className="text-slate-400">NO DATA SENT</span>
        </div>
      </div>
    </div>
  );
}
