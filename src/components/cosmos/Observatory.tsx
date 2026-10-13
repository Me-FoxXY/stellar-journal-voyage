import { BY_ID, TOTAL_CATALOGUE } from "@/data/celestial";
import { MISSIONS, RANKS, rankFor, useCosmos } from "@/store/cosmos";
import { Meter, Panel } from "./ui";

export function Observatory({ onClose }: { onClose: () => void }) {
  const { discovered, missions, xp, sound, toggleSound, reset, stardust } = useCosmos();
  const rank = rankFor(xp);

  return (
    <Panel
      title="My Observatory"
      subtitle={`Rank ${rank.level} · ${rank.name}`}
      onClose={onClose}
      wide
    >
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

          <div className="mt-8 grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              ["Objects", `${discovered.length}/${TOTAL_CATALOGUE}`],
              ["Missions", `${missions.length}/${MISSIONS.length}`],
              ["Rank", `${rank.level}/${RANKS.length}`],
              ["Stardust", `${stardust} pieces`],
            ].map(([l, v]) => (
              <div key={l} className="border-l border-border pl-3">
                <div className="label-mono">{l}</div>
                <div className="mt-1 text-sm text-foreground">{v}</div>
              </div>
            ))}
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <button
              onClick={toggleSound}
              className="label-mono border border-border px-4 py-3 transition-colors hover:border-primary hover:text-foreground"
            >
              Ambient sound: {sound ? "on" : "off"}
            </button>
            <button
              onClick={reset}
              className="label-mono border border-destructive/50 px-4 py-3 text-destructive transition-colors hover:bg-destructive/10"
            >
              Reset expedition
            </button>
          </div>
        </div>

        <div>
          <div className="label-mono mb-4">Rank progression</div>
          <ol className="space-y-3">
            {RANKS.map((r, i) => {
              const reached = xp >= r.xp;
              return (
                <li key={r.name} className="flex items-center gap-4">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ background: reached ? "var(--amber)" : "var(--border)" }}
                  />
                  <span
                    className={`text-xs tracking-[0.2em] ${reached ? "text-foreground" : "text-muted-foreground"}`}
                  >
                    {i + 1}. {r.name}
                  </span>
                  <span className="label-mono ml-auto">{r.xp} XP</span>
                </li>
              );
            })}
          </ol>

          <div className="label-mono mb-3 mt-8">Recent discoveries</div>
          <div className="flex flex-wrap gap-2">
            {discovered
              .slice()
              .reverse()
              .slice(0, 10)
              .map((d) => (
                <span key={d} className="label-mono border border-border px-3 py-2 text-foreground">
                  {BY_ID[d]?.name ?? d}
                </span>
              ))}
          </div>
        </div>
      </div>
    </Panel>
  );
}
