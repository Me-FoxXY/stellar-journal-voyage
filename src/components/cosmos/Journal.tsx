import { useState } from "react";
import { useShallow } from "zustand/react/shallow";
import { BODIES, TOTAL_CATALOGUE, type Category } from "@/data/celestial";
import { useCosmos } from "@/store/cosmos";
import { Meter, Panel } from "./ui";
import { Button } from "@/components/ui/button";

const CATEGORIES: (Category | "ALL" | "CUSTOM WORLDS")[] = [
  "ALL",
  "STARS",
  "PLANETS",
  "MOONS",
  "GALAXIES",
  "NEBULAE",
  "EXTREME",
  "CUSTOM WORLDS",
];

export function Journal({
  onClose,
  onTravel,
}: {
  onClose: () => void;
  onTravel: (id: string) => void;
}) {
  const { discovered, customWorlds } = useCosmos(
    useShallow((s) => ({ discovered: s.discovered, customWorlds: s.customWorlds })),
  );
  const catalogueCount = BODIES.filter((body) => discovered.includes(body.id)).length;
  const [cat, setCat] = useState<Category | "ALL" | "CUSTOM WORLDS">("ALL");
  const list = BODIES.filter((b) => cat === "ALL" || b.category === cat);
  const worlds = customWorlds ?? [];

  return (
    <Panel
      title="Cosmic Journal"
      subtitle={`${catalogueCount} of ${TOTAL_CATALOGUE} celestial bodies catalogued${worlds.length > 0 ? ` · ${worlds.length} custom ${worlds.length === 1 ? "world" : "worlds"} logged` : ""}`}
      onClose={onClose}
      wide
    >
      <div className="mb-6">
        <Meter value={catalogueCount / TOTAL_CATALOGUE} />
      </div>

      <div className="mb-6 flex flex-wrap gap-2">
        {CATEGORIES.map((c) => (
          <Button
            variant="ghost"
            key={c}
            aria-pressed={cat === c}
            onClick={() => setCat(c)}
            className={`label-mono border px-3 py-2 transition-colors ${
              cat === c ? "border-primary text-foreground" : "border-border hover:border-primary/60"
            }`}
          >
            {c === "CUSTOM WORLDS" && worlds.length > 0 ? `CUSTOM WORLDS (${worlds.length})` : c}
          </Button>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {cat === "CUSTOM WORLDS" ? (
          worlds.length === 0 ? (
            <div className="col-span-full py-12 text-center border border-dashed border-border/70 rounded-lg p-8">
              <div className="mx-auto h-12 w-12 rounded-full border border-primary/40 flex items-center justify-center text-primary mb-3 text-xl">
                ✦
              </div>
              <div className="font-mono text-sm text-foreground">
                No Custom Worlds Registered Yet
              </div>
              <p className="mt-2 text-xs text-muted-foreground max-w-md mx-auto leading-relaxed">
                Synthesize and calibrate viable exoplanets in the World Builder simulator. Reach
                above 70% habitability to archive your discoveries here with the observatory!
              </p>
            </div>
          ) : (
            worlds.map((w) => (
              <div
                key={w.id}
                className="group relative h-auto min-h-40 flex flex-col items-start justify-start overflow-hidden rounded-lg border border-border/80 bg-secondary/20 p-5 text-left transition-all hover:border-primary/80 hover:bg-secondary/40"
              >
                <div className="flex items-center justify-between w-full">
                  <div
                    className="h-9 w-9 rounded-full transition-transform group-hover:scale-110"
                    style={{
                      background: `radial-gradient(circle at 35% 30%, ${w.surface[1]}, ${w.surface[0]})`,
                      boxShadow: `0 0 16px ${w.starColor}60`,
                    }}
                  />
                  <span className="label-mono text-[10px] px-2 py-0.5 rounded border border-emerald-500/50 bg-emerald-950/30 text-emerald-400">
                    {w.score}% HABITABLE
                  </span>
                </div>
                <div className="mt-3 text-sm text-foreground font-semibold flex items-center justify-between w-full">
                  <span className="font-mono tracking-wider">{w.name.toUpperCase()}</span>
                  <span className="label-mono text-[10px] text-muted-foreground">
                    {w.createdAt}
                  </span>
                </div>
                <div className="label-mono mt-1 text-[11px] text-primary/80">
                  Host: {w.starType} · Orbit: {w.distance} AU · Temp: {w.tempC} °C
                </div>
                <div className="mt-2 text-[10px] font-mono text-muted-foreground">
                  Mass: {w.mass} M⊕ · Atm: {w.atmosphere}% · Water: {w.water}%
                </div>
                <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                  {w.verdict}
                </p>
              </div>
            ))
          )
        ) : (
          list.map((b) => {
            const found = discovered.includes(b.id);
            return (
              <Button
                variant="ghost"
                key={b.id}
                onClick={() => {
                  onTravel(b.id);
                  onClose();
                }}
                className={`group relative h-auto min-h-40 flex-col items-start justify-start whitespace-normal overflow-hidden rounded-lg border p-5 text-left transition-all ${
                  found
                    ? "border-border hover:border-primary/80 hover:bg-secondary/40"
                    : "border-border/60 bg-muted/20 hover:border-amber/60 hover:bg-amber/5"
                }`}
              >
                <div
                  className="h-8 w-8 rounded-full transition-transform group-hover:scale-110"
                  style={{
                    background: found
                      ? `radial-gradient(circle at 35% 30%, ${b.accent}, ${b.color})`
                      : "var(--muted)",
                    boxShadow: found ? `0 0 16px ${b.color}40` : undefined,
                  }}
                />
                <div className="mt-3 text-sm text-foreground flex items-center justify-between w-full">
                  <span>{found ? b.name.toUpperCase() : "UNIDENTIFIED ANOMALY"}</span>
                  <span className="text-[10px] text-primary opacity-0 group-hover:opacity-100 transition-opacity">
                    {found ? "Travel →" : "Scan →"}
                  </span>
                </div>
                <div className="label-mono mt-1 text-[11px] text-muted-foreground">
                  {found ? b.type : b.unlock}
                </div>
                {found ? (
                  <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                    {b.description}
                  </p>
                ) : (
                  <p className="mt-3 text-[11px] leading-relaxed text-amber/80 font-mono">
                    [Coordinates detected · Click to initiate sensor lock]
                  </p>
                )}
              </Button>
            );
          })
        )}
      </div>
    </Panel>
  );
}
