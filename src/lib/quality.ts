import { create } from "zustand";
import { persist } from "zustand/middleware";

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
  manualTier: QualityTier | null;
  useAutomatic: () => void;
}

const getInitialTier = (): QualityTier => {
  if (typeof window === "undefined") return 1;
  const isMobile = window.innerWidth < 768;
  const lowMemory =
    "deviceMemory" in navigator &&
    (navigator as unknown as { deviceMemory: number }).deviceMemory <= 4;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (isMobile || lowMemory || navigator.hardwareConcurrency <= 4 || reducedMotion) return 2;
  return 1;
};

const initialTier = getInitialTier();

export const useQuality = create<QualityState>()(
  persist(
    (set, get) => ({
      manualTier: null,
      tier: initialTier,
      config: QUALITY_CONFIGS[initialTier],
      // Downward-only automatic adaptation to prevent visual thrashing
      degradeTier: () => {
        const current = get().tier;
        if (get().manualTier === null && current < 3) {
          const next = (current + 1) as QualityTier;
          set({
            tier: next,
            config: QUALITY_CONFIGS[next],
          });
          console.info(
            `[Cosmic Observatory] Downward adaptive quality triggered: Tier ${next} (${QUALITY_CONFIGS[next].label})`,
          );
        }
      },
      setManualTier: (tier: QualityTier) => {
        set({
          tier,
          manualTier: tier,
          config: QUALITY_CONFIGS[tier],
        });
      },
      useAutomatic: () => {
        const tier = getInitialTier();
        set({ manualTier: null, tier, config: QUALITY_CONFIGS[tier] });
      },
    }),
    {
      name: "cosmic-display",
      partialize: (state) => ({ manualTier: state.manualTier }),
      merge: (persisted, current) => {
        const saved = (persisted as { manualTier?: unknown } | undefined)?.manualTier;
        const manualTier = saved === 0 || saved === 1 || saved === 2 || saved === 3 ? saved : null;
        const tier = manualTier ?? getInitialTier();
        return { ...current, manualTier, tier, config: QUALITY_CONFIGS[tier] };
      },
    },
  ),
);
