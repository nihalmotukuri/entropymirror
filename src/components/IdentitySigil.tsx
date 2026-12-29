import { useEffect, useRef } from "react";
import type { BehavioralMetrics, FingerprintSignal } from "../lib/types";

interface IdentitySigilProps {
  signals: FingerprintSignal[];
  spoofedIds: Set<string>;
  selectedId: string | null;
  metrics: BehavioralMetrics;
  bootProgress: number;
  shockwaveKey: number;
  onSelect: (id: string) => void;
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const easeOutExpo = (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));
const easeOutBack = (t: number) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};

export function IdentitySigil({
  signals,
  spoofedIds,
  selectedId,
  metrics,
  bootProgress,
  shockwaveKey,
  onSelect,
}: IdentitySigilProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef({ x: 0, y: 0 });
  const targetRef = useRef({ x: 0, y: 0 });
  const pulseRef = useRef(0);

  useEffect(() => {
    targetRef.current = {
      x: metrics.points.length ? metrics.points[metrics.points.length - 1].x / 600 - 0.5 : 0,
      y: metrics.points.length ? metrics.points[metrics.points.length - 1].y / 140 - 0.5 : 0,
    };
  }, [metrics]);

  useEffect(() => {
    if (shockwaveKey > 0) pulseRef.current = 1;
  }, [shockwaveKey]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const draw = () => {
      pointerRef.current.x += (targetRef.current.x - pointerRef.current.x) * 0.04;
      pointerRef.current.y += (targetRef.current.y - pointerRef.current.y) * 0.04;
      pulseRef.current *= 0.92;

      const w = window.innerWidth;
      const h = window.innerHeight;
      const cx = w / 2 + pointerRef.current.x * 16;
      const cy = h * 0.45 + pointerRef.current.y * 10;
      const horizonY = h * 0.74;

      const p = clamp01(bootProgress);
      // Stage 1: Horizon slices outward from center (0.00 -> 0.35)
      const horizonP = easeOutExpo(clamp01(p / 0.35));
      // Stage 2: Brackets start WIDE and slam inward with overshoot lock-on (0.20 -> 0.72)
      const bracketP = clamp01((p - 0.2) / 0.52);
      const bracketSnap = easeOutBack(bracketP);
      const bracketAlpha = clamp01((p - 0.18) / 0.2);

      // Brief flare on the horizon when brackets lock in
      const lockFlash = p > 0.55 && p < 0.85 ? Math.sin(((p - 0.55) / 0.3) * Math.PI) : 0;

      ctx.clearRect(0, 0, w, h);

      // Horizon line slicing outward from center
      const halfSpan = (w / 2) * horizonP;
      ctx.strokeStyle =
        lockFlash > 0
          ? `rgba(251, 191, 36, ${0.12 + lockFlash * 0.45})`
          : "rgba(226, 232, 240, 0.09)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(w / 2 - halfSpan, horizonY);
      ctx.lineTo(w / 2 + halfSpan, horizonY);
      ctx.stroke();

      // Framing brackets slamming IN from wide overshoot to tight lock
      if (bracketAlpha > 0.01) {
        const targetW = Math.min(w * 0.54, 680);
        const targetH = Math.min(h * 0.28, 220);
        const spreadFactor = 1.42 - 0.42 * bracketSnap;
        const bw = targetW * spreadFactor;
        const bh = targetH * spreadFactor;
        const corner = 16;

        const isFlashing = pulseRef.current > 0.05 || lockFlash > 0.25;
        ctx.strokeStyle = isFlashing
          ? `rgba(251, 191, 36, ${Math.min(1, (0.35 + pulseRef.current * 0.65 + lockFlash * 0.5) * bracketAlpha)})`
          : `rgba(226, 232, 240, ${0.24 * bracketAlpha})`;
        ctx.lineWidth = isFlashing ? 1.5 : 1;

        const x0 = cx - bw / 2;
        const y0 = cy - bh / 2;
        const x1 = cx + bw / 2;
        const y1 = cy + bh / 2;

        ctx.beginPath();
        ctx.moveTo(x0, y0 + corner); ctx.lineTo(x0, y0); ctx.lineTo(x0 + corner, y0);
        ctx.moveTo(x1 - corner, y0); ctx.lineTo(x1, y0); ctx.lineTo(x1, y0 + corner);
        ctx.moveTo(x0, y1 - corner); ctx.lineTo(x0, y1); ctx.lineTo(x0 + corner, y1);
        ctx.moveTo(x1 - corner, y1); ctx.lineTo(x1, y1); ctx.lineTo(x1, y1 - corner);
        ctx.stroke();

        // Micro crosshair ticks on the outer bracket edges during lock-on
        if (p < 0.92) {
          ctx.strokeStyle = `rgba(251, 191, 36, ${(1 - p) * 0.45 * bracketAlpha})`;
          ctx.beginPath();
          ctx.moveTo(x0 - 12, cy); ctx.lineTo(x0 - 4, cy);
          ctx.moveTo(x1 + 4, cy); ctx.lineTo(x1 + 12, cy);
          ctx.stroke();
        }
      }

      // Monolithic vector bars: sequential domino ignition
      const total = signals.length;
      if (total > 0) {
        const span = Math.min(w * 0.48, 560);
        const startX = cx - span / 2;
        const stepX = total > 1 ? span / (total - 1) : 0;

        // Baseline micro-ticks fade in with horizon
        ctx.strokeStyle = `rgba(226, 232, 240, ${0.12 * horizonP})`;
        for (let t = 0; t <= 28; t++) {
          const tx = startX + (span * t) / 28;
          ctx.beginPath();
          ctx.moveTo(tx, horizonY);
          ctx.lineTo(tx, horizonY + (t % 4 === 0 ? 5 : 2));
          ctx.stroke();
        }

        signals.forEach((sig, i) => {
          const spoofed = spoofedIds.has(sig.id);
          const isSelected = selectedId === sig.id;
          const bx = startX + i * stepX;

          // Staggered start for each bar (0.38 -> 1.0)
          const delay = 0.38 + (i / Math.max(total - 1, 1)) * 0.32;
          const barP = easeOutExpo(clamp01((p - delay) / 0.28));
          const igniting = barP > 0.05 && barP < 0.85;

          const targetH = spoofed ? 5 : 16 + sig.entropyBits * 6.8;
          const barH = targetH * barP;

          if (barP > 0.01) {
            if ((isSelected && !spoofed) || igniting) {
              const refl = ctx.createLinearGradient(bx, horizonY, bx, horizonY + 56);
              refl.addColorStop(0, igniting ? "rgba(255, 248, 220, 0.45)" : "rgba(245, 158, 11, 0.45)");
              refl.addColorStop(1, "rgba(245, 158, 11, 0)");
              ctx.fillStyle = refl;
              ctx.fillRect(bx - 1.5, horizonY, 3, 56 * barP);

              ctx.shadowColor = "rgba(245, 158, 11, 0.65)";
              ctx.shadowBlur = igniting ? 14 : 10;
              ctx.strokeStyle = igniting ? "#fffbeb" : "#f59e0b";
              ctx.lineWidth = isSelected ? 2 : 1.5;
            } else {
              ctx.shadowBlur = 0;
              ctx.strokeStyle = spoofed
                ? "rgba(226, 232, 240, 0.14)"
                : "rgba(226, 232, 240, 0.36)";
              ctx.lineWidth = 1;
            }

            ctx.beginPath();
            ctx.moveTo(bx, horizonY);
            ctx.lineTo(bx, horizonY - barH);
            ctx.stroke();
            ctx.shadowBlur = 0;

            if ((isSelected && !spoofed) || igniting) {
              ctx.fillStyle = "#fffbeb";
              ctx.fillRect(bx - 2, horizonY - barH - 2, 4, 4);
            }
          }

          // Minimal index label fades in as bar ignites
          if (barP > 0.2) {
            ctx.fillStyle = isSelected
              ? `rgba(251, 191, 36, ${0.9 * barP})`
              : `rgba(226, 232, 240, ${0.28 * barP})`;
            ctx.font = "500 9px ui-monospace, SFMono-Regular, monospace";
            ctx.textAlign = "center";
            ctx.fillText(`0${i + 1}`, bx, horizonY + 18);
          }
        });
      }

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, [signals, spoofedIds, selectedId, bootProgress]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const w = window.innerWidth;
    const span = Math.min(w * 0.48, 560);
    const startX = w / 2 - span / 2;
    const norm = (e.clientX - startX) / span;
    if (norm >= -0.05 && norm <= 1.05 && signals.length > 0) {
      const idx = Math.max(0, Math.min(signals.length - 1, Math.round(norm * (signals.length - 1))));
      onSelect(signals[idx].id);
    }
  };

  return (
    <canvas
      ref={canvasRef}
      onClick={handleCanvasClick}
      className="fixed inset-0 z-[1] cursor-crosshair"
    />
  );
}
