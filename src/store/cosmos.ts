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
  {
    id: "launch-probe",
    title: "DEPLOY DEEP SPACE PROBE",
    brief: "Launch an autonomous scientific probe to explore a target world.",
    xp: 150,
    target: 1,
  },
  {
    id: "slingshot-master",
    title: "MASTER GRAVITY ASSIST",
    brief: "Execute a hyperbolic gravitational slingshot around a planetary gravity well.",
    xp: 150,
    target: 1,
  },
  {
    id: "measure-cosmos",
    title: "MEASURE THE COSMOS",
    brief: "Use the Astronomical Laser Ruler to measure distance between two bodies.",
    xp: 120,
    target: 1,
  },
  {
    id: "warp-speed",
    title: "ENGAGE WARP DILATION",
    brief: "Accelerate the celestial simulation past 20x time dilation.",
    xp: 100,
    target: 1,
  },
  {
    id: "cosmic-postcard",
    title: "CAPTURE CELESTIAL POSTCARD",
    brief: "Generate and preserve an archival observatory postcard.",
    xp: 100,
    target: 1,
  },
  {
    id: "eclipse-observer",
    title: "TOTAL ECLIPSE ALIGNMENT",
    brief: "Simulate a cosmic solar/lunar eclipse shadow alignment.",
    xp: 150,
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

export type ActiveProbe = {
  targetId: string;
  progress: number;
};

export type ActiveSlingshot = {
  targetId: string;
  progress: number;
  vIn: number;
  vOut: number;
};

export type ActiveEclipse = {
  active: boolean;
  type: "solar" | "lunar";
};

export type CustomWorld = {
  id: string;
  name: string;
  starType: string;
  starColor: string;
  distance: number;
  mass: number;
  atmosphere: number;
  water: number;
  tempC: number;
  score: number;
  verdict: string;
  surface: [string, string];
  createdAt: string;
};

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
  activeProbe: ActiveProbe | null;
  activeSlingshot: ActiveSlingshot | null;
  rulerPoints: [string | null, string | null];
  isRulerActive: boolean;
  activeEclipse: ActiveEclipse | null;
  customWorlds: CustomWorld[];
  discover: (id: string, xp?: number) => void;
  clearPending: () => void;
  completeMission: (id: string, xp: number) => void;
  toggleSound: () => void;
  setSpeed: (speed: number) => void;
  togglePause: () => void;
  toggleConstellations: () => void;
  toggleOrbits: () => void;
  collectStardust: () => void;
  launchProbe: (targetId: string) => void;
  updateProbeProgress: (progress: number) => void;
  completeProbeMission: (targetId: string) => void;
  startSlingshot: (targetId: string) => void;
  updateSlingshotProgress: (progress: number) => void;
  completeSlingshot: () => void;
  toggleRuler: () => void;
  setRulerPoint: (id: string) => void;
  clearRuler: () => void;
  toggleEclipse: (type?: "solar" | "lunar") => void;
  registerWorld: (world: Omit<CustomWorld, "id" | "createdAt">) => void;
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
      activeProbe: null,
      activeSlingshot: null,
      rulerPoints: [null, null],
      isRulerActive: false,
      activeEclipse: null,
      customWorlds: [],
      launchProbe: (targetId: string) => {
        if (get().sound) cosmicAudio.playProbeLaunchSound();
        set({ activeProbe: { targetId, progress: 0 } });
      },
      updateProbeProgress: (progress: number) => {
        const probe = get().activeProbe;
        if (!probe) return;
        set({ activeProbe: { ...probe, progress } });
      },
      completeProbeMission: (targetId: string) => {
        if (get().sound) cosmicAudio.playTelemetrySound();
        if (!get().missions.includes("launch-probe")) {
          get().completeMission("launch-probe", 150);
        }
        get().discover(targetId, 100);
        set({ activeProbe: null });
      },
      startSlingshot: (targetId: string) => {
        if (get().sound) cosmicAudio.playSlingshotSound();
        set({
          activeSlingshot: {
            targetId,
            progress: 0,
            vIn: 11.8,
            vOut: 19.4,
          },
        });
      },
      updateSlingshotProgress: (progress: number) => {
        const s = get().activeSlingshot;
        if (!s) return;
        set({ activeSlingshot: { ...s, progress } });
      },
      completeSlingshot: () => {
        if (get().sound) cosmicAudio.playDiscoverySound();
        if (!get().missions.includes("slingshot-master")) {
          get().completeMission("slingshot-master", 150);
        }
        set((st) => ({ xp: st.xp + 75, activeSlingshot: null }));
      },
      toggleRuler: () => {
        const next = !get().isRulerActive;
        if (next && get().sound) cosmicAudio.playLaserPing();
        set({ isRulerActive: next, rulerPoints: [null, null] });
      },
      setRulerPoint: (id: string) => {
        const [a, b] = get().rulerPoints;
        if (get().sound) cosmicAudio.playLaserPing();
        if (!a || (a && b)) {
          set({ rulerPoints: [id, null] });
        } else if (a && !b && a !== id) {
          set({ rulerPoints: [a, id] });
          if (!get().missions.includes("measure-cosmos")) {
            get().completeMission("measure-cosmos", 120);
          }
        }
      },
      clearRuler: () => set({ rulerPoints: [null, null] }),
      toggleEclipse: (type: "solar" | "lunar" = "solar") => {
        const curr = get().activeEclipse;
        if (!curr && get().sound) cosmicAudio.playDiscoverySound();
        if (!curr && !get().missions.includes("eclipse-observer")) {
          get().completeMission("eclipse-observer", 150);
        }
        set({ activeEclipse: curr ? null : { active: true, type } });
      },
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
      setSpeed: (speed) => {
        if (speed >= 20 && !get().missions.includes("warp-speed")) {
          get().completeMission("warp-speed", 100);
        }
        set({ speed });
      },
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
      registerWorld: (worldData) => {
        const id = `custom-world-${Date.now()}`;
        const newWorld: CustomWorld = {
          ...worldData,
          id,
          createdAt: new Date().toISOString().slice(0, 10),
        };
        if (get().sound) cosmicAudio.playDiscoverySound();
        if (!get().missions.includes("habitable-world")) {
          get().completeMission("habitable-world", 200);
        }
        set((s) => ({
          customWorlds: [newWorld, ...s.customWorlds],
          xp: s.xp + 200,
          discovered: s.discovered.includes(id) ? s.discovered : [...s.discovered, id],
          pending: id,
        }));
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
          activeProbe: null,
          activeSlingshot: null,
          rulerPoints: [null, null],
          isRulerActive: false,
          activeEclipse: null,
          customWorlds: [],
        }),
    }),
    {
      name: "cosmic-observatory",
      // Keep flight telemetry and transient overlays out of browser storage.
      partialize: (state) => ({
        discovered: state.discovered,
        missions: state.missions,
        xp: state.xp,
        sound: state.sound,
        speed: state.speed,
        showConstellations: state.showConstellations,
        showOrbits: state.showOrbits,
        stardust: state.stardust,
        customWorlds: state.customWorlds,
      }),
      // Older saves included active flights; never restore stale sessions.
      merge: (persisted, current) => ({
        ...current,
        ...(persisted as Partial<State>),
        pending: null,
        isPaused: false,
        activeProbe: null,
        activeSlingshot: null,
        activeEclipse: null,
        isRulerActive: false,
        rulerPoints: [null, null],
      }),
    },
  ),
);
