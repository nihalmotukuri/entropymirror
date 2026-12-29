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

  // Deep obsidian base
  ctx.fillStyle = "#030407";
  ctx.fillRect(0, 0, W, H);

  // Stamp live orbital sigil centered behind text
  if (sourceCanvas) {
    const scale = Math.max(W / sourceCanvas.width, H / sourceCanvas.height);
    const dw = sourceCanvas.width * scale;
    const dh = sourceCanvas.height * scale;
    const dx = (W - dw) / 2;
    const dy = (H - dh) / 2;
    ctx.globalAlpha = 0.88;
    ctx.drawImage(sourceCanvas, dx, dy, dw, dh);
    ctx.globalAlpha = 1;
  }

  // Subtle vignette so text pops cleanly
  const grad = ctx.createRadialGradient(W / 2, H / 2, 120, W / 2, H / 2, 720);
  grad.addColorStop(0, "rgba(3,4,7,0.35)");
  grad.addColorStop(1, "rgba(3,4,7,0.92)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Thin brutalist outer frame
  ctx.strokeStyle = "rgba(255,255,255,0.14)";
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 24, W - 48, H - 48);

  // Top-left brand
  ctx.fillStyle = "#22d3ee";
  ctx.beginPath();
  ctx.arc(58, 64, 5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#ffffff";
  ctx.font = "700 18px 'Space Grotesk', sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("ENTROPYMIRROR", 76, 70);

  // Top-right hash
  ctx.fillStyle = "#71717a";
  ctx.font = "500 14px 'JetBrains Mono', monospace";
  ctx.textAlign = "right";
  ctx.fillText(`SHA-256 // ${combinedHash.toUpperCase()}`, W - 52, 70);

  // Center readout
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(103, 232, 249, 0.85)";
  ctx.font = "600 15px 'JetBrains Mono', monospace";
  ctx.fillText(statusLabel, W / 2, H / 2 - 64);

  ctx.fillStyle = "#ffffff";
  ctx.font = "700 96px 'Space Grotesk', sans-serif";
  ctx.fillText(uniqueness, W / 2, H / 2 + 24);

  ctx.fillStyle = "#a1a1aa";
  ctx.font = "500 18px 'JetBrains Mono', monospace";
  ctx.fillText(
    `${totalBits.toFixed(1)} BITS LEAKED · ${totalCount - spoofedCount}/${totalCount} VECTORS ACTIVE`,
    W / 2,
    H / 2 + 72
  );

  // Bottom footer bar
  ctx.textAlign = "left";
  ctx.fillStyle = "#52525b";
  ctx.font = "500 13px 'JetBrains Mono', monospace";
  ctx.fillText("100% CLIENT-SIDE · ZERO TELEMETRY", 52, H - 52);

  ctx.textAlign = "right";
  ctx.fillStyle = "#22d3ee";
  ctx.fillText("entropymirror.local", W - 52, H - 52);

  const link = document.createElement("a");
  link.download = `entropymirror-${combinedHash}.png`;
  link.href = out.toDataURL("image/png");
  link.click();
}
