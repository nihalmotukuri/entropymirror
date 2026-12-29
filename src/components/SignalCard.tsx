import type { FingerprintSignal } from "../lib/types";

interface SignalCardProps {
  signal: FingerprintSignal;
  spoofed: boolean;
  onToggle: (id: string) => void;
}

export function SignalCard({ signal, spoofed, onToggle }: SignalCardProps) {
  const badgeColor =
    signal.severity === "high"
      ? "border-red-500/60 text-red-400"
      : signal.severity === "medium"
      ? "border-orange-500/60 text-orange-400"
      : "border-zinc-700 text-zinc-400";

  return (
    <button
      onClick={() => onToggle(signal.id)}
      className={`text-left border p-4 transition-all cursor-pointer flex flex-col justify-between gap-3 ${
        spoofed
          ? "border-emerald-500/40 bg-emerald-950/10 opacity-75"
          : "border-zinc-800 bg-zinc-950/90 hover:border-zinc-600"
      }`}
    >
      <div className="flex items-start justify-between gap-2 w-full">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-widest text-zinc-500">
            {signal.category}
          </div>
          <div className={`text-base font-semibold mt-0.5 ${spoofed ? "line-through text-zinc-500" : "text-zinc-100"}`}>
            {signal.label}
          </div>
        </div>
        <span className={`px-2 py-0.5 text-[11px] font-mono border ${spoofed ? "border-emerald-500/50 text-emerald-400" : badgeColor}`}>
          {spoofed ? "SPOOFED" : `+${signal.entropyBits.toFixed(1)}b`}
        </span>
      </div>

      <div className="text-xs font-mono text-zinc-400 break-all bg-zinc-900/70 border border-zinc-800/80 p-2">
        {spoofed ? "randomized / masked" : signal.rawValue}
      </div>

      <div className="flex items-center justify-between text-[11px] font-mono text-zinc-500 pt-1">
        <span>#{signal.hash}</span>
        <span className="text-zinc-400 truncate max-w-[65%]">
          {spoofed ? "Click to restore leak" : signal.spoofHint}
        </span>
      </div>
    </button>
  );
}
