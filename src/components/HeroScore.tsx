import { ShieldAlert, ShieldCheck, Fingerprint } from "lucide-react";
import { exposureLabel, formatUniqueness } from "../lib/entropy";

interface HeroScoreProps {
  totalBits: number;
  combinedHash: string;
  spoofedCount: number;
  onRescan: () => void;
}

export function HeroScore({ totalBits, combinedHash, spoofedCount, onRescan }: HeroScoreProps) {
  const pct = Math.min(100, Math.round((totalBits / 32) * 100));
  const status = exposureLabel(totalBits);
  const uniqueness = formatUniqueness(totalBits);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 border border-zinc-800 bg-zinc-950/90">
      <div className="lg:col-span-5 p-6 border-b lg:border-b-0 lg:border-r border-zinc-800 flex flex-col justify-between gap-4">
        <div className="flex items-center justify-between text-xs font-mono tracking-widest text-zinc-400">
          <span>ENTROPY SCORE</span>
          {totalBits >= 16 ? (
            <ShieldAlert className="w-4 h-4 text-red-500" />
          ) : (
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
          )}
        </div>

        <div className="flex items-baseline gap-2">
          <span className={`text-6xl font-bold font-mono tracking-tight ${status.color}`}>
            {totalBits.toFixed(1)}
          </span>
          <span className="text-zinc-500 font-mono text-sm">/ 32 BITS</span>
        </div>

        <div className="space-y-2">
          <div className="h-2 w-full bg-zinc-900 overflow-hidden">
            <div
              className="h-full bg-red-500 transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-xs font-mono">
            <span className={status.color}>{status.label}</span>
            <span className="text-zinc-500">
              {spoofedCount > 0 ? `${spoofedCount} SPOOFED` : "LIVE LEAK"}
            </span>
          </div>
        </div>
      </div>

      <div className="lg:col-span-7 p-6 flex flex-col justify-between gap-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-mono tracking-widest text-zinc-400">
            <Fingerprint className="w-4 h-4 text-red-500" />
            <span>ESTIMATED UNIQUENESS</span>
          </div>
          <button
            onClick={onRescan}
            className="px-3 py-1.5 text-xs font-mono border border-zinc-700 hover:border-zinc-400 hover:bg-zinc-900 transition-colors cursor-pointer"
          >
            RESCAN
          </button>
        </div>

        <div>
          <div className="text-4xl sm:text-5xl font-bold tracking-tight text-white">
            {uniqueness}
          </div>
          <p className="text-sm text-zinc-400 mt-2 font-mono">
            browsers share this exact hardware, graphics, and font signature.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-zinc-800/80 text-xs font-mono text-zinc-500">
          <span>SHA-256: {combinedHash}</span>
          <span>100% CLIENT-SIDE · ZERO TELEMETRY</span>
        </div>
      </div>
    </div>
  );
}
