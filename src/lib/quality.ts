import { create } from "zustand";

export type QualityTier = 0 | 1 | 2 | 3;

export interface QualityConfig {
  tier: QualityTier;
  dpr: number;
  asteroidCount: number;
  meshSegments: number;
  enableSecondaryTail: boolean;
  enableProminences: boolean;
  label: string;
}

export const QUALITY_CONFIGS: Record<QualityTier, QualityConfig> = {
  0: {
    tier: 0,
    dpr: 2.0,
    asteroidCount: 320,
    meshSegments: 48,
    enableSecondaryTail: true,
    enableProminences: true,
    label: "Ultra (Native DPR)",
  },
  1: {
    tier: 1,
    dpr: 1.5,
    asteroidCount: 220,
    meshSegments: 36,
    enableSecondaryTail: true,
    enableProminences: true,
    label: "High",
  },
  2: {
    tier: 2,
    dpr: 1.0,
    asteroidCount: 130,
    meshSegments: 24,
    enableSecondaryTail: false,
    enableProminences: true,
    label: "Balanced",
  },
  3: {
    tier: 3,
    dpr: 0.85,
    asteroidCount: 65,
    meshSegments: 16,
    enableSecondaryTail: false,
    enableProminences: false,
    label: "Power Saver",
  },
};

interface QualityState {
  tier: QualityTier;
  config: QualityConfig;
  degradeTier: () => void;
  setManualTier: (tier: QualityTier) => void;
}

const getInitialTier = (): QualityTier => {
  if (typeof window === "undefined") return 1;
  const isMobile = window.innerWidth < 768;
  const lowMemory = "deviceMemory" in navigator && (navigator as unknown as { deviceMemory: number }).deviceMemory < 4;
  if (isMobile || lowMemory) return 2;
  return 0;
};

const initialTier = getInitialTier();

export const useQuality = create<QualityState>((set, get) => ({
  tier: initialTier,
  config: QUALITY_CONFIGS[initialTier],
  // Downward-only automatic adaptation to prevent visual thrashing
  degradeTier: () => {
    const current = get().tier;
    if (current < 3) {
      const next = (current + 1) as QualityTier;
      set({
        tier: next,
        config: QUALITY_CONFIGS[next],
      });
      console.info(`[Cosmic Observatory] Downward adaptive quality triggered: Tier ${next} (${QUALITY_CONFIGS[next].label})`);
    }
  },
  setManualTier: (tier: QualityTier) => {
    set({
      tier,
      config: QUALITY_CONFIGS[tier],
    });
  },
}));
