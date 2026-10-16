import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useShallow } from "zustand/react/shallow";
import { BODIES, BY_ID, TOTAL_CATALOGUE } from "@/data/celestial";
import { rankFor, useCosmos } from "@/store/cosmos";
import { cosmicAudio } from "@/lib/audio";
import { Entrance } from "./Entrance";
import { Meter, Panel } from "./ui";
import { LoadingScreen } from "./LoadingScreen";
import {
  BookOpen,
  Crosshair,
  FlaskConical,
  Orbit,
  Telescope,
  X,
  ArrowLeft,
  ArrowUpRight,
  Play,
  Pause,
  Compass,
  Sparkles,
  Volume2,
  VolumeX,
  Eye,
  EyeOff,
  ChevronRight,
  ChevronLeft,
  Activity,
  Layers,
  Rocket,
  Ruler,
  Camera,
  Moon,
  Gauge,
  Search,
  Settings2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { calculateCosmicDistance } from "@/lib/astronomy";

let sceneModule: Promise<typeof import("./Scene")> | undefined;
const loadScene = () => (sceneModule ??= import("./Scene"));
const UniverseScene = lazy(() => loadScene().then((m) => ({ default: m.UniverseScene })));
const Journal = lazy(() => import("./Journal").then((m) => ({ default: m.Journal })));
const Missions = lazy(() => import("./Missions").then((m) => ({ default: m.Missions })));
const Observatory = lazy(() => import("./Observatory").then((m) => ({ default: m.Observatory })));
const WorldBuilder = lazy(() =>
  import("./WorldBuilder").then((m) => ({ default: m.WorldBuilder })),
);
const PostcardModal = lazy(() =>
  import("./PostcardModal").then((m) => ({ default: m.PostcardModal })),
);
const ObjectNavigator = lazy(() =>
  import("./ObjectNavigator").then((m) => ({ default: m.ObjectNavigator })),
);
const DisplaySettings = lazy(() =>
  import("./DisplaySettings").then((m) => ({ default: m.DisplaySettings })),
);

type PanelId = "journal" | "missions" | "build" | "observatory" | "search" | "settings" | null;

const NAV: {
  id: "journal" | "missions" | "build" | "observatory";
  label: string;
  icon: typeof BookOpen;
}[] = [
  { id: "journal", label: "Journal", icon: BookOpen },
  { id: "missions", label: "Missions", icon: Crosshair },
  { id: "build", label: "Build a world", icon: FlaskConical },
  { id: "observatory", label: "Observatory", icon: Telescope },
];

const GRAND_TOUR_STOPS = [
  { id: "sun", subtitle: "The radiant star anchoring our solar system with 99.8% of its mass." },
  {
    id: "mercury",
    subtitle: "Scorched, cratered realm enduring extreme thermal shifts in 3:2 resonance.",
  },
  { id: "venus", subtitle: "A runaway greenhouse inferno shrouded in dense sulfuric clouds." },
  {
    id: "earth",
    subtitle: "Our fragile pale blue dot, bearing oceans and the gift of conscious life.",
  },
  {
    id: "moon",
    subtitle: "Earth's tidal companion, recording four billion years of cosmic impacts.",
  },
  { id: "mars", subtitle: "The rust-red desert world home to Olympus Mons and frozen polar caps." },
  {
    id: "ceres",
    subtitle: "Queen of the Asteroid Belt, hiding subterranean brine and bright salt deposits.",
  },
  {
    id: "jupiter",
    subtitle: "Monarch of the planets, crowned by ancient swirling storms and volcanic Io.",
  },
  {
    id: "saturn",
    subtitle: "The jewel of the solar system, encircled by shimmering rings of water ice.",
  },
  {
    id: "uranus",
    subtitle: "The tilted ice giant rolling through the void on its side at 98 degrees.",
  },
  {
    id: "neptune",
    subtitle: "The supersonic storm world raging on the perimeter of the planetary realm.",
  },
  {
    id: "pluto",
    subtitle: "Dwarf planet of nitrogen glaciers and frozen methane peaks in the Kuiper Belt.",
  },
  {
    id: "halley",
    subtitle: "Periodic icy messenger from the outer darkness, trailing a luminous ion tail.",
  },
  {
    id: "betelgeuse",
    subtitle: "The dying red supergiant pulsating on Orion's shoulder awaiting its supernova.",
  },
  {
    id: "sirius",
    subtitle: "The brightest star in Earth's sky, entwined with ultra-dense companion Sirius B.",
  },
  {
    id: "black-hole",
    subtitle:
      "Sagittarius A*: 4 million solar masses warped into pure singularity at the galactic core.",
  },
];

function DiscoveryOverlay() {
  const { pending, clearPending, customWorlds } = useCosmos(
    useShallow((s) => ({
      pending: s.pending,
      clearPending: s.clearPending,
      customWorlds: s.customWorlds,
    })),
  );
  useEffect(() => {
    if (!pending) return;
    const t = setTimeout(clearPending, 3600);
    return () => clearTimeout(t);
  }, [pending, clearPending]);

  const customMatch = pending ? customWorlds?.find((w) => w.id === pending) : null;
  const standardBody = pending ? BY_ID[pending] : null;

  const item = customMatch
    ? {
        name: customMatch.name,
        color: customMatch.surface[0],
        accent: customMatch.surface[1],
        subtitle: `Habitable World Synthesized (${customMatch.score}% habitability)`,
        xpText: "+200 XP",
      }
    : standardBody
      ? {
          name: standardBody.name,
          color: standardBody.color,
          accent: standardBody.accent,
          subtitle: "New object catalogued",
          xpText: "+100 XP",
        }
      : null;

  return (
    <AnimatePresence>
      {item && (
        <motion.div
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 1.04 }}
          transition={{ duration: 0.6 }}
          className="pointer-events-none fixed left-1/2 top-24 z-30 -translate-x-1/2 text-center"
        >
          <div
            className="mx-auto h-16 w-16 rounded-full"
            style={{
              background: `radial-gradient(circle at 35% 30%, ${item.accent}, ${item.color})`,
              boxShadow: `0 0 70px ${item.color}88`,
            }}
          />
          <div className="label-mono mt-5" style={{ color: "var(--amber)" }}>
            {item.subtitle}
          </div>
          <div className="display-title mt-2 text-4xl text-foreground">{item.name}</div>
          <div className="label-mono mt-2">{item.xpText}</div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function InfoPanel({
  id,
  closeUp,
  onCloseUp,
  onClose,
  onCapturePostcard,
}: {
  id: string;
  closeUp: boolean;
  onCloseUp: () => void;
  onClose: () => void;
  onCapturePostcard: () => void;
}) {
  const [tab, setTab] = useState<"notes" | "spectrometry">("notes");
  const activeProbe = useCosmos((s) => s.activeProbe);
  const launchProbe = useCosmos((s) => s.launchProbe);
  const activeSlingshot = useCosmos((s) => s.activeSlingshot);
  const startSlingshot = useCosmos((s) => s.startSlingshot);
  const activeEclipse = useCosmos((s) => s.activeEclipse);
  const toggleEclipse = useCosmos((s) => s.toggleEclipse);

  const isProbeActive = activeProbe?.targetId === id;
  const isSlingshotActive = activeSlingshot?.targetId === id;
  const body = BY_ID[id];
  if (!body) return null;
  const radius =
    body.radiusKm > 1e6
      ? `${body.radiusKm.toExponential(2)} km`
      : `${body.radiusKm.toLocaleString()} km`;

  return (
    <motion.aside
      initial={{ opacity: 0, x: 40 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 40 }}
      transition={{ duration: 0.5, ease: [0.2, 0.7, 0.2, 1] }}
      className="panel-glass pointer-events-auto cosmos-panel fixed bottom-24 right-3 z-20 max-h-[calc(50dvh-12px)] w-[min(calc(100vw-24px),390px)] overflow-y-auto rounded-lg p-6 sm:bottom-28 sm:right-6 sm:top-40 sm:max-h-[calc(100dvh-260px)]"
    >
      <div className="flex items-center justify-between">
        <span className="label-mono text-amber">{body.category} / field data</span>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Close object details"
          title="Close object details"
          onClick={onClose}
        >
          <X className="size-4" />
        </Button>
      </div>

      <h2 className="display-title mt-2 text-3xl sm:text-4xl text-foreground">{body.name}</h2>
      <div className="label-mono mt-1 text-xs text-muted-foreground">{body.type}</div>

      {/* Tabs */}
      <div className="mt-4 flex gap-2 border-b border-border pb-2">
        <button
          onClick={() => setTab("notes")}
          className={`flex items-center gap-1.5 label-mono text-xs pb-1 transition-colors ${
            tab === "notes"
              ? "text-primary border-b-2 border-primary font-medium"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <Layers className="size-3.5" /> Field Notes
        </button>
        <button
          onClick={() => setTab("spectrometry")}
          className={`flex items-center gap-1.5 label-mono text-xs pb-1 transition-colors ${
            tab === "spectrometry"
              ? "text-primary border-b-2 border-primary font-medium"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <Activity className="size-3.5" /> Spectrometry
        </button>
      </div>

      {tab === "notes" ? (
        <>
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{body.description}</p>

          <div className="mt-5 grid grid-cols-2 gap-3">
            {[
              ["Radius", radius],
              ["Temperature", body.temperature],
              ["Distance", body.distance],
              ["Discovery", body.discovery],
            ].map(([l, v]) => (
              <div key={l} className="border-l border-border pl-3 py-1">
                <div className="label-mono text-[10px]">{l}</div>
                <div className="mt-0.5 text-xs font-mono text-foreground">{v}</div>
              </div>
            ))}
          </div>

          <div className="mt-5 border border-border p-3.5 bg-muted/20 rounded">
            <div className="label-mono text-[10px]" style={{ color: "var(--amber)" }}>
              Did you know
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-foreground">{body.fact}</p>
          </div>
        </>
      ) : (
        <div className="mt-4 space-y-4">
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="border border-border p-2.5 rounded bg-muted/10">
              <span className="label-mono text-[10px] block">Surface Gravity</span>
              <span className="text-foreground font-mono text-sm mt-0.5 block">
                {body.gravity ?? "Variable / Microgravity"}
              </span>
            </div>
            <div className="border border-border p-2.5 rounded bg-muted/10">
              <span className="label-mono text-[10px] block">Orbital Period</span>
              <span className="text-foreground font-mono text-sm mt-0.5 block">
                {body.orbitalPeriod ?? "N/A (Deep Space)"}
              </span>
            </div>
          </div>

          {body.composition && body.composition.length > 0 && (
            <div>
              <div className="label-mono text-[10px] text-muted-foreground uppercase mb-2">
                Elemental Core & Crust
              </div>
              <div className="space-y-2">
                {body.composition.map((c) => (
                  <div key={c.element}>
                    <div className="flex justify-between text-xs text-foreground mb-1">
                      <span>{c.element}</span>
                      <span className="font-mono text-muted-foreground">{c.pct}%</span>
                    </div>
                    <div className="h-1.5 w-full bg-muted/40 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary/80 rounded-full"
                        style={{ width: `${c.pct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {body.atmosphere && body.atmosphere.length > 0 && (
            <div>
              <div className="label-mono text-[10px] text-muted-foreground uppercase mb-2">
                Atmospheric Composition
              </div>
              <div className="space-y-2">
                {body.atmosphere.map((a) => (
                  <div key={a.gas}>
                    <div className="flex justify-between text-xs text-foreground mb-1">
                      <span>{a.gas}</span>
                      <span className="font-mono text-muted-foreground">{a.pct}%</span>
                    </div>
                    <div className="h-1.5 w-full bg-muted/40 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-amber/80 rounded-full"
                        style={{ width: `${a.pct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {!body.composition && !body.atmosphere && (
            <div className="border border-border p-4 text-center rounded bg-muted/10">
              <p className="text-xs text-muted-foreground">
                Deep interstellar object. Spectroscopic readings indicate extreme plasma &
                gravitational phenomena.
              </p>
            </div>
          )}
        </div>
      )}

      <div className="mt-6 flex flex-col gap-2">
        <div className="flex gap-2">
          <Button onClick={onCloseUp} variant="cosmic" className="h-11 flex-1 text-xs">
            {closeUp ? <ArrowLeft className="size-3.5" /> : <Crosshair className="size-3.5" />}
            {closeUp ? "Zoom out" : "Investigate"}
          </Button>
          <Button onClick={onClose} variant="outline" className="h-11 text-xs">
            Release <ArrowUpRight className="size-3.5" />
          </Button>
        </div>
        {id !== "sun" && (
          <Button
            onClick={() => launchProbe(id)}
            disabled={isProbeActive}
            variant="outline"
            className="h-9 w-full text-xs gap-2 border-amber/40 text-amber hover:bg-amber/10 transition-colors"
          >
            <Orbit className="size-3.5" />
            {isProbeActive ? "📡 Autonomous Probe En Route..." : "Deploy Telemetry Probe (+150 XP)"}
          </Button>
        )}
        {id !== "sun" && !body.isComet && (
          <Button
            onClick={() => startSlingshot(id)}
            disabled={isSlingshotActive}
            variant="outline"
            className="h-9 w-full text-xs gap-2 border-sky-400/40 text-sky-400 hover:bg-sky-400/10 transition-colors"
          >
            <Rocket className="size-3.5" />
            {isSlingshotActive
              ? "🚀 Gravity Flyby In Progress..."
              : "Simulate Gravity Assist (+75 XP)"}
          </Button>
        )}
        {(id === "earth" || id === "moon" || id === "sun") && (
          <Button
            onClick={() => toggleEclipse("solar")}
            variant="outline"
            className={`h-9 w-full text-xs gap-2 transition-colors ${
              activeEclipse
                ? "border-amber text-amber bg-amber/15"
                : "border-border text-foreground hover:bg-secondary"
            }`}
          >
            <Moon className="size-3.5" />
            {activeEclipse ? "Aligning Solar Eclipse..." : "Simulate Solar Eclipse (+150 XP)"}
          </Button>
        )}
        <Button
          onClick={onCapturePostcard}
          variant="outline"
          className="h-9 w-full text-xs gap-2 border-border text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
        >
          <Camera className="size-3.5" />
          Capture Commemorative Postcard
        </Button>
      </div>
    </motion.aside>
  );
}

function GrandTourBanner({
  tourIndex,
  onPrev,
  onNext,
  onExit,
}: {
  tourIndex: number;
  onPrev: () => void;
  onNext: () => void;
  onExit: () => void;
}) {
  const current = GRAND_TOUR_STOPS[tourIndex]!;
  const body = BY_ID[current.id];

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 30 }}
      className="panel-glass pointer-events-auto fixed bottom-24 left-1/2 z-30 -translate-x-1/2 w-[min(calc(100vw-32px),620px)] rounded-xl border border-primary/40 p-5 shadow-2xl backdrop-blur-xl"
    >
      <div className="flex items-center justify-between text-xs mb-2">
        <span className="label-mono flex items-center gap-2 text-amber">
          <Compass className="size-3.5 animate-spin" style={{ animationDuration: "12s" }} />
          GRAND TOUR · STOP {tourIndex + 1} OF {GRAND_TOUR_STOPS.length}
        </span>
        <button
          onClick={onExit}
          className="label-mono text-muted-foreground hover:text-foreground text-[10px] px-2 py-0.5 border border-border rounded"
        >
          Exit Tour [ESC]
        </button>
      </div>

      <div className="display-title text-2xl text-foreground">{body?.name ?? current.id}</div>
      <p className="mt-1 text-xs text-muted-foreground leading-relaxed">{current.subtitle}</p>

      <div className="mt-4 flex items-center justify-between gap-3 pt-2 border-t border-border/50">
        <Button
          variant="outline"
          size="sm"
          disabled={tourIndex === 0}
          onClick={onPrev}
          className="h-8 text-xs gap-1"
        >
          <ChevronLeft className="size-3.5" /> Previous
        </Button>
        <div className="flex gap-1">
          {GRAND_TOUR_STOPS.map((_, i) => (
            <div
              key={i}
              className={`h-1 rounded-full transition-all ${
                i === tourIndex ? "w-4 bg-amber" : "w-1.5 bg-border"
              }`}
            />
          ))}
        </div>
        <Button variant="cosmic" size="sm" onClick={onNext} className="h-8 text-xs gap-1">
          {tourIndex === GRAND_TOUR_STOPS.length - 1 ? "Complete Tour" : "Next Stop"}{" "}
          <ChevronRight className="size-3.5" />
        </Button>
      </div>
    </motion.div>
  );
}

export function Experience() {
  const [entered, setEntered] = useState(false);
  const [sceneMounted, setSceneMounted] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);
  const [startupStep, setStartupStep] = useState(0);
  const [startupError, setStartupError] = useState<string | null>(null);
  const prepare = useCallback(() => {
    void loadScene().catch(() => {});
  }, []);
  const enter = useCallback(async () => {
    setEntered(true);
    try {
      const module = await loadScene();
      setStartupStep(1);
      await module.prepareSceneAssets();
      setStartupStep(2);
      setSceneMounted(true);
    } catch {
      setStartupError("The 3D engine could not load. Check your connection and try again.");
    }
  }, []);
  const rendererWarmed = useCallback(() => setStartupStep(3), []);
  const revealScene = useCallback(() => {
    setStartupStep(4);
    setSceneReady(true);
  }, []);
  const rendererFailed = useCallback(
    () => setStartupError("The graphics renderer could not start. Try reloading the observatory."),
    [],
  );
  const [selected, setSelected] = useState<string | null>(null);
  const [closeUp, setCloseUp] = useState(false);
  const [panel, setPanel] = useState<PanelId>(null);
  const [tourIndex, setTourIndex] = useState<number | null>(null);
  const [postcardOpen, setPostcardOpen] = useState(false);
  const [showSpeedSlider, setShowSpeedSlider] = useState(false);

  const {
    discovered,
    discover,
    xp,
    speed,
    setSpeed,
    isPaused,
    togglePause,
    showConstellations,
    toggleConstellations,
    showOrbits,
    toggleOrbits,
    sound,
    toggleSound,
    stardust,
    isRulerActive,
    rulerPoints,
    toggleRuler,
    clearRuler,
  } = useCosmos(
    useShallow((s) => ({
      discovered: s.discovered,
      discover: s.discover,
      xp: s.xp,
      speed: s.speed,
      setSpeed: s.setSpeed,
      isPaused: s.isPaused,
      togglePause: s.togglePause,
      showConstellations: s.showConstellations,
      toggleConstellations: s.toggleConstellations,
      showOrbits: s.showOrbits,
      toggleOrbits: s.toggleOrbits,
      sound: s.sound,
      toggleSound: s.toggleSound,
      stardust: s.stardust,
      isRulerActive: s.isRulerActive,
      rulerPoints: s.rulerPoints,
      toggleRuler: s.toggleRuler,
      clearRuler: s.clearRuler,
    })),
  );

  const rulerDist = useMemo(() => {
    if (rulerPoints[0] && rulerPoints[1]) {
      return calculateCosmicDistance(rulerPoints[0], rulerPoints[1]);
    }
    return null;
  }, [rulerPoints]);

  const speedTierLabel =
    speed < 0.5
      ? "Slow Mo"
      : speed <= 1.5
        ? "Real-Time"
        : speed <= 10
          ? "Time Lapse"
          : speed <= 40
            ? "Warp Dilation"
            : "⚡ HYPERDRIVE";

  const rank = rankFor(xp);
  const catalogueCount = discovered.filter((id) => BY_ID[id]).length;

  const select = useCallback(
    (id: string | null) => {
      setSelected(id);
      setCloseUp(false);
      if (id) discover(id);
    },
    [discover],
  );

  const travel = useCallback(
    (id: string) => {
      cosmicAudio.playWarpSound();
      setSelected(id);
      setCloseUp(false);
      discover(id);
    },
    [discover],
  );

  // Grand tour controller
  const startTour = useCallback(() => {
    setPanel(null);
    setTourIndex(0);
    const first = GRAND_TOUR_STOPS[0]!;
    travel(first.id);
  }, [travel]);

  const nextTourStop = useCallback(() => {
    if (tourIndex === null) return;
    if (tourIndex < GRAND_TOUR_STOPS.length - 1) {
      const nextIdx = tourIndex + 1;
      setTourIndex(nextIdx);
      travel(GRAND_TOUR_STOPS[nextIdx]!.id);
    } else {
      setTourIndex(null);
    }
  }, [tourIndex, travel]);

  const prevTourStop = useCallback(() => {
    if (tourIndex === null || tourIndex === 0) return;
    const prevIdx = tourIndex - 1;
    setTourIndex(prevIdx);
    travel(GRAND_TOUR_STOPS[prevIdx]!.id);
  }, [tourIndex, travel]);

  const exitTour = useCallback(() => {
    setTourIndex(null);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!sceneReady) return;
      const target = e.target;
      if (
        target instanceof HTMLElement &&
        target.closest("input, textarea, select, [contenteditable='true']")
      )
        return;
      if (entered && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPanel((current) => (current === "search" ? null : "search"));
      } else if (
        entered &&
        e.code === "Space" &&
        !panel &&
        !postcardOpen &&
        !(target instanceof HTMLElement && target.closest("button, a"))
      ) {
        e.preventDefault();
        togglePause();
      } else if (e.key === "Escape") {
        if (postcardOpen) setPostcardOpen(false);
        else if (panel) setPanel(null);
        else if (tourIndex !== null) exitTour();
        else if (closeUp) setCloseUp(false);
        else setSelected(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [entered, sceneReady, panel, closeUp, tourIndex, postcardOpen, togglePause, exitTour]);

  if (!entered) return <Entrance onEnter={enter} onPrepare={prepare} />;

  return (
    <MotionConfig reducedMotion="user">
      <div className="observatory-shell relative h-dvh w-full overflow-hidden bg-background">
        <div className="absolute inset-0">
          <Suspense fallback={null}>
            {sceneMounted && (
              <UniverseScene
                focusId={selected}
                selectedId={selected}
                closeUp={closeUp}
                onSelect={select}
                onReady={revealScene}
                onWarm={rendererWarmed}
                onStartupError={rendererFailed}
              />
            )}
          </Suspense>
        </div>

        <div
          inert={!sceneReady}
          aria-hidden={!sceneReady}
          className={`pointer-events-none absolute inset-0 z-10 transition-opacity duration-500 ${sceneReady ? "opacity-100" : "opacity-0"}`}
        >
          <div className="observatory-vignette pointer-events-none absolute inset-0 z-10" />

          {/* Top Bar */}
          <header className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-4 p-4 sm:p-7">
            <div>
              <div className="flex items-center gap-3">
                <Orbit className="size-6 shrink-0 text-amber" />
                <h1 className="display-title text-xl leading-none text-foreground sm:text-3xl">
                  Cosmic Observatory
                </h1>
              </div>
              <div className="label-mono mt-2 flex items-center gap-2">
                <span>Sol system & Deep Cosmos</span>
                {stardust > 0 && (
                  <span className="flex items-center gap-1 rounded bg-amber/15 px-2 py-0.5 text-[10px] text-amber border border-amber/30">
                    <Sparkles className="size-3" /> {stardust} Stardust
                  </span>
                )}
              </div>
            </div>
            <div className="w-24 shrink-0 sm:w-56 pointer-events-auto">
              <div className="flex flex-wrap items-baseline justify-between gap-1">
                <span className="label-mono">{rank.name}</span>
                <span className="text-xs text-foreground font-mono">{xp} XP</span>
              </div>
              <div className="mt-2">
                <Meter value={rank.progress} tone="amber" />
              </div>
              <div className="label-mono mt-2 text-right">
                {catalogueCount}/{TOTAL_CATALOGUE} catalogued
              </div>
            </div>
          </header>

          <div className="observatory-utilities pointer-events-auto absolute right-4 top-28 z-20 flex gap-2 sm:right-7">
            <Button
              variant="outline"
              onClick={() => setPanel("search")}
              className="utility-button gap-2"
              aria-label="Find a celestial object"
              aria-haspopup="dialog"
            >
              <Search className="size-4" />
              <span className="hidden sm:inline">Find an object</span>
              <kbd className="hidden text-[10px] text-muted-foreground lg:inline">Ctrl K</kbd>
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="utility-button"
              onClick={() => setPanel("settings")}
              aria-label="Display settings"
              aria-haspopup="dialog"
            >
              <Settings2 className="size-4" />
            </Button>
          </div>

          {/* Left Sector Badge & Interactive Simulation Controls */}
          <div
            className={`simulation-controls pointer-events-auto absolute bottom-28 left-4 sm:left-7 z-20 flex flex-col gap-3 ${selected || tourIndex !== null ? "simulation-controls-compact" : ""}`}
          >
            <div className="pointer-events-none hidden sm:block">
              <span className="label-mono text-amber">Sector 001 · Interstellar Atlas</span>
              <div className="display-title mt-0.5 text-2xl text-foreground/85">
                The Living Universe
              </div>
            </div>

            {/* Time Warp Floating Range Slider popup */}
            <AnimatePresence>
              {showSpeedSlider && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.95 }}
                  className="panel-glass flex flex-col gap-2 rounded-lg border border-amber/30 p-3 shadow-2xl backdrop-blur-md w-72"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="label-mono text-[10px] text-amber flex items-center gap-1 font-semibold">
                      <Gauge className="size-3" /> Time Warp: {speedTierLabel}
                    </span>
                    <span className="font-mono text-xs font-bold text-foreground">{speed}x</span>
                  </div>
                  <input
                    aria-label="Simulation speed"
                    type="range"
                    min="0.1"
                    max="100"
                    step="0.1"
                    value={speed}
                    onChange={(e) => setSpeed(parseFloat(e.target.value))}
                    className="accent-amber w-full h-1.5 bg-muted rounded-lg cursor-pointer"
                  />
                  <div className="flex justify-between text-[9px] text-muted-foreground font-mono">
                    <span>0.1x (Freeze)</span>
                    <span>1x (Earth)</span>
                    <span>20x (Warp)</span>
                    <span>100x (Hyper)</span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* HUD Quick Tools Panel */}
            <div className="panel-glass flex flex-wrap items-center gap-1.5 rounded-lg border border-border p-1.5 shadow-xl backdrop-blur-md">
              {/* Pause / Resume */}
              <Button
                variant="ghost"
                size="icon"
                onClick={togglePause}
                title={isPaused ? "Resume simulation (Space)" : "Pause simulation (Space)"}
                aria-label={isPaused ? "Resume simulation" : "Pause simulation"}
                className="size-8 text-foreground hover:bg-secondary"
              >
                {isPaused ? (
                  <Play className="size-3.5 fill-current" />
                ) : (
                  <Pause className="size-3.5 fill-current" />
                )}
              </Button>

              {/* Time Warp Presets & Slider Trigger */}
              <div className="flex items-center border-l border-r border-border px-1 gap-1">
                <button
                  onClick={() => setShowSpeedSlider((v) => !v)}
                  className={`label-mono px-2 py-0.5 text-[10px] rounded flex items-center gap-1 transition-colors ${
                    showSpeedSlider || speed >= 20
                      ? "bg-amber text-amber-950 font-bold shadow-sm"
                      : "bg-muted/30 text-foreground hover:bg-muted/60"
                  }`}
                  title="Continuous time warp slider"
                >
                  <Gauge className="size-3" />
                  <span>{speed}x</span>
                </button>
                {[0.25, 1, 5, 20].map((s) => (
                  <button
                    key={s}
                    onClick={() => setSpeed(s)}
                    className={`label-mono px-1.5 py-0.5 text-[10px] rounded transition-colors ${
                      speed === s
                        ? "bg-primary text-primary-foreground font-bold"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {s}x
                  </button>
                ))}
              </div>

              {/* Toggle Orbits */}
              <Button
                variant="ghost"
                size="icon"
                onClick={toggleOrbits}
                title={showOrbits ? "Hide orbital lines" : "Show orbital lines"}
                aria-label="Show orbital lines"
                aria-pressed={showOrbits}
                className={`size-8 ${showOrbits ? "text-primary" : "text-muted-foreground"}`}
              >
                {showOrbits ? <Eye className="size-3.5" /> : <EyeOff className="size-3.5" />}
              </Button>

              {/* Toggle Constellations */}
              <Button
                variant="ghost"
                size="icon"
                onClick={toggleConstellations}
                title={showConstellations ? "Hide constellations" : "Show constellations"}
                aria-label="Show constellations"
                aria-pressed={showConstellations}
                className={`size-8 ${showConstellations ? "text-amber" : "text-muted-foreground"}`}
              >
                <Sparkles className="size-3.5" />
              </Button>

              {/* Toggle Sound */}
              <Button
                variant="ghost"
                size="icon"
                onClick={toggleSound}
                title={sound ? "Mute ambient audio" : "Enable ambient cosmic synthesizer"}
                aria-label="Ambient audio"
                aria-pressed={sound}
                className={`size-8 ${sound ? "text-primary" : "text-muted-foreground"}`}
              >
                {sound ? <Volume2 className="size-3.5" /> : <VolumeX className="size-3.5" />}
              </Button>

              {/* Laser Distance Ruler */}
              <Button
                variant="ghost"
                size="icon"
                onClick={toggleRuler}
                title={isRulerActive ? "Disable Laser Ruler" : "Enable Astronomical Laser Ruler"}
                aria-label="Distance ruler"
                aria-pressed={isRulerActive}
                className={`size-8 ${isRulerActive ? "bg-amber/25 text-amber border border-amber/40" : "text-muted-foreground"}`}
              >
                <Ruler className="size-3.5" />
              </Button>

              {/* Postcard Creator */}
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setPostcardOpen(true)}
                title="Capture Commemorative Postcard"
                aria-label="Capture commemorative postcard"
                className="size-8 text-muted-foreground hover:text-foreground"
              >
                <Camera className="size-3.5" />
              </Button>

              {/* Grand Tour Trigger */}
              <Button
                variant="ghost"
                size="sm"
                onClick={startTour}
                aria-label="Start grand tour"
                className="h-8 gap-1.5 px-2.5 text-xs text-foreground hover:bg-secondary font-medium"
              >
                <Compass className="size-3.5 text-amber" />
                <span className="hidden sm:inline">Grand Tour</span>
              </Button>
            </div>
          </div>

          {/* Info Panel when body selected */}
          <AnimatePresence>
            {selected && (
              <InfoPanel
                key={selected}
                id={selected}
                closeUp={closeUp}
                onCloseUp={() => setCloseUp((c) => !c)}
                onClose={() => {
                  setSelected(null);
                  setCloseUp(false);
                }}
                onCapturePostcard={() => setPostcardOpen(true)}
              />
            )}
          </AnimatePresence>

          {/* Astronomical Laser Ruler Banner & Measurement Telemetry */}
          <AnimatePresence>
            {isRulerActive && (
              <div className="pointer-events-auto fixed top-20 left-1/2 z-30 -translate-x-1/2 rounded-full border border-amber/40 bg-background/90 px-4 py-1.5 shadow-2xl backdrop-blur-md">
                <div className="flex items-center gap-3 text-xs">
                  <span className="label-mono flex items-center gap-1.5 text-amber font-semibold">
                    <Ruler className="size-3.5 animate-pulse" />
                    ASTRONOMICAL LASER RULER
                  </span>
                  <span className="text-muted-foreground">
                    {!rulerPoints[0]
                      ? "Click any celestial body to set Point A"
                      : !rulerPoints[1]
                        ? `Point A: ${BY_ID[rulerPoints[0]]?.name || rulerPoints[0]}. Now click second body`
                        : "Measurement Active"}
                  </span>
                  <button
                    onClick={clearRuler}
                    className="label-mono text-[10px] text-muted-foreground hover:text-foreground underline ml-1"
                  >
                    Reset
                  </button>
                  <button
                    onClick={toggleRuler}
                    className="label-mono text-[10px] text-red-400 hover:text-red-300 ml-1"
                  >
                    Exit
                  </button>
                </div>
              </div>
            )}
          </AnimatePresence>

          <AnimatePresence>
            {isRulerActive && rulerDist && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 20 }}
                className="panel-glass pointer-events-auto fixed top-32 left-1/2 z-30 -translate-x-1/2 w-[min(calc(100vw-32px),460px)] rounded-xl border border-amber/40 p-4 shadow-2xl backdrop-blur-xl"
              >
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="label-mono text-amber">COSMIC DISTANCE TELEMETRY</span>
                  <button
                    onClick={clearRuler}
                    className="label-mono text-muted-foreground hover:text-foreground text-[10px]"
                  >
                    Clear [×]
                  </button>
                </div>
                <div className="display-title text-xl text-foreground">
                  {rulerDist.bodyAName} ↔ {rulerDist.bodyBName}
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                  <div className="border border-border p-2 rounded bg-muted/10">
                    <span className="label-mono text-[9px] block text-muted-foreground">
                      Astronomical Units
                    </span>
                    <span className="text-foreground font-mono text-sm font-semibold">
                      {rulerDist.distanceAU}
                    </span>
                  </div>
                  <div className="border border-border p-2 rounded bg-muted/10">
                    <span className="label-mono text-[9px] block text-muted-foreground">
                      Absolute Metric
                    </span>
                    <span className="text-foreground font-mono text-sm font-semibold">
                      {rulerDist.distanceKm}
                    </span>
                  </div>
                  <div className="border border-border p-2 rounded bg-muted/10">
                    <span className="label-mono text-[9px] block text-muted-foreground">
                      Light Travel Time (c)
                    </span>
                    <span className="text-amber font-mono text-xs font-semibold">
                      {rulerDist.lightTime}
                    </span>
                  </div>
                  <div className="border border-border p-2 rounded bg-muted/10">
                    <span className="label-mono text-[9px] block text-muted-foreground">
                      Voyager 1 Flight Duration
                    </span>
                    <span className="text-sky-400 font-mono text-xs font-semibold">
                      {rulerDist.voyagerTime}
                    </span>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Postcard Creator Modal */}
          <Suspense fallback={null}>
            {postcardOpen && (
              <PostcardModal
                isOpen={postcardOpen}
                onClose={() => setPostcardOpen(false)}
                bodyId={selected}
              />
            )}
          </Suspense>

          {/* Grand Tour Guidance Overlay */}
          <AnimatePresence>
            {tourIndex !== null && (
              <GrandTourBanner
                tourIndex={tourIndex}
                onPrev={prevTourStop}
                onNext={nextTourStop}
                onExit={exitTour}
              />
            )}
          </AnimatePresence>

          {/* Main Dock */}
          <nav
            aria-label="Observatory tools"
            className="cosmos-dock pointer-events-auto absolute bottom-5 left-1/2 z-20 flex w-[calc(100%-24px)] max-w-xl -translate-x-1/2 items-center gap-1 rounded-lg border border-border p-1.5 sm:bottom-7 sm:w-auto sm:gap-2 sm:p-2"
          >
            {NAV.map((n) => (
              <Button
                key={n.id}
                variant="ghost"
                aria-haspopup="dialog"
                onClick={() => {
                  if (tourIndex !== null) exitTour();
                  setPanel(n.id);
                }}
                className="h-12 min-w-0 flex-1 flex-col gap-1 px-2 text-[10px] text-muted-foreground hover:bg-secondary hover:text-foreground sm:h-11 sm:flex-row sm:gap-2 sm:px-4 sm:text-xs"
              >
                <n.icon className="size-4" />
                {n.label}
              </Button>
            ))}
          </nav>

          <DiscoveryOverlay />

          <Suspense
            fallback={
              panel ? (
                <Panel title="Opening observatory tools" onClose={() => setPanel(null)}>
                  <p role="status" className="text-sm text-muted-foreground">
                    Preparing your workspace…
                  </p>
                </Panel>
              ) : null
            }
          >
            <AnimatePresence>
              {panel === "journal" && (
                <Journal key="j" onClose={() => setPanel(null)} onTravel={travel} />
              )}
              {panel === "missions" && <Missions key="m" onClose={() => setPanel(null)} />}
              {panel === "build" && <WorldBuilder key="b" onClose={() => setPanel(null)} />}
              {panel === "observatory" && <Observatory key="o" onClose={() => setPanel(null)} />}
              {panel === "search" && (
                <ObjectNavigator
                  key="search"
                  onClose={() => setPanel(null)}
                  onTravel={(id) => {
                    exitTour();
                    travel(id);
                    setPanel(null);
                  }}
                />
              )}
              {panel === "settings" && (
                <DisplaySettings key="settings" onClose={() => setPanel(null)} />
              )}
            </AnimatePresence>
          </Suspense>

          {/* Preload catalogue names for SEO & accessibility */}
          <div className="sr-only">
            {BODIES.map((b) => (
              <span key={b.id}>{b.name}</span>
            ))}
          </div>
        </div>
        <AnimatePresence>
          {!sceneReady && (
            <motion.div
              key="scene-loading"
              className="fixed inset-0 z-50"
              initial={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.45 }}
            >
              <LoadingScreen step={startupStep} error={startupError} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
