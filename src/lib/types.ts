export type SignalCategory = "graphics" | "hardware" | "audio" | "locale" | "fonts" | "network";

export interface FingerprintSignal {
  id: string;
  label: string;
  category: SignalCategory;
  rawValue: string;
  hash: string;
  entropyBits: number;
  severity: "low" | "medium" | "high";
  spoofHint: string;
  spoofed?: boolean;
}

export interface BehavioralMetrics {
  sampleCount: number;
  avgVelocity: number;
  jitterScore: number;
  scrollEvents: number;
  points: Array<{ x: number; y: number; v: number }>;
}
