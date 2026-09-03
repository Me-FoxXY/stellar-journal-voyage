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

type PanelId = "journal" | "missions" | "build" | "observatory" | null;

const NAV: { id: Exclude<PanelId, null>; label: string }[] = [
  { id: "journal", label: "JOURNAL" },
  { id: "missions", label: "MISSIONS" },
  { id: "build", label: "BUILD A WORLD" },
  { id: "observatory", label: "OBSERVATORY" },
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
          className="pointer-events-none fixed left-1/2 top-24 z-40 -translate-x-1/2 text-center"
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
    body.radiusKm > 1e6 ? `${body.radiusKm.toExponential(2)} km` : `${body.radiusKm.toLocaleString()} km`;

  return (
    <motion.aside
      initial={{ opacity: 0, x: 40 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 40 }}
      transition={{ duration: 0.5, ease: [0.2, 0.7, 0.2, 1] }}
      className="panel-glass pointer-events-auto fixed bottom-28 right-4 top-24 z-20 w-[min(92vw,360px)] overflow-y-auto rounded-lg p-6 sm:right-6"
    >
      <div className="label-mono">{body.category}</div>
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
        <button
          onClick={onCloseUp}
          className="label-mono flex-1 border border-primary/50 px-3 py-3 transition-colors hover:bg-primary/10 hover:text-foreground"
        >
          {closeUp ? "Zoom out" : "Investigate"}
        </button>
        <button
          onClick={onClose}
          className="label-mono border border-border px-3 py-3 transition-colors hover:border-primary"
        >
          Release
        </button>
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

  const travel = useCallback(
    (id: string) => {
      const body = BY_ID[id];
      if (!body?.orbitRadius && body?.category !== "STARS" && !body?.parent) return;
      setSelected(id);
      setCloseUp(false);
    },
    [],
  );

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
    <div className="relative h-screen w-screen overflow-hidden bg-background">
      <div className="absolute inset-0">
        <UniverseScene focusId={selected} selectedId={selected} closeUp={closeUp} onSelect={select} />
      </div>

      {/* vignette */}
      <div
        className="pointer-events-none absolute inset-0 z-10"
        style={{ background: "radial-gradient(ellipse at center, transparent 45%, rgba(2,3,8,0.75) 100%)" }}
      />

      {/* top bar */}
      <header className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-4 p-5 sm:p-7">
        <div>
          <h1 className="display-title text-2xl leading-none text-foreground sm:text-3xl">COSMIC OBSERVATORY</h1>
          <div className="label-mono mt-2">Live sky · Solar system view</div>
        </div>
        <div className="w-40 sm:w-56">
          <div className="flex items-baseline justify-between">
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

      {/* selection hint */}
      {!selected && (
        <div className="pointer-events-none absolute left-1/2 top-1/2 z-10 -translate-x-1/2 translate-y-[34vh] text-center">
          <div className="label-mono animate-cosmic-pulse">Drag to look around · Click a world to observe it</div>
        </div>
      )}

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

      {/* nav */}
      <nav className="pointer-events-auto absolute inset-x-0 bottom-0 z-20 flex flex-wrap items-center justify-center gap-2 p-5 sm:gap-3 sm:p-7">
        {NAV.map((n) => (
          <button
            key={n.id}
            onClick={() => setPanel(n.id)}
            className="label-mono panel-glass rounded-full px-5 py-3 transition-all duration-300 hover:text-foreground hover:tracking-[0.3em]"
          >
            {n.label}
          </button>
        ))}
      </nav>

      <DiscoveryOverlay />

      <AnimatePresence>
        {panel === "journal" && <Journal key="j" onClose={() => setPanel(null)} onTravel={travel} />}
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
