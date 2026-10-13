import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { useCosmos } from "@/store/cosmos";
import { Meter, Panel } from "./ui";

const STARS = [
  { id: "m", label: "RED DWARF", temp: 3200, lum: 0.05, color: "#ff7a55" },
  { id: "g", label: "SUN-LIKE", temp: 5700, lum: 1, color: "#ffd08a" },
  { id: "a", label: "BLUE GIANT", temp: 9600, lum: 25, color: "#a8c8ff" },
];

function Slider({
  label,
  value,
  min,
  max,
  step,
  unit,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  onChange: (v: number) => void;
}) {
  return (
    <label className="block">
      <div className="flex items-baseline justify-between">
        <span className="label-mono">{label}</span>
        <span className="text-xs text-foreground">
          {value}
          {unit}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-3 h-[3px] w-full cursor-pointer appearance-none bg-border accent-[var(--primary)]"
      />
    </label>
  );
}

export function WorldBuilder({ onClose }: { onClose: () => void }) {
  const registerWorld = useCosmos((s) => s.registerWorld);
  const [worldName, setWorldName] = useState("Nova Terra");
  const [registered, setRegistered] = useState(false);
  const [star, setStar] = useState(STARS[1]!);
  const [distance, setDistance] = useState(1);
  const [mass, setMass] = useState(1);
  const [atmosphere, setAtmosphere] = useState(60);
  const [water, setWater] = useState(70);

  const result = useMemo(() => {
    const flux = star.lum / (distance * distance);
    // Equilibrium-ish temperature in °C with a crude greenhouse term
    const eqK = 278.6 * Math.pow(flux, 0.25) + atmosphere * 0.45;
    const tempC = Math.round(eqK - 273.15);

    const tempScore = Math.max(0, 1 - Math.abs(tempC - 14) / 60);
    const massScore = Math.max(0, 1 - Math.abs(mass - 1) / 2.2);
    const atmScore = Math.max(0, 1 - Math.abs(atmosphere - 65) / 70);
    const waterScore = Math.max(0, 1 - Math.abs(water - 70) / 80);
    const score = Math.round(
      (tempScore * 0.4 + massScore * 0.22 + atmScore * 0.2 + waterScore * 0.18) * 100,
    );

    const verdict =
      score > 80
        ? "A living world. Oceans, stable climate, breathable skies."
        : score > 70
          ? "Habitable. Life could take hold along temperate coastlines."
          : score > 45
            ? "Marginal. Extremophiles only, clinging to niches."
            : tempC > 80
              ? "Runaway greenhouse. A Venusian furnace."
              : "Frozen and sterile. A world of ice and silence.";

    const surface =
      score > 70
        ? ["#2f6fbf", "#4fb37a"]
        : tempC > 80
          ? ["#c25a25", "#f0c065"]
          : tempC < -40
            ? ["#9fc6e6", "#e8f4ff"]
            : ["#8a7a68", "#c2ab92"];

    return { tempC, score, verdict, surface, flux };
  }, [star, distance, mass, atmosphere, water]);

  const habitable = result.score > 70;

  return (
    <Panel title="Build a World" subtitle="Planetary habitability simulator" onClose={onClose} wide>
      <div className="grid gap-10 md:grid-cols-[1fr_1fr]">
        <div className="space-y-7">
          <div>
            <div className="label-mono mb-3">Host star</div>
            <div className="grid grid-cols-3 gap-2">
              {STARS.map((s) => (
                <button
                  key={s.id}
                  onClick={() => {
                    setStar(s);
                    setRegistered(false);
                  }}
                  className={`border px-2 py-4 transition-colors ${
                    star.id === s.id ? "border-primary" : "border-border hover:border-primary/60"
                  }`}
                >
                  <span
                    className="mx-auto block h-6 w-6 rounded-full"
                    style={{ background: s.color, boxShadow: `0 0 22px ${s.color}` }}
                  />
                  <span className="label-mono mt-3 block">{s.label}</span>
                </button>
              ))}
            </div>
          </div>

          <Slider
            label="Orbital distance"
            value={distance}
            min={0.1}
            max={5}
            step={0.05}
            unit=" AU"
            onChange={(v) => {
              setDistance(v);
              setRegistered(false);
            }}
          />
          <Slider
            label="Planet mass"
            value={mass}
            min={0.1}
            max={5}
            step={0.1}
            unit=" M⊕"
            onChange={(v) => {
              setMass(v);
              setRegistered(false);
            }}
          />
          <Slider
            label="Atmosphere density"
            value={atmosphere}
            min={0}
            max={140}
            step={1}
            unit="%"
            onChange={(v) => {
              setAtmosphere(v);
              setRegistered(false);
            }}
          />
          <Slider
            label="Water coverage"
            value={water}
            min={0}
            max={100}
            step={1}
            unit="%"
            onChange={(v) => {
              setWater(v);
              setRegistered(false);
            }}
          />
        </div>

        <div>
          {/* Custom World Name Input */}
          <div className="mb-4">
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="world-designation" className="label-mono text-[11px] text-muted-foreground">
                Exoplanet Designation
              </label>
              <span className="text-[10px] font-mono text-primary/70">ARCHIVE CATALOGUE</span>
            </div>
            <input
              id="world-designation"
              type="text"
              value={worldName}
              maxLength={28}
              onChange={(e) => {
                setWorldName(e.target.value);
                setRegistered(false);
              }}
              placeholder="e.g. Nova Terra, Kepler-452c, Aurelia"
              className="w-full bg-secondary/30 border border-border px-3.5 py-2.5 text-sm text-foreground focus:outline-none focus:border-primary transition-colors font-mono rounded"
            />
          </div>

          <div className="relative flex h-52 items-center justify-center overflow-hidden border border-border">
            <div
              className="absolute inset-0"
              style={{
                background: `radial-gradient(circle at 70% 20%, ${star.color}22, transparent 60%)`,
              }}
            />
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 40, repeat: Infinity, ease: "linear" }}
              className="h-32 w-32 rounded-full"
              style={{
                background: `radial-gradient(circle at 34% 30%, ${result.surface[1]}, ${result.surface[0]} 70%)`,
                boxShadow: `inset -18px -10px 40px rgba(0,0,0,0.65), 0 0 60px ${star.color}55`,
                opacity: 0.2 + Math.min(1, atmosphere / 100) * 0.8,
              }}
            />
          </div>

          <div className="mt-5 grid grid-cols-3 gap-3">
            <div className="border-l border-border pl-3">
              <div className="label-mono text-[11px]">Surface temp</div>
              <div className="mt-1 text-sm font-mono text-foreground">{result.tempC} °C</div>
            </div>
            <div className="border-l border-border pl-3">
              <div className="label-mono text-[11px]">Stellar flux</div>
              <div className="mt-1 text-sm font-mono text-foreground">{result.flux.toFixed(2)} S⊕</div>
            </div>
            <div className="border-l border-border pl-3">
              <div className="label-mono text-[11px]">Gravity</div>
              <div className="mt-1 text-sm font-mono text-foreground">
                {(mass / Math.pow(mass, 2 / 3)).toFixed(2)} g
              </div>
            </div>
          </div>

          <div className="mt-5">
            <div className="flex items-baseline justify-between">
              <span className="label-mono">Habitability</span>
              <span className="display-title text-3xl text-foreground">{result.score}%</span>
            </div>
            <div className="mt-2.5">
              <Meter value={result.score / 100} tone={habitable ? "amber" : "violet"} />
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">{result.verdict}</p>
          </div>

          {registered && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-4 p-3 border border-emerald-500/40 bg-emerald-950/25 rounded flex items-center justify-between text-xs font-mono text-emerald-400"
            >
              <span>✓ "{worldName.trim() || "Nova Terra"}" archived in Observatory & Journal</span>
              <span className="text-amber-400 font-bold">+200 XP</span>
            </motion.div>
          )}

          <button
            disabled={!habitable || registered}
            onClick={() => {
              if (!habitable) return;
              registerWorld({
                name: worldName.trim() || "Nova Terra",
                starType: star.label,
                starColor: star.color,
                distance,
                mass,
                atmosphere,
                water,
                tempC: result.tempC,
                score: result.score,
                verdict: result.verdict,
                surface: result.surface as [string, string],
              });
              setRegistered(true);
            }}
            className={`label-mono mt-5 w-full border px-4 py-3.5 transition-all text-xs tracking-wider rounded font-mono ${
              registered
                ? "border-emerald-500/60 bg-emerald-950/30 text-emerald-300 cursor-default"
                : habitable
                  ? "border-primary bg-primary/10 hover:bg-primary/20 text-foreground cursor-pointer shadow-lg shadow-primary/10"
                  : "border-border text-muted-foreground opacity-45 cursor-not-allowed"
            }`}
          >
            {registered
              ? `✓ Registered "${worldName.trim() || "Nova Terra"}" (Adjust parameters to build another)`
              : habitable
                ? `Register "${worldName.trim() || "Nova Terra"}" with Observatory (+200 XP)`
                : "Habitability above 70% required to register"}
          </button>
        </div>
      </div>
    </Panel>
  );
}
