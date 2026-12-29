import { useEffect, useMemo, useRef, useState } from "react";
import { Download, RotateCw, Eye, EyeOff, Volume2, VolumeX, Zap, Image as ImageIcon } from "lucide-react";
import { collectAllSignals } from "./lib/collectors";
import { exposureLabel, formatUniqueness, sha256 } from "./lib/entropy";
import { soundEngine } from "./lib/audio";
import { exportIdentityCard } from "./lib/exportCard";
import { TrackerReplay } from "./components/TrackerReplay";
import { Activity } from "lucide-react";
import type { BehavioralMetrics, FingerprintSignal } from "./lib/types";
import { IdentitySigil } from "./components/IdentitySigil";
import { StormShader, type SceneId } from "./components/StormShader";

export default function App() {
  const [signals, setSignals] = useState<FingerprintSignal[]>([]);
  const [spoofedIds, setSpoofedIds] = useState<Set<string>>(new Set());
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [combinedHash, setCombinedHash] = useState("--------");
  const [replayOpen, setReplayOpen] = useState(false);
  const [scene, setScene] = useState<SceneId>(0);
  const [audioOn, setAudioOn] = useState(false);
  const [bootProgress, setBootProgress] = useState(0);
  const [shockwaveKey, setShockwaveKey] = useState(0);
  const [ticker, setTicker] = useState("INITIALIZING PROBES…");
  const [metrics, setMetrics] = useState<BehavioralMetrics>({
    sampleCount: 0,
    avgVelocity: 0,
    jitterScore: 0,
    scrollEvents: 0,
    points: [],
  });

  const lastPos = useRef<{ x: number; y: number; t: number; v: number } | null>(null);

  const runScan = async () => {
    setBootProgress(0);
    setSpoofedIds(new Set());
    setTicker("PROBING HARDWARE & GRAPHICS…");

    const collected = await collectAllSignals();
    setSignals(collected);
    if (collected.length) setSelectedId(collected[0].id);

    const full = await sha256(collected.map((s) => s.hash).join("|"));
    setCombinedHash(full.slice(0, 16));

    // Smooth cinematic boot lock-on (~1.6s)
    const start = performance.now();
    const duration = 1600;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      setBootProgress(p);
      const lockedIdx = Math.min(
        collected.length - 1,
        Math.floor(p * collected.length)
      );
      if (collected[lockedIdx]) {
        setTicker(
          p < 1
            ? `LOCKED 0${lockedIdx + 1} · ${collected[lockedIdx].category.toUpperCase()}`
            : `ALL ${collected.length} VECTORS LOCKED`
        );
      }
      if (p < 1) requestAnimationFrame(tick);
      else setShockwaveKey((k) => k + 1);
    };
    requestAnimationFrame(tick);
  };

  useEffect(() => {
    runScan();
  }, []);

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      const now = performance.now();
      const prev = lastPos.current;
      if (prev && now - prev.t > 18) {
        const dt = now - prev.t;
        const dist = Math.hypot(e.clientX - prev.x, e.clientY - prev.y);
        const v = dist / dt;
        const jitter = Math.abs(v - prev.v);

        const normX = (e.clientX / Math.max(window.innerWidth, 1)) * 600;
        const normY = (e.clientY / Math.max(window.innerHeight, 1)) * 140;

        setMetrics((m) => {
          const count = m.sampleCount + 1;
          return {
            ...m,
            sampleCount: count,
            avgVelocity: (m.avgVelocity * m.sampleCount + v) / count,
            jitterScore: (m.jitterScore * m.sampleCount + jitter) / count,
            points: [...m.points.slice(-40), { x: normX, y: normY, v }],
          };
        });
        lastPos.current = { x: e.clientX, y: e.clientY, t: now, v };
      } else if (!prev) {
        lastPos.current = { x: e.clientX, y: e.clientY, t: now, v: 0 };
      }
    };

    window.addEventListener("mousemove", onMove, { passive: true });
    return () => window.removeEventListener("mousemove", onMove);
  }, []);

  const totalBits = useMemo(
    () =>
      signals.reduce(
        (acc, s) => (spoofedIds.has(s.id) ? acc : acc + s.entropyBits),
        0
      ),
    [signals, spoofedIds]
  );

  useEffect(() => {
    soundEngine.updateTension(totalBits);
  }, [totalBits]);

  const triggerGoDark = () => {
    if (!signals.length) return;
    if (spoofedIds.size === signals.length) {
      // Restore all
      setSpoofedIds(new Set());
      setShockwaveKey((k) => k + 1);
      setTicker("VECTORS RESTORED · EXPOSURE LIVE");
      soundEngine.playLockTick(4);
      return;
    }

    // Sequential chain-reaction collapse
    setTicker("INITIATING COUNTERMEASURE CASCADE…");
    signals.forEach((sig, i) => {
      setTimeout(() => {
        setSpoofedIds((prev) => {
          const next = new Set(prev);
          next.add(sig.id);
          return next;
        });
        setShockwaveKey((k) => k + 1);
        soundEngine.playSpoofDrop(i === signals.length - 1);
        if (i === signals.length - 1) {
          setTicker("DARK MODE ENGAGED · 1 IN 1");
        }
      }, i * 110);
    });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        e.preventDefault();
        triggerGoDark();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [signals, spoofedIds]);

  const toggleAudio = async () => {
    const active = await soundEngine.toggle(totalBits);
    setAudioOn(active);
    if (active) soundEngine.playLockTick(2);
  };

  const toggleSpoof = (id: string) => {
    setSpoofedIds((prev) => {
      const next = new Set(prev);
      const willSpoof = !next.has(id);
      if (willSpoof) {
        next.add(id);
        soundEngine.playSpoofDrop(false);
      } else {
        next.delete(id);
        soundEngine.playLockTick(3);
      }
      setShockwaveKey((k) => k + 1);
      return next;
    });
  };

  const selectedSignal = signals.find((s) => s.id === selectedId) || null;
  const maxBits = useMemo(() => signals.reduce((sum, s) => sum + s.entropyBits, 0), [signals]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setReplayOpen(false);
      if (e.key === "ArrowRight") setScene((s) => ((s + 1) % 3) as SceneId);
      if (e.key === "ArrowLeft") setScene((s) => ((s + 2) % 3) as SceneId);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const uniqueness = formatUniqueness(totalBits);
  const status = exposureLabel(totalBits);
  const allDark = signals.length > 0 && spoofedIds.size === signals.length;

  const handleExportPoster = () => {
    const canvas = document.querySelector("canvas");
    exportIdentityCard({
      sourceCanvas: canvas,
      uniqueness,
      totalBits,
      statusLabel: status.label,
      combinedHash,
      spoofedCount: spoofedIds.size,
      totalCount: signals.length,
      scene,
    });
  };

  const exportReport = () => {
    const payload = {
      timestamp: new Date().toISOString(),
      entropyBits: Number(totalBits.toFixed(2)),
      uniqueness,
      combinedHash,
      spoofedSignals: Array.from(spoofedIds),
      signals,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `entropymirror-${combinedHash}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div data-scene={scene} className="relative h-screen w-screen overflow-hidden bg-[#030407] text-zinc-100 select-none">
      <StormShader intensity={Math.min(1, totalBits / 28)} scene={scene} />
      <IdentitySigil
        signals={signals}
        spoofedIds={spoofedIds}
        selectedId={selectedId}
        metrics={metrics}
        bootProgress={bootProgress}
        shockwaveKey={shockwaveKey}
        onSelect={(id) => setSelectedId(id)}
      />

      {/* Top Floating Bar */}
      <header className="relative z-10 flex items-center justify-between px-6 pt-5 pointer-events-none">
        <div className="pointer-events-auto flex items-center gap-3">
          <span className={`h-2 w-2 rounded-none ${allDark ? "bg-emerald-400" : "bg-amber-400 animate-pulse"}`} />
          <h1 className="text-sm font-bold tracking-[0.28em] uppercase text-white">
            EntropyMirror
          </h1>
          <span className="hidden sm:inline text-[10px] font-mono text-zinc-500 border border-zinc-800 px-2 py-0.5 rounded-none">
            {combinedHash}
          </span>
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          <button
            onClick={toggleAudio}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-mono rounded-none border backdrop-blur-md transition-colors cursor-pointer ${
              audioOn
                ? "border-amber-400/60 bg-cyan-950/40 text-cyan-200"
                : "border-white/10 bg-black/40 text-zinc-400 hover:border-white/30"
            }`}
          >
            {audioOn ? <Volume2 className="w-3 h-3" /> : <VolumeX className="w-3 h-3" />}
            {audioOn ? "DRONE ON" : "SOUND"}
          </button>

          <button
            onClick={triggerGoDark}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 text-[11px] font-mono rounded-none border backdrop-blur-md transition-all cursor-pointer ${
              allDark
                ? "border-emerald-400/60 bg-emerald-500/20 text-emerald-200"
                : "border-amber-400/50 bg-amber-500/10 text-amber-200 hover:bg-amber-500/20"
            }`}
          >
            <Zap className="w-3 h-3" />
            {allDark ? "RESTORE ALL" : "GO DARK"}
          </button>

          <button
            onClick={runScan}
            className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-mono rounded-none border border-white/10 bg-black/40 backdrop-blur-md hover:border-amber-400/50 transition-colors cursor-pointer"
          >
            <RotateCw className="w-3 h-3" />
            RESCAN
          </button>

          <button
            onClick={() => setReplayOpen(true)}
            className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-mono rounded-none border border-white/10 bg-black/40 backdrop-blur-md hover:border-amber-400/50 transition-colors cursor-pointer"
          >
            <Activity className="w-3 h-3" />
            SIMULATE
          </button>

          <button
            onClick={handleExportPoster}
            className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-mono rounded-none border border-white/10 bg-black/40 backdrop-blur-md hover:border-amber-400/50 transition-colors cursor-pointer"
          >
            <ImageIcon className="w-3 h-3" />
            POSTER
          </button>

          <button
            onClick={exportReport}
            className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-mono rounded-none border border-white/10 bg-black/40 backdrop-blur-md hover:border-amber-400/50 transition-colors cursor-pointer"
          >
            <Download className="w-3 h-3" />
            JSON
          </button>
        </div>
      </header>

      {/* Top-Right Boot Ticker */}
      <div className="pointer-events-none fixed right-6 top-16 z-10 text-[10px] font-mono tracking-[0.22em] text-amber-400/65">
        {ticker}
      </div>

      {/* Centered Floating Identity Readout */}
      <div className="pointer-events-none fixed inset-0 z-10 flex flex-col items-center justify-center text-center">
        <div className="text-[10px] font-mono tracking-[0.35em] text-amber-300/70 uppercase mb-1">
          {status.label}
        </div>
        <div className="text-5xl sm:text-7xl font-bold tracking-tight text-white drop-shadow-[0_0_24px_rgba(34,211,238,0.28)]">
          {uniqueness}
        </div>
        <div className="mt-2 font-mono text-xs text-zinc-400">
          {totalBits.toFixed(1)} bits · {metrics.jitterScore.toFixed(2)} jitter · PRESS SPACE
        </div>
      </div>

      {/* Left Orbital Vector Pills */}
      <aside className="fixed left-6 top-1/2 -translate-y-1/2 z-10 hidden md:flex flex-col gap-2">
        {signals.map((sig, i) => {
          const spoofed = spoofedIds.has(sig.id);
          const active = selectedId === sig.id;
          return (
            <button
              key={sig.id}
              onClick={() => setSelectedId(sig.id)}
              className={`group flex items-center gap-3 px-3 py-1.5 rounded-none text-left font-mono text-[11px] border backdrop-blur-md transition-all cursor-pointer ${
                active
                  ? "border-amber-400/60 bg-cyan-950/30 text-white"
                  : "border-white/[0.06] bg-transparent text-zinc-500 hover:text-zinc-200 hover:border-white/20"
              } ${spoofed ? "opacity-45 line-through" : ""}`}
            >
              <span className="text-[10px] text-zinc-500">0{i + 1}</span>
              <span className="uppercase tracking-wider">{sig.category}</span>
              <span className={spoofed ? "text-zinc-600" : "text-amber-300"}>
                {spoofed ? "0.0b" : `+${sig.entropyBits.toFixed(1)}b`}
              </span>
            </button>
          );
        })}
      </aside>

      {/* Bottom Floating Inspector Strip */}
      {selectedSignal && (
        <footer className="fixed bottom-6 left-1/2 -translate-x-1/2 z-10 w-[min(92vw,720px)]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-5 py-3.5 rounded-none border border-white/[0.08] bg-black/45 backdrop-blur-2xl">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-white">
                  {selectedSignal.label}
                </span>
                <span className="text-[10px] font-mono text-amber-400">
                  #{selectedSignal.hash}
                </span>
              </div>
              <div className="text-[11px] font-mono text-zinc-400 truncate mt-0.5">
                {spoofedIds.has(selectedSignal.id)
                  ? "Signal masked / spoofed — zero entropy leaked."
                  : selectedSignal.rawValue}
              </div>
            </div>

            <button
              onClick={() => toggleSpoof(selectedSignal.id)}
              className={`shrink-0 flex items-center gap-1.5 px-4 py-2 rounded-none text-xs font-mono border transition-all cursor-pointer ${
                spoofedIds.has(selectedSignal.id)
                  ? "border-emerald-400/50 bg-emerald-500/15 text-emerald-300"
                  : "border-amber-400/40 bg-cyan-500/10 text-cyan-200 hover:bg-cyan-500/20"
              }`}
            >
              {spoofedIds.has(selectedSignal.id) ? (
                <>
                  <Eye className="w-3.5 h-3.5" /> RESTORE
                </>
              ) : (
                <>
                  <EyeOff className="w-3.5 h-3.5" /> MASK VECTOR
                </>
              )}
            </button>
          </div>
        </footer>
      )}
          <TrackerReplay
        open={replayOpen}
        onClose={() => setReplayOpen(false)}
        signals={signals}
        spoofedIds={spoofedIds}
        totalBits={totalBits}
        maxBits={maxBits}
        uniqueness={uniqueness}
        combinedHash={combinedHash}
      />
      {/* Scene Sector Selector */}
      <div className="fixed bottom-4 right-6 z-20 flex items-center gap-1 border border-white/10 bg-black/40 backdrop-blur-md p-1 font-mono text-[10px] tracking-wider">
        {(["01 RIDGE", "02 SHORE", "03 DUSK"] as const).map((label, idx) => (
          <button
            key={label}
            onClick={() => setScene(idx as SceneId)}
            className={`px-2.5 py-1 transition-colors cursor-pointer ${
              scene === idx
                ? "bg-amber-500/15 border border-amber-400/70 text-amber-200"
                : "border border-transparent text-zinc-400 hover:text-zinc-100"
            }`}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
