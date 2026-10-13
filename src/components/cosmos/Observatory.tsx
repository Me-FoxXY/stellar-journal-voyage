import { useMemo, useState } from "react";
import { BODIES, BY_ID, TOTAL_CATALOGUE, type CelestialBody } from "@/data/celestial";
import { MISSIONS, RANKS, rankFor, useCosmos } from "@/store/cosmos";
import { Meter, Panel } from "./ui";
import { Layers, Flame, Scale, Award, Info, Sparkles, Zap, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

type ObservatoryTab = "overview" | "scale" | "stellar";

// Stellar Life Cycle Models based on Initial Stellar Mass (Solar Masses M☉)
interface StellarEvolutionModel {
  massRange: string;
  category: string;
  lifetime: string;
  stages: {
    name: string;
    description: string;
    color: string;
    temp: string;
  }[];
  finalRemnant: string;
  remnantFact: string;
}

const STELLAR_MODELS: Record<string, StellarEvolutionModel> = {
  low: {
    massRange: "0.1 – 0.5 M☉ (Red Dwarf)",
    category: "Low Mass Star (e.g. Proxima Centauri)",
    lifetime: "Trillions of years (Exceeds current age of the Universe)",
    stages: [
      { name: "Nebular Collapse", description: "Slow gravitational accretion from cool hydrogen molecular gas.", color: "#818cf8", temp: "3,000 K" },
      { name: "Fully Convective Main Sequence", description: "Slowly fuses hydrogen to helium throughout its entire interior without a radiative core.", color: "#ef4444", temp: "3,200 K" },
      { name: "Blue Dwarf Stage", description: "Hypothetical final brightening phase once hydrogen fuel dwindles.", color: "#38bdf8", temp: "5,800 K" },
      { name: "White/Black Dwarf", description: "Direct cooling into an inert sphere of degenerated helium.", color: "#94a3b8", temp: "0 K" },
    ],
    finalRemnant: "Helium White Dwarf",
    remnantFact: "No red dwarf has lived long enough to exhaust its fuel yet—the universe is too young!",
  },
  medium: {
    massRange: "0.8 – 8.0 M☉ (Solar-Type)",
    category: "Intermediate Mass Star (e.g. The Sun, Sirius A)",
    lifetime: "10 Billion Years",
    stages: [
      { name: "Protostar", description: "Ignition of core hydrogen fusion via the proton-proton chain.", color: "#fbbf24", temp: "4,000 K" },
      { name: "Main Sequence", description: "Hydrostatic equilibrium converting 600M tonnes of hydrogen/sec into helium.", color: "#f59e0b", temp: "5,778 K" },
      { name: "Red Giant Branch", description: "Core contracts, outer envelope expands 200x, engulfing inner planetary orbits.", color: "#dc2626", temp: "3,100 K" },
      { name: "Planetary Nebula Ejection", description: "Pulsations blow off outer gaseous shells, revealing the incandescent carbon-oxygen core.", color: "#c084fc", temp: "100,000 K" },
    ],
    finalRemnant: "Carbon-Oxygen White Dwarf (e.g. Sirius B)",
    remnantFact: "Supported against gravity purely by electron degeneracy pressure; a teaspoon weighs 5 tonnes.",
  },
  high: {
    massRange: "8.0 – 25.0 M☉ (Massive Star)",
    category: "High Mass Supergiant (e.g. Betelgeuse, Rigel)",
    lifetime: "10 – 30 Million Years",
    stages: [
      { name: "Blue Supergiant", description: "Fierce core fusion fueled by the CNO cycle with high stellar winds.", color: "#60a5fa", temp: "25,000 K" },
      { name: "Red Supergiant", description: "Onion-skin concentric fusion burning helium, carbon, neon, oxygen, and silicon.", color: "#b91c1c", temp: "3,500 K" },
      { name: "Core Collapse Supernova (Type II)", description: "Iron core hits Chandrasekhar limit and collapses in 0.25 seconds; shockwave blasts the star apart.", color: "#f43f5e", temp: "100 Billion K" },
      { name: "Relativistic Shockwave", description: "Enriches the interstellar medium with gold, platinum, and heavy elements.", color: "#e879f9", temp: "1,000,000 K" },
    ],
    finalRemnant: "Neutron Star / Magnetar / Pulsar (e.g. Crab Pulsar)",
    remnantFact: "Spins hundreds of times per second with a density where atomic nuclei are crushed together.",
  },
  extreme: {
    massRange: "> 25.0 M☉ (Hypergiant)",
    category: "Extreme Monster Star (e.g. WR 102, Eta Carinae)",
    lifetime: "2 – 5 Million Years",
    stages: [
      { name: "Luminous Blue Variable", description: "Radiating near the Eddington luminosity limit, shedding massive shells of plasma.", color: "#38bdf8", temp: "35,000 K" },
      { name: "Wolf-Rayet Star", description: "Stripped core exposing bare nitrogen and carbon fusion zones.", color: "#a855f7", temp: "70,000 K" },
      { name: "Hypernova / Collapsar", description: "Core collapses with such violent gravity that even neutron degeneracy cannot resist.", color: "#f43f5e", temp: "Trillions K" },
      { name: "Singularity Formation", description: "Spacetime curves infinitely, punching a cosmic hole through reality.", color: "#000000", temp: "Absolute Zero" },
    ],
    finalRemnant: "Supermassive / Stellar Singularity (Black Hole)",
    remnantFact: "Spacetime boundary where escape velocity exceeds light speed; frame dragging warps time itself.",
  },
};

export function Observatory({ onClose }: { onClose: () => void }) {
  const [activeTab, setActiveTab] = useState<ObservatoryTab>("overview");
  const [stellarMassMode, setStellarMassMode] = useState<"low" | "medium" | "high" | "extreme">("medium");
  const [scaleFilter, setScaleFilter] = useState<"all" | "planets" | "stars">("all");

  const { discovered, missions, xp, sound, toggleSound, reset, stardust, customWorlds } = useCosmos();
  const rank = rankFor(xp);

  // Sorted celestial bodies for scale comparison
  const sortedScaleBodies = useMemo(() => {
    return BODIES.filter((b) => {
      if (scaleFilter === "planets") return b.category === "PLANETS" || b.category === "MOONS";
      if (scaleFilter === "stars") return b.category === "STARS" || b.id === "black-hole";
      return true;
    }).sort((a, b) => a.radiusKm - b.radiusKm);
  }, [scaleFilter]);

  const maxRadiusKm = sortedScaleBodies[sortedScaleBodies.length - 1]?.radiusKm || 1;

  const currentStellar = STELLAR_MODELS[stellarMassMode] ?? STELLAR_MODELS["medium"]!;

  return (
    <Panel
      title="Cosmic Observatory"
      subtitle={`Rank ${rank.level} · ${rank.name} · Observation Log`}
      onClose={onClose}
      wide
    >
      {/* Navigation Tabs */}
      <div className="mb-6 flex flex-wrap gap-2 border-b border-border pb-3">
        <button
          onClick={() => setActiveTab("overview")}
          className={`flex items-center gap-1.5 label-mono text-xs px-3 py-1.5 rounded transition-colors ${
            activeTab === "overview"
              ? "bg-primary text-primary-foreground font-semibold"
              : "text-muted-foreground hover:text-foreground hover:bg-muted/30"
          }`}
        >
          <Award className="size-3.5" /> Observatory Dossier
        </button>
        <button
          onClick={() => setActiveTab("scale")}
          className={`flex items-center gap-1.5 label-mono text-xs px-3 py-1.5 rounded transition-colors ${
            activeTab === "scale"
              ? "bg-primary text-primary-foreground font-semibold"
              : "text-muted-foreground hover:text-foreground hover:bg-muted/30"
          }`}
        >
          <Scale className="size-3.5" /> Relative Size Comparison
        </button>
        <button
          onClick={() => setActiveTab("stellar")}
          className={`flex items-center gap-1.5 label-mono text-xs px-3 py-1.5 rounded transition-colors ${
            activeTab === "stellar"
              ? "bg-primary text-primary-foreground font-semibold"
              : "text-muted-foreground hover:text-foreground hover:bg-muted/30"
          }`}
        >
          <Flame className="size-3.5" /> Stellar Life Cycle Sim
        </button>
      </div>

      {activeTab === "overview" && (
        <div className="grid gap-8 md:grid-cols-[1.1fr_1fr]">
          <div>
            <div className="flex items-end justify-between">
              <div className="display-title text-5xl text-foreground">{xp}</div>
              <div className="label-mono">Experience</div>
            </div>
            <div className="mt-4">
              <Meter value={rank.progress} tone="amber" />
              <div className="label-mono mt-2">
                {rank.next ? `Next rank: ${rank.next}` : "Maximum rank achieved"}
              </div>
            </div>

            <div className="mt-8 grid grid-cols-2 sm:grid-cols-5 gap-3">
              {[
                ["Objects", `${discovered.length}/${TOTAL_CATALOGUE}`],
                ["Missions", `${missions.length}/${MISSIONS.length}`],
                ["Rank", `${rank.level}/${RANKS.length}`],
                ["Stardust", `${stardust} pcs`],
                ["Custom Worlds", `${customWorlds?.length || 0} logged`],
              ].map(([l, v]) => (
                <div key={l} className="border-l border-border pl-3">
                  <div className="label-mono text-[10px]">{l}</div>
                  <div className="mt-1 text-sm font-mono text-foreground">{v}</div>
                </div>
              ))}
            </div>

            <div className="mt-8 flex flex-wrap gap-3">
              <button
                onClick={toggleSound}
                className="label-mono border border-border px-4 py-2.5 text-xs transition-colors hover:border-primary hover:text-foreground rounded"
              >
                Ambient synthesizer: {sound ? "ENABLED" : "MUTED"}
              </button>
              <button
                onClick={reset}
                className="label-mono border border-destructive/50 px-4 py-2.5 text-xs text-destructive transition-colors hover:bg-destructive/10 rounded"
              >
                Reset expedition
              </button>
            </div>
          </div>

          <div>
            <div className="label-mono mb-4 text-xs">Observatory Rank Progression</div>
            <ol className="space-y-3">
              {RANKS.map((r, i) => {
                const reached = xp >= r.xp;
                return (
                  <li key={r.name} className="flex items-center gap-3">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ background: reached ? "var(--amber)" : "var(--border)" }}
                    />
                    <span
                      className={`text-xs tracking-[0.15em] font-mono ${reached ? "text-foreground font-medium" : "text-muted-foreground"}`}
                    >
                      {i + 1}. {r.name}
                    </span>
                    <span className="label-mono ml-auto text-[10px]">{r.xp} XP</span>
                  </li>
                );
              })}
            </ol>

            <div className="label-mono mb-3 mt-8 text-xs">Recent Discoveries</div>
            <div className="flex flex-wrap gap-1.5">
              {discovered
                .slice()
                .reverse()
                .slice(0, 10)
                .map((d) => (
                  <span key={d} className="label-mono border border-border px-2.5 py-1 text-xs text-foreground bg-muted/15 rounded">
                    {BY_ID[d]?.name ?? d}
                  </span>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* 3.1: Relative Size Comparison Mode */}
      {activeTab === "scale" && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="display-title text-2xl text-foreground">Celestial Scale Lineup</h3>
              <p className="text-xs text-muted-foreground">
                All catalogued bodies aligned at authentic relative physical dimensions.
              </p>
            </div>
            <div className="flex gap-1.5">
              {(["all", "planets", "stars"] as const).map((filter) => (
                <button
                  key={filter}
                  onClick={() => setScaleFilter(filter)}
                  className={`label-mono px-3 py-1 text-[11px] rounded transition-colors uppercase ${
                    scaleFilter === filter
                      ? "bg-amber text-amber-950 font-bold"
                      : "border border-border text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {filter}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 max-h-[58vh] overflow-y-auto pr-1">
            {sortedScaleBodies.map((body) => {
              const earthRadius = 6371;
              const ratio = body.radiusKm / earthRadius;
              const ratioText =
                ratio < 0.01
                  ? `${(ratio * 100).toFixed(1)}% of Earth`
                  : ratio < 1
                  ? `${ratio.toFixed(2)}x Earth`
                  : `${Math.round(ratio).toLocaleString()}x Earth`;

              const isDiscovered = discovered.includes(body.id);

              return (
                <div
                  key={body.id}
                  className={`relative flex flex-col justify-between rounded-lg border p-4 transition-all ${
                    isDiscovered ? "border-border bg-muted/15 hover:border-primary/50" : "border-border/40 opacity-50 bg-black/20"
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="text-base font-semibold text-foreground flex items-center gap-1.5">
                        {body.name}
                        {isDiscovered && <Sparkles className="size-3 text-amber" />}
                      </div>
                      <div className="text-[10px] text-muted-foreground font-mono">{body.type}</div>
                    </div>
                    <div
                      className="size-8 rounded-full shadow-lg border border-white/20 shrink-0"
                      style={{
                        background: `radial-gradient(circle at 35% 35%, ${body.accent || body.color}, ${body.color})`,
                        boxShadow: `0 0 16px ${body.color}66`,
                      }}
                    />
                  </div>

                  <div className="mt-4 pt-3 border-t border-border/40 space-y-1.5">
                    <div className="flex justify-between text-xs font-mono">
                      <span className="text-muted-foreground">True Radius:</span>
                      <span className="text-foreground font-semibold">
                        {body.radiusKm.toLocaleString()} km
                      </span>
                    </div>
                    <div className="flex justify-between text-xs font-mono">
                      <span className="text-muted-foreground">Scale Ratio:</span>
                      <span className="text-amber font-semibold">{ratioText}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 3.2: Stellar Life Cycle Simulator */}
      {activeTab === "stellar" && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="display-title text-2xl text-foreground">Stellar Evolution Laboratory</h3>
              <p className="text-xs text-muted-foreground">
                Witness how initial stellar mass dictates the birth, fusion cycle, and ultimate cosmic graveyard of stars.
              </p>
            </div>

            {/* Mass branch selectors */}
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ["low", "Red Dwarf (0.1 M☉)"],
                  ["medium", "Solar Mass (1.0 M☉)"],
                  ["high", "Supergiant (15 M☉)"],
                  ["extreme", "Hypergiant (50 M☉)"],
                ] as const
              ).map(([mode, label]) => (
                <button
                  key={mode}
                  onClick={() => setStellarMassMode(mode)}
                  className={`label-mono px-3 py-1 text-[11px] rounded transition-colors ${
                    stellarMassMode === mode
                      ? "bg-amber text-amber-950 font-bold shadow-md"
                      : "border border-border text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Current Model Banner */}
          <div className="panel-glass rounded-lg border border-amber/30 p-4 bg-muted/15 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="label-mono text-xs text-amber font-semibold">{currentStellar.category}</div>
              <div className="text-xs text-muted-foreground mt-0.5">
                Stellar Lifespan: <span className="text-foreground font-mono font-medium">{currentStellar.lifetime}</span>
              </div>
            </div>
            <div className="border border-border/80 rounded px-3 py-1 bg-black/40">
              <span className="label-mono text-[10px] text-muted-foreground block">Final Remnant:</span>
              <span className="text-sky-300 font-mono text-xs font-bold">{currentStellar.finalRemnant}</span>
            </div>
          </div>

          {/* Evolutionary Sequence Progression */}
          <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-4">
            {currentStellar.stages.map((stage, idx) => (
              <div
                key={stage.name}
                className="relative rounded-lg border border-border p-4 bg-black/40 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="label-mono text-[9px] text-amber font-semibold">STAGE {idx + 1}</span>
                    <span
                      className="size-3 rounded-full"
                      style={{ backgroundColor: stage.color, boxShadow: `0 0 10px ${stage.color}` }}
                    />
                  </div>
                  <h4 className="text-sm font-semibold text-foreground mb-1">{stage.name}</h4>
                  <p className="text-xs text-muted-foreground leading-relaxed">{stage.description}</p>
                </div>
                <div className="mt-4 pt-2 border-t border-border/40 flex justify-between text-[10px] font-mono">
                  <span className="text-muted-foreground">Core Temp:</span>
                  <span className="text-foreground font-bold">{stage.temp}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Final Remnant Fact */}
          <div className="rounded-lg border border-primary/40 bg-primary/10 p-4 flex items-center gap-3">
            <Zap className="size-5 text-primary shrink-0" />
            <div className="text-xs text-foreground leading-relaxed">
              <strong className="text-primary font-semibold">Astrophysical Insight: </strong>
              {currentStellar.remnantFact}
            </div>
          </div>
        </div>
      )}
    </Panel>
  );
}
