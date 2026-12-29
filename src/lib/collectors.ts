import { sha256 } from "./entropy";
import type { FingerprintSignal } from "./types";

function getCanvasFingerprint(): string {
  try {
    const canvas = document.createElement("canvas");
    canvas.width = 280;
    canvas.height = 60;
    const ctx = canvas.getContext("2d");
    if (!ctx) return "unavailable";

    ctx.textBaseline = "top";
    ctx.font = "14px 'JetBrains Mono', monospace";
    ctx.fillStyle = "#0a0a0a";
    ctx.fillRect(0, 0, 280, 60);
    ctx.fillStyle = "#f97316";
    ctx.fillRect(10, 8, 90, 20);
    ctx.fillStyle = "#22d3ee";
    ctx.fillText("EntropyMirror::0xFF", 14, 12);
    ctx.strokeStyle = "#ef4444";
    ctx.beginPath();
    ctx.arc(220, 30, 18, 0, Math.PI * 1.6);
    ctx.stroke();
    return canvas.toDataURL();
  } catch {
    return "blocked";
  }
}

function getWebGLInfo(): { vendor: string; renderer: string } {
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl") || canvas.getContext("experimental-webgl");
    if (!gl || !(gl instanceof WebGLRenderingContext)) {
      return { vendor: "unavailable", renderer: "unavailable" };
    }
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    if (!ext) {
      return { vendor: "masked", renderer: "masked" };
    }
    return {
      vendor: String(gl.getParameter(ext.UNMASKED_VENDOR_WEBGL) || "unknown"),
      renderer: String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || "unknown"),
    };
  } catch {
    return { vendor: "blocked", renderer: "blocked" };
  }
}

async function getAudioHash(): Promise<string> {
  try {
    const AudioCtx = window.OfflineAudioContext || (window as unknown as { webkitOfflineAudioContext: typeof OfflineAudioContext }).webkitOfflineAudioContext;
    if (!AudioCtx) return "unavailable";

    const ctx = new AudioCtx(1, 44100, 44100);
    const osc = ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(10000, ctx.currentTime);

    const comp = ctx.createDynamicsCompressor();
    comp.threshold.setValueAtTime(-50, ctx.currentTime);
    comp.knee.setValueAtTime(40, ctx.currentTime);
    comp.ratio.setValueAtTime(12, ctx.currentTime);
    comp.attack.setValueAtTime(0, ctx.currentTime);
    comp.release.setValueAtTime(0.25, ctx.currentTime);

    osc.connect(comp);
    comp.connect(ctx.destination);
    osc.start(0);

    const buffer = await ctx.startRendering();
    const slice = buffer.getChannelData(0).slice(4500, 5000);
    const sum = slice.reduce((acc, v) => acc + Math.abs(v), 0);
    return sum.toFixed(10);
  } catch {
    return "blocked";
  }
}

function detectFonts(): string[] {
  const candidates = [
    "JetBrains Mono",
    "Space Grotesk",
    "Fira Code",
    "Cascadia Code",
    "Consolas",
    "Segoe UI",
    "SF Pro Display",
    "Roboto",
    "Ubuntu",
    "Helvetica Neue",
    "Georgia",
    "Courier New",
    "Comic Sans MS",
    "Impact",
  ];
  const baseFonts = ["monospace", "sans-serif", "serif"];
  const testString = "mmmmmmmmmmlli";
  const testSize = "72px";
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) return [];

  const baseWidths = baseFonts.map((f) => {
    ctx.font = `${testSize} ${f}`;
    return ctx.measureText(testString).width;
  });

  return candidates.filter((font) =>
    baseFonts.some((base, idx) => {
      ctx.font = `${testSize} '${font}', ${base}`;
      return ctx.measureText(testString).width !== baseWidths[idx];
    })
  );
}

export async function collectAllSignals(): Promise<FingerprintSignal[]> {
  const canvasRaw = getCanvasFingerprint();
  const webgl = getWebGLInfo();
  const audioRaw = await getAudioHash();
  const fonts = detectFonts();
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "unknown";
  const nav = navigator as Navigator & { deviceMemory?: number };

  const rawSignals: Array<Omit<FingerprintSignal, "hash">> = [
    {
      id: "canvas",
      label: "2D Canvas Pixel Hash",
      category: "graphics",
      rawValue: canvasRaw.startsWith("data:") ? `data:image/png (${canvasRaw.length} bytes)` : canvasRaw,
      entropyBits: canvasRaw.startsWith("data:") ? 6.8 : 0.5,
      severity: "high",
      spoofHint: "Use Firefox ResistFingerprinting or CanvasBlocker.",
    },
    {
      id: "webgl",
      label: "WebGL GPU Renderer",
      category: "graphics",
      rawValue: `${webgl.vendor} · ${webgl.renderer}`,
      entropyBits: webgl.renderer !== "masked" && webgl.renderer !== "unavailable" ? 6.2 : 1.0,
      severity: "high",
      spoofHint: "Disable WebGL or spoof WEBGL_debug_renderer_info.",
    },
    {
      id: "audio",
      label: "AudioContext Signature",
      category: "audio",
      rawValue: audioRaw,
      entropyBits: audioRaw !== "unavailable" && audioRaw !== "blocked" ? 4.4 : 0.4,
      severity: "high",
      spoofHint: "Enable strict audio noise injection (Brave / LibreWolf).",
    },
    {
      id: "fonts",
      label: "Installed Font Matrix",
      category: "fonts",
      rawValue: fonts.length > 0 ? `${fonts.length} probed (${fonts.slice(0, 5).join(", ")}${fonts.length > 5 ? "…" : ""})` : "Base fonts only",
      entropyBits: Math.min(5.2, Number((fonts.length * 0.45).toFixed(1))),
      severity: fonts.length >= 6 ? "medium" : "low",
      spoofHint: "Restrict exposed system fonts to standard web-safe families.",
    },
    {
      id: "display",
      label: "Screen Geometry & DPR",
      category: "hardware",
      rawValue: `${screen.width}×${screen.height} · ${window.devicePixelRatio}x DPR · ${screen.colorDepth}-bit`,
      entropyBits: 3.1,
      severity: "medium",
      spoofHint: "Letterbox browser viewport instead of running full-screen.",
    },
    {
      id: "hardware",
      label: "CPU Threads & RAM Hint",
      category: "hardware",
      rawValue: `${nav.hardwareConcurrency || "?"} cores · ${nav.deviceMemory ? `${nav.deviceMemory}GB` : "hidden"} RAM · ${nav.maxTouchPoints} touch`,
      entropyBits: 2.6,
      severity: "medium",
      spoofHint: "Clamp hardwareConcurrency via browser privacy flags.",
    },
    {
      id: "locale",
      label: "Timezone & Locale",
      category: "locale",
      rawValue: `${tz} · ${(nav.languages || [nav.language]).join(", ")}`,
      entropyBits: 2.2,
      severity: "low",
      spoofHint: "Force UTC timezone and en-US Accept-Language header.",
    },
  ];

  const hashed = await Promise.all(
    rawSignals.map(async (sig) => ({
      ...sig,
      hash: (await sha256(sig.id === "canvas" ? canvasRaw : sig.rawValue)).slice(0, 12),
    }))
  );

  return hashed;
}
