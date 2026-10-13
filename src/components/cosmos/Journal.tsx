import { useState } from "react";
import { BODIES, TOTAL_CATALOGUE, type Category } from "@/data/celestial";
import { useCosmos } from "@/store/cosmos";
import { Meter, Panel } from "./ui";
import { Button } from "@/components/ui/button";

const CATEGORIES: (Category | "ALL")[] = [
  "ALL",
  "STARS",
  "PLANETS",
  "MOONS",
  "GALAXIES",
  "NEBULAE",
  "EXTREME",
];

export function Journal({
  onClose,
  onTravel,
}: {
  onClose: () => void;
  onTravel: (id: string) => void;
}) {
  const discovered = useCosmos((s) => s.discovered);
  const [cat, setCat] = useState<Category | "ALL">("ALL");
  const list = BODIES.filter((b) => cat === "ALL" || b.category === cat);

  return (
    <Panel
      title="Cosmic Journal"
      subtitle={`${discovered.length} of ${TOTAL_CATALOGUE} objects catalogued`}
      onClose={onClose}
      wide
    >
      <div className="mb-6">
        <Meter value={discovered.length / TOTAL_CATALOGUE} />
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
            {c}
          </Button>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((b) => {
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
        })}
      </div>
    </Panel>
  );
}
