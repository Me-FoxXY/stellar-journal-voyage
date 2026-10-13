import { create } from "zustand";
import { persist } from "zustand/middleware";
import { cosmicAudio } from "@/lib/audio";

export type Mission = {
  id: string;
  title: string;
  brief: string;
  xp: number;
  target: number;
};

export const MISSIONS: Mission[] = [
  {
    id: "visit-jupiter",
    title: "VISIT JUPITER",
    brief: "Travel to Jupiter and inspect its cloud bands.",
    xp: 100,
    target: 1,
  },
  {
    id: "three-moons",
    title: "DISCOVER 3 MOONS",
    brief: "Add three natural satellites to your journal.",
    xp: 150,
    target: 3,
  },
  {
    id: "halley-comet",
    title: "INTERCEPT HALLEY'S COMET",
    brief: "Track the icy visitor and examine its glowing tail.",
    xp: 150,
    target: 1,
  },
  {
    id: "survey-asteroid-belt",
    title: "SURVEY CERES & ASTEROIDS",
    brief: "Locate dwarf planet Ceres in the main asteroid belt.",
    xp: 140,
    target: 1,
  },
  {
    id: "supermassive-blackhole",
    title: "JOURNEY TO SAGITTARIUS A*",
    brief: "Inspect the supermassive black hole at the galactic center.",
    xp: 250,
    target: 1,
  },
  {
    id: "red-giant",
    title: "FIND A RED GIANT",
    brief: "Locate a red giant and add it to your journal.",
    xp: 100,
    target: 1,
  },
  {
    id: "nebula",
    title: "FIND A NEBULA",
    brief: "Record an interstellar cloud of gas and dust.",
    xp: 120,
    target: 1,
  },
  {
    id: "neutron-star",
    title: "DISCOVER A NEUTRON STAR",
    brief: "Trace a stellar remnant of extreme density.",
    xp: 180,
    target: 1,
  },
  {
    id: "catch-meteor",
    title: "CAPTURE A SHOOTING STAR",
    brief: "Click on a blazing meteor streak across the cosmos.",
    xp: 100,
    target: 1,
  },
  {
    id: "habitable-world",
    title: "BUILD A HABITABLE WORLD",
    brief: "Design a world scoring above 70% habitability.",
    xp: 200,
    target: 1,
  },
];

export const RANKS = [
  { name: "CURIOUS OBSERVER", xp: 0 },
  { name: "STAR SEEKER", xp: 300 },
  { name: "COSMIC EXPLORER", xp: 800 },
  { name: "STELLAR CARTOGRAPHER", xp: 1500 },
  { name: "ASTRONOMICAL NAVIGATOR", xp: 2400 },
  { name: "COSMIC SCIENTIST", xp: 3600 },
  { name: "VOYAGER OF ETERNITY", xp: 5000 },
];

export function rankFor(xp: number) {
  let idx = 0;
  RANKS.forEach((r, i) => {
    if (xp >= r.xp) idx = i;
  });
  const current = RANKS[idx]!;
  const next = RANKS[idx + 1];
  return {
    name: current.name,
    level: idx + 1,
    progress: next ? (xp - current.xp) / (next.xp - current.xp) : 1,
    next: next?.name ?? null,
  };
}

type State = {
  discovered: string[];
  missions: string[];
  xp: number;
  sound: boolean;
  pending: string | null;
  speed: number;
  isPaused: boolean;
  showConstellations: boolean;
  showOrbits: boolean;
  stardust: number;
  discover: (id: string, xp?: number) => void;
  clearPending: () => void;
  completeMission: (id: string, xp: number) => void;
  toggleSound: () => void;
  setSpeed: (speed: number) => void;
  togglePause: () => void;
  toggleConstellations: () => void;
  toggleOrbits: () => void;
  collectStardust: () => void;
  reset: () => void;
};

export const useCosmos = create<State>()(
  persist(
    (set, get) => ({
      discovered: ["earth", "sun", "moon"],
      missions: [],
      xp: 120,
      sound: false,
      pending: null,
      speed: 1,
      isPaused: false,
      showConstellations: true,
      showOrbits: true,
      stardust: 0,
      discover: (id, xp = 100) => {
        if (get().discovered.includes(id)) return;
        if (get().sound) cosmicAudio.playDiscoverySound();
        set((s) => ({ discovered: [...s.discovered, id], xp: s.xp + xp, pending: id }));
      },
      clearPending: () => set({ pending: null }),
      completeMission: (id, xp) => {
        if (get().missions.includes(id)) return;
        if (get().sound) cosmicAudio.playDiscoverySound();
        set((s) => ({ missions: [...s.missions, id], xp: s.xp + xp }));
      },
      toggleSound: () => {
        const next = !get().sound;
        cosmicAudio.setAmbient(next);
        set({ sound: next });
      },
      setSpeed: (speed) => set({ speed }),
      togglePause: () => set((s) => ({ isPaused: !s.isPaused })),
      toggleConstellations: () => set((s) => ({ showConstellations: !s.showConstellations })),
      toggleOrbits: () => set((s) => ({ showOrbits: !s.showOrbits })),
      collectStardust: () => {
        if (get().sound) cosmicAudio.playShootingStarSound();
        const nextCount = get().stardust + 1;
        if (!get().missions.includes("catch-meteor")) {
          get().completeMission("catch-meteor", 100);
        }
        set((s) => ({ stardust: nextCount, xp: s.xp + 50 }));
      },
      reset: () =>
        set({
          discovered: ["earth", "sun", "moon"],
          missions: [],
          xp: 120,
          pending: null,
          speed: 1,
          isPaused: false,
          showConstellations: true,
          showOrbits: true,
          stardust: 0,
        }),
    }),
    { name: "cosmic-observatory" },
  ),
);
