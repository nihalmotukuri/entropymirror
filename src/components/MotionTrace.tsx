import { Activity } from "lucide-react";
import type { BehavioralMetrics } from "../lib/types";

interface MotionTraceProps {
  metrics: BehavioralMetrics;
}

export function MotionTrace({ metrics }: MotionTraceProps) {
  const pathData = metrics.points
    .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(" ");

  return (
    <div className="border border-zinc-800 bg-zinc-950/90 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4 text-xs font-mono text-zinc-400">
        <div className="flex items-center gap-2 tracking-widest">
          <Activity className="w-4 h-4 text-red-500" />
          <span>BEHAVIORAL BIOMETRICS (MOVE MOUSE ANYWHERE)</span>
        </div>
        <div className="flex gap-4 text-zinc-500">
          <span>SAMPLES: {metrics.sampleCount}</span>
          <span>VELOCITY: {metrics.avgVelocity.toFixed(1)} px/ms</span>
          <span>JITTER: {metrics.jitterScore.toFixed(2)}</span>
        </div>
      </div>

      <div className="h-36 w-full bg-[#09090b] border border-zinc-800/80 relative overflow-hidden">
        <svg viewBox="0 0 600 140" className="w-full h-full" preserveAspectRatio="none">
          {pathData && (
            <path
              d={pathData}
              fill="none"
              stroke="#ef4444"
              strokeWidth="1.5"
              strokeOpacity="0.85"
            />
          )}
        </svg>
        {metrics.sampleCount === 0 && (
          <div className="absolute inset-0 flex items-center justify-center text-xs font-mono text-zinc-600">
            Waiting for pointer velocity &amp; jitter signature…
          </div>
        )}
      </div>
    </div>
  );
}
