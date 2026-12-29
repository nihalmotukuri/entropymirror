export async function sha256(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function formatUniqueness(totalBits: number): string {
  if (totalBits <= 0) return "1 in 1";
  const pool = Math.pow(2, Math.min(totalBits, 36));
  if (pool >= 1_000_000_000) return `1 in ${(pool / 1_000_000_000).toFixed(1)}B`;
  if (pool >= 1_000_000) return `1 in ${(pool / 1_000_000).toFixed(1)}M`;
  if (pool >= 1_000) return `1 in ${Math.round(pool / 1_000).toLocaleString()}K`;
  return `1 in ${Math.max(1, Math.round(pool)).toLocaleString()}`;
}

export function exposureLabel(totalBits: number): { label: string; color: string } {
  if (totalBits >= 24) return { label: "CRITICAL UNIQUENESS", color: "text-red-500" };
  if (totalBits >= 16) return { label: "HIGH TRACKABILITY", color: "text-orange-400" };
  if (totalBits >= 9) return { label: "MODERATE LEAK", color: "text-yellow-400" };
  return { label: "BLEND-IN MODE", color: "text-emerald-400" };
}
