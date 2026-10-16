import { Check, Gauge, Leaf, Monitor } from "lucide-react";
import { QUALITY_CONFIGS, useQuality, type QualityTier } from "@/lib/quality";
import { Panel } from "./ui";

export function DisplaySettings({ onClose }: { onClose: () => void }) {
  const { config, manualTier, setManualTier, useAutomatic } = useQuality();
  return (
    <Panel title="Make space yours." subtitle="Display / performance" onClose={onClose}>
      <div className="mb-6 flex items-center gap-3 border-b border-border pb-5">
        <Gauge className="size-5 text-amber" />
        <div>
          <p className="text-sm text-foreground">Currently rendering at {config.label}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {manualTier === null
              ? "Automatically adapts to keep exploration responsive."
              : "Your preferred detail level is active."}
          </p>
        </div>
      </div>
      <div className="space-y-2" role="group" aria-label="Graphics quality">
        <button
          onClick={useAutomatic}
          aria-pressed={manualTier === null}
          className={`quality-option ${manualTier === null ? "quality-option-active" : ""}`}
        >
          <Monitor className="size-5 text-primary" />
          <span className="flex-1">
            <span className="block text-sm">
              Automatic <span className="ml-2 text-[10px] text-amber">RECOMMENDED</span>
            </span>
            <span className="mt-1 block text-xs text-muted-foreground">
              Balances detail with your device’s capabilities.
            </span>
          </span>
          {manualTier === null && <Check className="size-4 text-amber" />}
        </button>
        {([1, 2, 3] as QualityTier[]).map((tier) => (
          <button
            key={tier}
            onClick={() => setManualTier(tier)}
            aria-pressed={manualTier === tier}
            className={`quality-option ${manualTier === tier ? "quality-option-active" : ""}`}
          >
            <Leaf
              className={`size-5 ${tier === 3 ? "text-emerald-400" : "text-muted-foreground"}`}
            />
            <span className="flex-1">
              <span className="block text-sm">{QUALITY_CONFIGS[tier].label}</span>
              <span className="mt-1 block text-xs text-muted-foreground">
                {tier === 1
                  ? "Richer detail for more powerful devices."
                  : tier === 2
                    ? "A comfortable balance of clarity and speed."
                    : "Fewer particles and a lighter render for smaller devices."}
              </span>
            </span>
            {manualTier === tier && <Check className="size-4 text-amber" />}
          </button>
        ))}
      </div>
      <p className="mt-5 text-xs leading-relaxed text-muted-foreground">
        Your display preference is saved on this device. Rendering rests when the browser tab is
        hidden.
      </p>
      <div className="mt-7 border-t border-border pt-5">
        <p className="label-mono mb-3 text-amber">Flight controls</p>
        <div className="grid grid-cols-2 gap-x-6 gap-y-3 text-xs text-muted-foreground">
          <span>Drag / one finger</span>
          <span className="text-foreground">Orbit</span>
          <span>Scroll / pinch</span>
          <span className="text-foreground">Zoom</span>
          <span>Space</span>
          <span className="text-foreground">Pause / resume</span>
          <span>Ctrl / ⌘ + K</span>
          <span className="text-foreground">Find an object</span>
          <span>Escape</span>
          <span className="text-foreground">Close / return</span>
        </div>
      </div>
      <p className="mt-6 border-t border-border pt-4 text-[11px] leading-relaxed text-muted-foreground">
        Planet maps:{" "}
        <a
          className="text-primary underline underline-offset-4"
          href="https://www.solarsystemscope.com/textures/"
          target="_blank"
          rel="noreferrer"
        >
          Solar System Scope / INOVE
        </a>
        ,{" "}
        <a
          className="underline underline-offset-4"
          href="https://creativecommons.org/licenses/by/4.0/"
          target="_blank"
          rel="noreferrer"
        >
          CC BY 4.0
        </a>
        . Resized and converted to WebP. Distances, sizes, and orbit speeds are compressed for
        exploration.
      </p>
    </Panel>
  );
}
