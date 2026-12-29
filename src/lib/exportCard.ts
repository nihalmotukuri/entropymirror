export type CardSceneId = 0 | 1 | 2;

interface CardOptions {
  sourceCanvas: HTMLCanvasElement | null;
  uniqueness: string;
  totalBits: number;
  statusLabel: string;
  combinedHash: string;
  spoofedCount: number;
  totalCount: number;
  scene?: CardSceneId;
}

const SCENE_THEMES: Record<
  CardSceneId,
  {
    name: string;
    stops: [string, string, string, string, string];
    ray: [string, string, string];
    flare: [string, string, string];
    ink: string;
    inkMuted: string;
    inkSubtle: string;
    accent: string;
    barActive: string;
    barExposed: string;
    barMasked: string;
    line: string;
    bracket: string;
    tip: string;
    canvasAlpha: number;
  }
> = {
  // 01 RIDGE
  0: {
    name: "01 RIDGE",
    stops: ["#05090f", "#0d1b26", "#1a2b38", "#070a0d", "#030406"],
    ray: ["rgba(184, 214, 234, 0.22)", "rgba(184, 214, 234, 0.08)", "rgba(184, 214, 234, 0)"],
    flare: ["rgba(255, 130, 45, 0.52)", "rgba(234, 88, 12, 0.2)", "rgba(234, 88, 12, 0)"],
    ink: "#ffffff",
    inkMuted: "rgba(226, 232, 240, 0.6)",
    inkSubtle: "rgba(226, 232, 240, 0.35)",
    accent: "#fbbf24",
    barActive: "#f59e0b",
    barExposed: "rgba(226, 232, 240, 0.42)",
    barMasked: "rgba(226, 232, 240, 0.14)",
    line: "rgba(226, 232, 240, 0.14)",
    bracket: "rgba(226, 232, 240, 0.24)",
    tip: "#fffbeb",
    canvasAlpha: 0.7,
  },
  // 02 SHORE (bright gold sky + dark obsidian ink polarity)
  1: {
    name: "02 SHORE",
    stops: ["#b8a272", "#d8c492", "#e8d5a3", "#4a3c24", "#1b150c"],
    ray: ["rgba(255, 246, 214, 0.38)", "rgba(255, 232, 178, 0.16)", "rgba(255, 232, 178, 0)"],
    flare: ["rgba(255, 214, 120, 0.48)", "rgba(180, 110, 30, 0.18)", "rgba(180, 110, 30, 0)"],
    ink: "#14110c",
    inkMuted: "rgba(20, 17, 12, 0.72)",
    inkSubtle: "rgba(250, 240, 212, 0.68)",
    accent: "#4f2500",
    barActive: "#7c3f00",
    barExposed: "rgba(20, 17, 12, 0.45)",
    barMasked: "rgba(20, 17, 12, 0.16)",
    line: "rgba(20, 17, 12, 0.24)",
    bracket: "rgba(20, 17, 12, 0.32)",
    tip: "#fef3c7",
    canvasAlpha: 0.45,
  },
  // 03 DUSK
  2: {
    name: "03 DUSK",
    stops: ["#121822", "#2c3442", "#c8a978", "#12151a", "#06080b"],
    ray: ["rgba(244, 212, 160, 0.26)", "rgba(244, 212, 160, 0.1)", "rgba(244, 212, 160, 0)"],
    flare: ["rgba(251, 191, 36, 0.45)", "rgba(180, 100, 30, 0.2)", "rgba(180, 100, 30, 0)"],
    ink: "#f8fafc",
    inkMuted: "rgba(244, 244, 245, 0.75)",
    inkSubtle: "rgba(226, 232, 240, 0.45)",
    accent: "#fcd34d",
    barActive: "#fbbf24",
    barExposed: "rgba(244, 244, 245, 0.48)",
    barMasked: "rgba(244, 244, 245, 0.16)",
    line: "rgba(244, 244, 245, 0.18)",
    bracket: "rgba(244, 244, 245, 0.28)",
    tip: "#fffbeb",
    canvasAlpha: 0.65,
  },
};

export function exportIdentityCard({
  sourceCanvas,
  uniqueness,
  totalBits,
  statusLabel,
  combinedHash,
  spoofedCount,
  totalCount,
  scene = 0,
}: CardOptions) {
  const theme = SCENE_THEMES[scene];
  const W = 1200;
  const H = 630;
  const out = document.createElement("canvas");
  out.width = W;
  out.height = H;
  const ctx = out.getContext("2d");
  if (!ctx) return;

  // 1. Scene-matched background gradient
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, theme.stops[0]);
  bg.addColorStop(0.55, theme.stops[1]);
  bg.addColorStop(0.73, theme.stops[2]);
  bg.addColorStop(0.75, theme.stops[3]);
  bg.addColorStop(1, theme.stops[4]);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // 2. Soft blurred volumetric god-ray shaft
  ctx.save();
  ctx.filter = "blur(48px)";
  const ray = ctx.createLinearGradient(W * 0.85, 0, W * 0.25, H * 0.72);
  ray.addColorStop(0, theme.ray[0]);
  ray.addColorStop(0.55, theme.ray[1]);
  ray.addColorStop(1, theme.ray[2]);
  ctx.fillStyle = ray;
  ctx.beginPath();
  ctx.moveTo(W * 0.56, -40);
  ctx.lineTo(W * 0.94, -40);
  ctx.lineTo(W * 0.52, H * 0.78);
  ctx.lineTo(W * 0.04, H * 0.78);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 3. Horizon line & ember flare
  const horizonY = Math.round(H * 0.73);
  const exposedCount = Math.max(0, totalCount - spoofedCount);
  const exposedRatio = totalCount > 0 ? Math.max(0.15, exposedCount / totalCount) : 1;

  const flare = ctx.createRadialGradient(W * 0.68, horizonY, 8, W * 0.68, horizonY, 260);
  flare.addColorStop(0, theme.flare[0].replace(/[\d.]+\)$/, `${0.52 * exposedRatio})`));
  flare.addColorStop(0.4, theme.flare[1].replace(/[\d.]+\)$/, `${0.2 * exposedRatio})`));
  flare.addColorStop(1, theme.flare[2]);
  ctx.fillStyle = flare;
  ctx.fillRect(0, horizonY - 260, W, 520);

  ctx.strokeStyle = theme.line;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(80, horizonY);
  ctx.lineTo(W - 80, horizonY);
  ctx.stroke();

  // 4. Optional live canvas layer
  if (sourceCanvas) {
    ctx.save();
    ctx.globalAlpha = theme.canvasAlpha;
    const scale = Math.min(W / sourceCanvas.width, H / sourceCanvas.height);
    const dw = sourceCanvas.width * scale;
    const dh = sourceCanvas.height * scale;
    ctx.drawImage(sourceCanvas, (W - dw) / 2, (H - dh) / 2, dw, dh);
    ctx.restore();
  }

  // 5. Monolith vector bars along horizon
  const bars = Math.max(totalCount, 7);
  const span = 520;
  const startX = W / 2 - span / 2;
  const stepX = bars > 1 ? span / (bars - 1) : 0;

  ctx.strokeStyle = theme.line;
  ctx.lineWidth = 1;
  for (let t = 0; t <= 28; t++) {
    const tx = startX + (span * t) / 28;
    ctx.beginPath();
    ctx.moveTo(tx, horizonY);
    ctx.lineTo(tx, horizonY + (t % 4 === 0 ? 5 : 2));
    ctx.stroke();
  }

  for (let i = 0; i < bars; i++) {
    const x = startX + i * stepX;
    const isExposed = i < exposedCount;
    const seed = parseInt(combinedHash[i % combinedHash.length] || "8", 16) / 15;
    const barH = isExposed ? 22 + (1 - i / bars) * 44 + seed * 18 : 6;

    if (isExposed && i === 0) {
      const refl = ctx.createLinearGradient(x, horizonY, x, horizonY + 54);
      refl.addColorStop(0, "rgba(245, 158, 11, 0.48)");
      refl.addColorStop(1, "rgba(245, 158, 11, 0)");
      ctx.fillStyle = refl;
      ctx.fillRect(x - 1.5, horizonY, 3, 54);

      ctx.shadowColor = "rgba(245, 158, 11, 0.65)";
      ctx.shadowBlur = 12;
      ctx.strokeStyle = theme.barActive;
      ctx.lineWidth = 2;
    } else {
      ctx.shadowBlur = 0;
      ctx.strokeStyle = isExposed ? theme.barExposed : theme.barMasked;
      ctx.lineWidth = 1.2;
    }

    ctx.beginPath();
    ctx.moveTo(x, horizonY);
    ctx.lineTo(x, horizonY - barH);
    ctx.stroke();
    ctx.shadowBlur = 0;

    if (isExposed && i === 0) {
      ctx.fillStyle = theme.tip;
      ctx.fillRect(x - 2, horizonY - barH - 2, 4, 4);
    }

    ctx.fillStyle =
      isExposed && i === 0
        ? scene === 1
          ? "rgba(254, 243, 199, 0.9)"
          : "rgba(251, 191, 36, 0.9)"
        : theme.inkSubtle;
    ctx.font = "500 10px ui-monospace, SFMono-Regular, monospace";
    ctx.textAlign = "center";
    ctx.fillText(`0${i + 1}`, x, horizonY + 20);
  }

  // 6. Framing brackets
  const bx0 = 240;
  const by0 = 132;
  const bx1 = W - 240;
  const by1 = 358;
  const corner = 18;
  ctx.strokeStyle = theme.bracket;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(bx0, by0 + corner); ctx.lineTo(bx0, by0); ctx.lineTo(bx0 + corner, by0);
  ctx.moveTo(bx1 - corner, by0); ctx.lineTo(bx1, by0); ctx.lineTo(bx1, by0 + corner);
  ctx.moveTo(bx0, by1 - corner); ctx.lineTo(bx0, by1); ctx.lineTo(bx0 + corner, by1);
  ctx.moveTo(bx1 - corner, by1); ctx.lineTo(bx1, by1); ctx.lineTo(bx1, by1 - corner);
  ctx.stroke();

  // 7. Top bar branding
  ctx.fillStyle = theme.barActive;
  ctx.fillRect(80, 56, 8, 8);
  ctx.fillStyle = theme.ink;
  ctx.font = "600 16px ui-monospace, SFMono-Regular, monospace";
  ctx.textAlign = "left";
  ctx.fillText("ENTROPYMIRROR", 102, 65);

  ctx.fillStyle = theme.inkMuted;
  ctx.font = "400 13px ui-monospace, SFMono-Regular, monospace";
  ctx.textAlign = "right";
  ctx.fillText(`${theme.name}  ·  ${combinedHash.slice(0, 16)}`, W - 80, 65);

  // 8. Hero readout
  ctx.textAlign = "center";
  ctx.fillStyle = theme.accent;
  ctx.font = "500 12px ui-monospace, SFMono-Regular, monospace";
  ctx.fillText(statusLabel.toUpperCase(), W / 2, 194);

  ctx.fillStyle = theme.ink;
  ctx.font = "700 84px system-ui, -apple-system, sans-serif";
  ctx.fillText(uniqueness, W / 2, 276);

  ctx.fillStyle = theme.inkMuted;
  ctx.font = "400 15px ui-monospace, SFMono-Regular, monospace";
  ctx.fillText(
    `${totalBits.toFixed(1)} bits  ·  ${exposedCount} / ${totalCount} vectors exposed`,
    W / 2,
    318
  );

  // 9. Footer metadata
  ctx.fillStyle = theme.inkSubtle;
  ctx.font = "400 11px ui-monospace, SFMono-Regular, monospace";
  ctx.textAlign = "left";
  ctx.fillText("CLIENT-SIDE ONLY · ZERO NETWORK REQUESTS", 80, H - 42);
  ctx.textAlign = "right";
  ctx.fillText("nihalmotukuri/entropymirror", W - 80, H - 42);

  // Download PNG with scene tag
  const slug = theme.name.toLowerCase().replace(/\s+/g, "-");
  const link = document.createElement("a");
  link.download = `entropymirror-${slug}-${combinedHash.slice(0, 8)}.png`;
  link.href = out.toDataURL("image/png");
  link.click();
}
