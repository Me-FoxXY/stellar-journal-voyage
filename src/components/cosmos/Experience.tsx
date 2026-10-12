import { AnimatePresence, motion } from "framer-motion";
import { useCallback, useEffect, useState } from "react";
import { BODIES, BY_ID, TOTAL_CATALOGUE } from "@/data/celestial";
import { rankFor, useCosmos } from "@/store/cosmos";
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
} from "lucide-react";
import { Button } from "@/components/ui/button";

type PanelId = "journal" | "missions" | "build" | "observatory" | null;

const NAV: { id: Exclude<PanelId, null>; label: string; icon: typeof BookOpen }[] = [
  { id: "journal", label: "Journal", icon: BookOpen },
  { id: "missions", label: "Missions", icon: Crosshair },
  { id: "build", label: "Build a world", icon: FlaskConical },
  { id: "observatory", label: "Observatory", icon: Telescope },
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
          className="pointer-events-none fixed left-1/2 top-24 z-20 -translate-x-1/2 text-center"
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
      className="panel-glass pointer-events-auto cosmos-panel fixed bottom-24 right-3 z-20 max-h-[calc(100dvh-190px)] w-[min(calc(100vw-24px),360px)] overflow-y-auto rounded-lg p-6 sm:bottom-28 sm:right-6 sm:top-24"
    >
      <div className="flex items-center justify-between">
        <span className="label-mono text-amber">{body.category} / field notes</span>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Close object details"
          title="Close object details"
          onClick={onClose}
        >
          <X />
        </Button>
      </div>
      <h2 className="display-title mt-2 text-4xl text-foreground">{body.name}</h2>
      <div className="label-mono mt-2">{body.type}</div>

      <p className="mt-5 text-sm leading-relaxed text-muted-foreground">{body.description}</p>

      <div className="mt-6 grid grid-cols-2 gap-4">
        {[
          ["Radius", radius],
          ["Temperature", body.temperature],
          ["Distance", body.distance],
          ["Discovery", body.discovery],
        ].map(([l, v]) => (
          <div key={l} className="border-l border-border pl-3">
            <div className="label-mono">{l}</div>
            <div className="mt-1 text-xs leading-relaxed text-foreground">{v}</div>
          </div>
        ))}
      </div>

      <div className="mt-6 border border-border p-4">
        <div className="label-mono" style={{ color: "var(--amber)" }}>
          Did you know
        </div>
        <p className="mt-2 text-xs leading-relaxed text-foreground">{body.fact}</p>
      </div>

      <div className="mt-6 flex gap-2">
        <Button onClick={onCloseUp} variant="cosmic" className="h-11 flex-1 text-xs">
          {closeUp ? <ArrowLeft /> : <Crosshair />}
          {closeUp ? "Zoom out" : "Investigate"}
        </Button>
        <Button onClick={onClose} variant="outline" className="h-11 text-xs">
          Release <ArrowUpRight />
        </Button>
      </div>
    </motion.aside>
  );
}

export function Experience() {
  const [entered, setEntered] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [closeUp, setCloseUp] = useState(false);
  const [panel, setPanel] = useState<PanelId>(null);
  const { discovered, discover, xp } = useCosmos();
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
    const body = BY_ID[id];
    if (!body?.orbitRadius && body?.category !== "STARS" && !body?.parent) return;
    setSelected(id);
    setCloseUp(false);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (panel) setPanel(null);
        else if (closeUp) setCloseUp(false);
        else setSelected(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [panel, closeUp]);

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

      {/* top bar */}
      <header className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-4 p-4 sm:p-7">
        <div>
          <div className="flex items-center gap-3">
            <Orbit className="size-6 shrink-0 text-amber" />
            <h1 className="display-title text-xl leading-none text-foreground sm:text-3xl">
              Cosmic Observatory
            </h1>
          </div>
          <div className="label-mono mt-2">Sol system / Live sky</div>
        </div>
        <div className="w-24 shrink-0 sm:w-56">
          <div className="flex flex-wrap items-baseline justify-between gap-1">
            <span className="label-mono">{rank.name}</span>
            <span className="text-xs text-foreground">{xp} XP</span>
          </div>
          <div className="mt-2">
            <Meter value={rank.progress} tone="amber" />
          </div>
          <div className="label-mono mt-2 text-right">
            {discovered.length}/{TOTAL_CATALOGUE} catalogued
          </div>
        </div>
      </header>

      <div className="pointer-events-none absolute bottom-28 left-6 z-10 hidden sm:block">
        <span className="label-mono text-amber">Sector 001</span>
        <div className="display-title mt-1 text-3xl text-foreground/75">The Solar System</div>
      </div>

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

      <nav
        aria-label="Observatory tools"
        className="cosmos-dock pointer-events-auto absolute bottom-5 left-1/2 z-20 flex w-[calc(100%-24px)] max-w-xl -translate-x-1/2 items-center gap-1 rounded-lg border border-border p-1.5 sm:bottom-7 sm:w-auto sm:gap-2 sm:p-2"
      >
        {NAV.map((n) => (
          <Button
            key={n.id}
            variant="ghost"
            aria-haspopup="dialog"
            onClick={() => setPanel(n.id)}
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

      {/* preload catalogue names for SEO-ish crawlers */}
      <div className="sr-only">
        {BODIES.map((b) => (
          <span key={b.id}>{b.name}</span>
        ))}
      </div>
    </div>
  );
}
