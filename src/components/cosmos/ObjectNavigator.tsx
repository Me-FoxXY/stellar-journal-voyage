import { useState } from "react";
import { ArrowUpRight, Search, Sparkles } from "lucide-react";
import { BODIES, type Category } from "@/data/celestial";
import { useCosmos } from "@/store/cosmos";
import { Panel } from "./ui";

const FILTERS: (Category | "ALL")[] = [
  "ALL",
  "PLANETS",
  "MOONS",
  "STARS",
  "NEBULAE",
  "GALAXIES",
  "EXTREME",
];

export function ObjectNavigator({
  onClose,
  onTravel,
}: {
  onClose: () => void;
  onTravel: (id: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<Category | "ALL">("ALL");
  const discovered = useCosmos((s) => s.discovered);
  const term = query.trim().toLowerCase();
  const results = BODIES.filter(
    (body) =>
      (category === "ALL" || body.category === category) &&
      `${body.name} ${body.type} ${body.category} ${body.parent ?? ""}`
        .toLowerCase()
        .includes(term),
  );

  return (
    <Panel
      title="Where to next?"
      subtitle="Choose a destination. Follow your curiosity."
      onClose={onClose}
      wide
    >
      <label className="destination-search flex items-center gap-3 rounded-md border border-border bg-background/70 px-4">
        <Search className="size-4 shrink-0 text-amber" />
        <input
          data-autofocus
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          aria-label="Search celestial objects"
          placeholder="Search planets, moons, stars…"
          className="h-12 min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
        />
        <span className="hidden text-[10px] text-muted-foreground sm:block">ESC TO CLOSE</span>
      </label>
      <div className="my-5 flex flex-wrap gap-2" aria-label="Destination categories">
        {FILTERS.map((filter) => (
          <button
            key={filter}
            aria-pressed={category === filter}
            onClick={() => setCategory(filter)}
            className={`destination-filter label-mono rounded border px-3 py-2 ${category === filter ? "border-amber/60 bg-amber/10 text-amber" : "border-border hover:border-primary/60"}`}
          >
            {filter === "ALL" ? "All destinations" : filter.toLowerCase()}
          </button>
        ))}
      </div>
      <div role="status" className="label-mono mb-3">
        {results.length} {results.length === 1 ? "destination" : "destinations"} in range
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {results.map((body) => (
          <button
            key={body.id}
            onClick={() => onTravel(body.id)}
            className="destination-row group flex items-center gap-4 rounded-md border border-border px-4 py-4 text-left transition-colors hover:border-primary/60 hover:bg-secondary/40"
          >
            <span
              aria-hidden="true"
              className="destination-orb size-10 shrink-0 rounded-full"
              style={{
                background: `radial-gradient(circle at 30% 25%, ${body.accent}, ${body.color} 50%, #05060d 95%)`,
                boxShadow: `0 0 24px ${body.color}20`,
              }}
            />
            <span className="min-w-0 flex-1">
              <span className="block text-sm text-foreground">{body.name}</span>
              <span className="mt-1 block truncate text-xs text-muted-foreground">{body.type}</span>
              <span
                className={`mt-2 flex items-center gap-1 text-[10px] ${discovered.includes(body.id) ? "text-primary" : "text-amber"}`}
              >
                <Sparkles className="size-3" />
                {discovered.includes(body.id) ? "In your journal" : "Awaiting discovery"}
              </span>
            </span>
            <ArrowUpRight className="size-4 shrink-0 text-muted-foreground transition-colors group-hover:text-amber" />
          </button>
        ))}
      </div>
      {results.length === 0 && (
        <div className="py-12 text-center">
          <p className="display-title text-3xl">No signal found</p>
          <p className="mt-2 text-sm text-muted-foreground">
            Try another name or broaden your category.
          </p>
          <button
            className="mt-5 text-sm text-amber underline underline-offset-4"
            onClick={() => {
              setQuery("");
              setCategory("ALL");
            }}
          >
            Clear search and filters
          </button>
        </div>
      )}
    </Panel>
  );
}
