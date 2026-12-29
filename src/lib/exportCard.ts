interface CardOptions {
  sourceCanvas: HTMLCanvasElement | null;
  uniqueness: string;
  totalBits: number;
  statusLabel: string;
  combinedHash: string;
  spoofedCount: number;
  totalCount: number;
}

export function exportIdentityCard({
  sourceCanvas,
  uniqueness,
  totalBits,
  statusLabel,
  combinedHash,
  spoofedCount,
  totalCount,
}: CardOptions) {
  const W = 1200;
  const H = 630;
  const out = document.createElement("canvas");
  out.width = W;
  out.height = H;
  const ctx = out.getContext("2d");
  if (!ctx) return;

  // 1. Cold storm-blue background
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#05090f");
  bg.addColorStop(0.55, "#0d1b26");
  bg.addColorStop(0.73, "#1a2b38");
  bg.addColorStop(0.75, "#070a0d");
  bg.addColorStop(1, "#030406");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // 2. Soft blurred volumetric god-ray shaft (no hard edges)
  ctx.save();
  ctx.filter = "blur(48px)";
  const ray = ctx.createLinearGradient(W * 0.85, 0, W * 0.25, H * 0.72);
  ray.addColorStop(0, "rgba(184, 214, 234, 0.22)");
  ray.addColorStop(0.55, "rgba(184, 214, 234, 0.08)");
  ray.addColorStop(1, "rgba(184, 214, 234, 0)");
  ctx.fillStyle = ray;
  ctx.beginPath();
  ctx.moveTo(W * 0.56, -40);
  ctx.lineTo(W * 0.94, -40);
  ctx.lineTo(W * 0.52, H * 0.78);
  ctx.lineTo(W * 0.04, H * 0.78);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 3. Horizon line & amber ember flare
  const horizonY = Math.round(H * 0.73);
  const exposedCount = Math.max(0, totalCount - spoofedCount);
  const exposedRatio = totalCount > 0 ? Math.max(0.15, exposedCount / totalCount) : 1;

  const flare = ctx.createRadialGradient(W * 0.68, horizonY, 8, W * 0.68, horizonY, 260);
  flare.addColorStop(0, `rgba(255, 130, 45, ${0.52 * exposedRatio})`);
  flare.addColorStop(0.4, `rgba(234, 88, 12, ${0.2 * exposedRatio})`);
  flare.addColorStop(1, "rgba(234, 88, 12, 0)");
  ctx.fillStyle = flare;
  ctx.fillRect(0, horizonY - 260, W, 520);

  ctx.strokeStyle = "rgba(226, 232, 240, 0.14)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(80, horizonY);
  ctx.lineTo(W - 80, horizonY);
  ctx.stroke();

  // 4. Optional live canvas layer (if available)
  if (sourceCanvas) {
    ctx.save();
    ctx.globalAlpha = 0.7;
    const scale = Math.min(W / sourceCanvas.width, H / sourceCanvas.height);
    const dw = sourceCanvas.width * scale;
    const dh = sourceCanvas.height * scale;
    ctx.drawImage(sourceCanvas, (W - dw) / 2, (H - dh) / 2, dw, dh);
    ctx.restore();
  }

  // 5. Monolith vector bars along horizon (deterministic from hash)
  const bars = Math.max(totalCount, 7);
  const span = 520;
  const startX = W / 2 - span / 2;
  const stepX = bars > 1 ? span / (bars - 1) : 0;

  ctx.strokeStyle = "rgba(226, 232, 240, 0.12)";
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
      ctx.strokeStyle = "#f59e0b";
      ctx.lineWidth = 2;
    } else {
      ctx.shadowBlur = 0;
      ctx.strokeStyle = isExposed ? "rgba(226, 232, 240, 0.42)" : "rgba(226, 232, 240, 0.14)";
      ctx.lineWidth = 1.2;
    }

    ctx.beginPath();
    ctx.moveTo(x, horizonY);
    ctx.lineTo(x, horizonY - barH);
    ctx.stroke();
    ctx.shadowBlur = 0;

    if (isExposed && i === 0) {
      ctx.fillStyle = "#fffbeb";
      ctx.fillRect(x - 2, horizonY - barH - 2, 4, 4);
    }

    ctx.fillStyle = isExposed && i === 0 ? "rgba(251, 191, 36, 0.9)" : "rgba(226, 232, 240, 0.32)";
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
  ctx.strokeStyle = "rgba(226, 232, 240, 0.24)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(bx0, by0 + corner); ctx.lineTo(bx0, by0); ctx.lineTo(bx0 + corner, by0);
  ctx.moveTo(bx1 - corner, by0); ctx.lineTo(bx1, by0); ctx.lineTo(bx1, by0 + corner);
  ctx.moveTo(bx0, by1 - corner); ctx.lineTo(bx0, by1); ctx.lineTo(bx0 + corner, by1);
  ctx.moveTo(bx1 - corner, by1); ctx.lineTo(bx1, by1); ctx.lineTo(bx1, by1 - corner);
  ctx.stroke();

  // 7. Top bar branding
  ctx.fillStyle = "#f59e0b";
  ctx.fillRect(80, 56, 8, 8);
  ctx.fillStyle = "#f8fafc";
  ctx.font = "600 16px ui-monospace, SFMono-Regular, monospace";
  ctx.textAlign = "left";
  ctx.fillText("ENTROPYMIRROR", 102, 65);

  ctx.fillStyle = "rgba(226, 232, 240, 0.45)";
  ctx.font = "400 13px ui-monospace, SFMono-Regular, monospace";
  ctx.textAlign = "right";
  ctx.fillText(combinedHash.slice(0, 16), W - 80, 65);

  // 8. Hero readout
  ctx.textAlign = "center";
  ctx.fillStyle = "#fbbf24";
  ctx.font = "500 12px ui-monospace, SFMono-Regular, monospace";
  ctx.fillText(statusLabel.toUpperCase(), W / 2, 194);

  ctx.fillStyle = "#ffffff";
  ctx.font = "700 84px system-ui, -apple-system, sans-serif";
  ctx.fillText(uniqueness, W / 2, 276);

  ctx.fillStyle = "rgba(226, 232, 240, 0.6)";
  ctx.font = "400 15px ui-monospace, SFMono-Regular, monospace";
  ctx.fillText(
    `${totalBits.toFixed(1)} bits  ·  ${exposedCount} / ${totalCount} vectors exposed`,
    W / 2,
    318
  );

  // 9. Footer metadata
  ctx.fillStyle = "rgba(226, 232, 240, 0.3)";
  ctx.font = "400 11px ui-monospace, SFMono-Regular, monospace";
  ctx.textAlign = "left";
  ctx.fillText("CLIENT-SIDE ONLY · ZERO NETWORK REQUESTS", 80, H - 42);
  ctx.textAlign = "right";
  ctx.fillText("nihalmotukuri/entropymirror", W - 80, H - 42);

  // Download PNG
  const link = document.createElement("a");
  link.download = `entropymirror-${combinedHash.slice(0, 8)}.png`;
  link.href = out.toDataURL("image/png");
  link.click();
}
