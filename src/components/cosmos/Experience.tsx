import { AnimatePresence, motion } from "framer-motion";
import { useCallback, useEffect, useState } from "react";
import { BODIES, BY_ID, TOTAL_CATALOGUE } from "@/data/celestial";
import { rankFor, useCosmos } from "@/store/cosmos";
import { cosmicAudio } from "@/lib/audio";
import { UniverseScene } from "./Scene";
import { Entrance } from "./Entrance";
import { Journal } from "./Journal";
import { Missions } from "./Missions";
import { Observatory } from "./Observatory";
import { WorldBuilder } from "./WorldBuilder";
import { Meter } from "./ui";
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
} from "lucide-react";
import { Button } from "@/components/ui/button";

type PanelId = "journal" | "missions" | "build" | "observatory" | null;

const NAV: { id: Exclude<PanelId, null>; label: string; icon: typeof BookOpen }[] = [
  { id: "journal", label: "Journal", icon: BookOpen },
  { id: "missions", label: "Missions", icon: Crosshair },
  { id: "build", label: "Build a world", icon: FlaskConical },
  { id: "observatory", label: "Observatory", icon: Telescope },
];

const GRAND_TOUR_STOPS = [
  { id: "sun", subtitle: "The radiant star anchoring our solar system with 99.8% of its mass." },
  { id: "mercury", subtitle: "Scorched, cratered realm enduring extreme thermal shifts in 3:2 resonance." },
  { id: "venus", subtitle: "A runaway greenhouse inferno shrouded in dense sulfuric clouds." },
  { id: "earth", subtitle: "Our fragile pale blue dot, bearing oceans and the gift of conscious life." },
  { id: "moon", subtitle: "Earth's tidal companion, recording four billion years of cosmic impacts." },
  { id: "mars", subtitle: "The rust-red desert world home to Olympus Mons and frozen polar caps." },
  { id: "ceres", subtitle: "Queen of the Asteroid Belt, hiding subterranean brine and bright salt deposits." },
  { id: "jupiter", subtitle: "Monarch of the planets, crowned by ancient swirling storms and volcanic Io." },
  { id: "saturn", subtitle: "The jewel of the solar system, encircled by shimmering rings of water ice." },
  { id: "uranus", subtitle: "The tilted ice giant rolling through the void on its side at 98 degrees." },
  { id: "neptune", subtitle: "The supersonic storm world raging on the perimeter of the planetary realm." },
  { id: "pluto", subtitle: "Dwarf planet of nitrogen glaciers and frozen methane peaks in the Kuiper Belt." },
  { id: "halley", subtitle: "Periodic icy messenger from the outer darkness, trailing a luminous ion tail." },
  { id: "betelgeuse", subtitle: "The dying red supergiant pulsating on Orion's shoulder awaiting its supernova." },
  { id: "sirius", subtitle: "The brightest star in Earth's sky, entwined with ultra-dense companion Sirius B." },
  { id: "black-hole", subtitle: "Sagittarius A*: 4 million solar masses warped into pure singularity at the galactic core." },
];

function DiscoveryOverlay() {
  const { pending, clearPending } = useCosmos();
  useEffect(() => {
    if (!pending) return;
    const t = setTimeout(clearPending, 3600);
    return () => clearTimeout(t);
  }, [pending, clearPending]);

  const body = pending ? BY_ID[pending] : null;

  return (
    <AnimatePresence>
      {body && (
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
              background: `radial-gradient(circle at 35% 30%, ${body.accent}, ${body.color})`,
              boxShadow: `0 0 70px ${body.color}88`,
            }}
          />
          <div className="label-mono mt-5" style={{ color: "var(--amber)" }}>
            New object catalogued
          </div>
          <div className="display-title mt-2 text-4xl text-foreground">{body.name}</div>
          <div className="label-mono mt-2">+100 XP</div>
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
}: {
  id: string;
  closeUp: boolean;
  onCloseUp: () => void;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<"notes" | "spectrometry">("notes");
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
      className="panel-glass pointer-events-auto cosmos-panel fixed bottom-24 right-3 z-20 max-h-[calc(100dvh-190px)] w-[min(calc(100vw-24px),390px)] overflow-y-auto rounded-lg p-6 sm:bottom-28 sm:right-6 sm:top-24"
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
            tab === "notes" ? "text-primary border-b-2 border-primary font-medium" : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <Layers className="size-3.5" /> Field Notes
        </button>
        <button
          onClick={() => setTab("spectrometry")}
          className={`flex items-center gap-1.5 label-mono text-xs pb-1 transition-colors ${
            tab === "spectrometry" ? "text-primary border-b-2 border-primary font-medium" : "text-muted-foreground hover:text-foreground"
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
              <span className="text-foreground font-mono text-sm mt-0.5 block">{body.gravity ?? "Variable / Microgravity"}</span>
            </div>
            <div className="border border-border p-2.5 rounded bg-muted/10">
              <span className="label-mono text-[10px] block">Orbital Period</span>
              <span className="text-foreground font-mono text-sm mt-0.5 block">{body.orbitalPeriod ?? "N/A (Deep Space)"}</span>
            </div>
          </div>

          {body.composition && body.composition.length > 0 && (
            <div>
              <div className="label-mono text-[10px] text-muted-foreground uppercase mb-2">Elemental Core & Crust</div>
              <div className="space-y-2">
                {body.composition.map((c) => (
                  <div key={c.element}>
                    <div className="flex justify-between text-xs text-foreground mb-1">
                      <span>{c.element}</span>
                      <span className="font-mono text-muted-foreground">{c.pct}%</span>
                    </div>
                    <div className="h-1.5 w-full bg-muted/40 rounded-full overflow-hidden">
                      <div className="h-full bg-primary/80 rounded-full" style={{ width: `${c.pct}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {body.atmosphere && body.atmosphere.length > 0 && (
            <div>
              <div className="label-mono text-[10px] text-muted-foreground uppercase mb-2">Atmospheric Composition</div>
              <div className="space-y-2">
                {body.atmosphere.map((a) => (
                  <div key={a.gas}>
                    <div className="flex justify-between text-xs text-foreground mb-1">
                      <span>{a.gas}</span>
                      <span className="font-mono text-muted-foreground">{a.pct}%</span>
                    </div>
                    <div className="h-1.5 w-full bg-muted/40 rounded-full overflow-hidden">
                      <div className="h-full bg-amber/80 rounded-full" style={{ width: `${a.pct}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {!body.composition && !body.atmosphere && (
            <div className="border border-border p-4 text-center rounded bg-muted/10">
              <p className="text-xs text-muted-foreground">Deep interstellar object. Spectroscopic readings indicate extreme plasma & gravitational phenomena.</p>
            </div>
          )}
        </div>
      )}

      <div className="mt-6 flex gap-2">
        <Button onClick={onCloseUp} variant="cosmic" className="h-11 flex-1 text-xs">
          {closeUp ? <ArrowLeft className="size-3.5" /> : <Crosshair className="size-3.5" />}
          {closeUp ? "Zoom out" : "Investigate"}
        </Button>
        <Button onClick={onClose} variant="outline" className="h-11 text-xs">
          Release <ArrowUpRight className="size-3.5" />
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
        <Button
          variant="cosmic"
          size="sm"
          onClick={onNext}
          className="h-8 text-xs gap-1"
        >
          {tourIndex === GRAND_TOUR_STOPS.length - 1 ? "Complete Tour" : "Next Stop"} <ChevronRight className="size-3.5" />
        </Button>
      </div>
    </motion.div>
  );
}

export function Experience() {
  const [entered, setEntered] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [closeUp, setCloseUp] = useState(false);
  const [panel, setPanel] = useState<PanelId>(null);
  const [tourIndex, setTourIndex] = useState<number | null>(null);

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
  } = useCosmos();

  const rank = rankFor(xp);

  const select = useCallback(
    (id: string | null) => {
      setSelected(id);
      setCloseUp(false);
      if (id) discover(id);
    },
    [discover],
  );

  const travel = useCallback((id: string) => {
    cosmicAudio.playWarpSound();
    setSelected(id);
    setCloseUp(false);
    discover(id);
  }, [discover]);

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
      if (e.code === "Space" && !panel) {
        e.preventDefault();
        togglePause();
      } else if (e.key === "Escape") {
        if (tourIndex !== null) exitTour();
        else if (panel) setPanel(null);
        else if (closeUp) setCloseUp(false);
        else setSelected(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [panel, closeUp, tourIndex, togglePause, exitTour]);

  if (!entered) return <Entrance onEnter={() => setEntered(true)} />;

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-background">
      <div className="absolute inset-0">
        <UniverseScene
          focusId={selected}
          selectedId={selected}
          closeUp={closeUp}
          onSelect={select}
        />
      </div>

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
            {discovered.length}/{TOTAL_CATALOGUE} catalogued
          </div>
        </div>
      </header>

      {/* Left Sector Badge & Interactive Simulation Controls */}
      <div className="pointer-events-auto absolute bottom-28 left-4 sm:left-7 z-20 flex flex-col gap-3">
        <div className="pointer-events-none hidden sm:block">
          <span className="label-mono text-amber">Sector 001 · Interstellar Atlas</span>
          <div className="display-title mt-0.5 text-2xl text-foreground/85">The Living Universe</div>
        </div>

        {/* HUD Quick Tools Panel */}
        <div className="panel-glass flex flex-wrap items-center gap-1.5 rounded-lg border border-border p-1.5 shadow-xl backdrop-blur-md">
          {/* Pause / Resume */}
          <Button
            variant="ghost"
            size="icon"
            onClick={togglePause}
            title={isPaused ? "Resume simulation (Space)" : "Pause simulation (Space)"}
            className="size-8 text-foreground hover:bg-secondary"
          >
            {isPaused ? <Play className="size-3.5 fill-current" /> : <Pause className="size-3.5 fill-current" />}
          </Button>

          {/* Speed Presets */}
          <div className="flex items-center border-l border-r border-border px-1 gap-1">
            {[0.25, 1, 5, 20].map((s) => (
              <button
                key={s}
                onClick={() => setSpeed(s)}
                className={`label-mono px-1.5 py-0.5 text-[10px] rounded transition-colors ${
                  speed === s ? "bg-primary text-primary-foreground font-bold" : "text-muted-foreground hover:text-foreground"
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
            className={`size-8 ${sound ? "text-primary" : "text-muted-foreground"}`}
          >
            {sound ? <Volume2 className="size-3.5" /> : <VolumeX className="size-3.5" />}
          </Button>

          {/* Grand Tour Trigger */}
          <Button
            variant="ghost"
            size="sm"
            onClick={startTour}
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
          />
        )}
      </AnimatePresence>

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

      <AnimatePresence>
        {panel === "journal" && (
          <Journal key="j" onClose={() => setPanel(null)} onTravel={travel} />
        )}
        {panel === "missions" && <Missions key="m" onClose={() => setPanel(null)} />}
        {panel === "build" && <WorldBuilder key="b" onClose={() => setPanel(null)} />}
        {panel === "observatory" && <Observatory key="o" onClose={() => setPanel(null)} />}
      </AnimatePresence>

      {/* Preload catalogue names for SEO & accessibility */}
      <div className="sr-only">
        {BODIES.map((b) => (
          <span key={b.id}>{b.name}</span>
        ))}
      </div>
    </div>
  );
}
