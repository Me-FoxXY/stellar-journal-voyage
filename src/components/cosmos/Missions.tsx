import { useEffect } from "react";
import { BY_ID } from "@/data/celestial";
import { MISSIONS, useCosmos } from "@/store/cosmos";
import { Meter, Panel } from "./ui";

function progressFor(id: string, discovered: string[]) {
  switch (id) {
    case "visit-jupiter":
      return discovered.includes("jupiter") ? 1 : 0;
    case "three-moons":
      return discovered.filter((d) => BY_ID[d]?.category === "MOONS").length;
    case "red-giant":
      return discovered.some(
        (d) => BY_ID[d]?.type.includes("Supergiant") || BY_ID[d]?.type.includes("Red"),
      )
        ? 1
        : 0;
    case "nebula":
      return discovered.filter((d) => BY_ID[d]?.category === "NEBULAE").length ? 1 : 0;
    case "halley-comet":
      return discovered.includes("halley") ? 1 : 0;
    case "survey-asteroid-belt":
      return discovered.includes("ceres") ? 1 : 0;
    case "supermassive-blackhole":
      return discovered.includes("black-hole") ? 1 : 0;
    case "catch-meteor":
      return 0; // handled directly upon capturing shooting star
    default:
      return 0;
  }
}

const ACTION_MISSIONS = new Set([
  "habitable-world",
  "launch-probe",
  "catch-meteor",
  "slingshot-master",
  "measure-cosmos",
  "warp-speed",
  "cosmic-postcard",
  "eclipse-observer",
]);

export function Missions({ onClose }: { onClose: () => void }) {
  const { discovered, missions, completeMission } = useCosmos();

  useEffect(() => {
    MISSIONS.forEach((m) => {
      if (missions.includes(m.id) || ACTION_MISSIONS.has(m.id)) return;
      if (progressFor(m.id, discovered) >= m.target) completeMission(m.id, m.xp);
    });
  }, [discovered, missions, completeMission]);

  return (
    <Panel
      title="Mission Log"
      subtitle={`${missions.length} of ${MISSIONS.length} objectives complete`}
      onClose={onClose}
      wide
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {MISSIONS.map((m) => {
          const done = missions.includes(m.id);
          const raw = ACTION_MISSIONS.has(m.id)
            ? done
              ? 1
              : 0
            : progressFor(m.id, discovered);
          const ratio = done ? 1 : Math.min(1, raw / m.target);
          return (
            <div
              key={m.id}
              className={`flex flex-col rounded-lg border bg-muted/15 p-5 transition-colors ${done ? "border-primary/60" : "border-border"}`}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="text-sm font-medium text-foreground">{m.title}</div>
                <div
                  className="label-mono whitespace-nowrap"
                  style={{ color: done ? "var(--amber)" : undefined }}
                >
                  +{m.xp} XP
                </div>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-muted-foreground">{m.brief}</p>
              <div className="mt-auto pt-5">
                <Meter value={ratio} tone={done ? "amber" : "primary"} />
                <div className="label-mono mt-2">
                  {done ? "Objective complete" : `${Math.min(raw, m.target)} / ${m.target}`}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </Panel>
  );
}
