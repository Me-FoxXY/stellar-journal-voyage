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
              disabled={!found}
              onClick={() => {
                onTravel(b.id);
                onClose();
              }}
              className={`group relative h-auto min-h-40 flex-col items-start justify-start whitespace-normal overflow-hidden rounded-lg border p-5 text-left transition-all ${
                found
                  ? "border-border hover:border-primary/70"
                  : "border-border/50 bg-muted/20 disabled:opacity-75"
              }`}
            >
              <div
                className="h-8 w-8 rounded-full"
                style={{
                  background: found
                    ? `radial-gradient(circle at 35% 30%, ${b.accent}, ${b.color})`
                    : "var(--muted)",
                }}
              />
              <div className="mt-3 text-sm text-foreground">
                {found ? b.name.toUpperCase() : "UNIDENTIFIED"}
              </div>
              <div className="label-mono mt-1">{found ? b.type : b.unlock}</div>
              {found && (
                <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                  {b.description}
                </p>
              )}
            </Button>
          );
        })}
      </div>
    </Panel>
  );
}
