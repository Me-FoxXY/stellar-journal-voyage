import { Orbit, Check } from "lucide-react";
import entranceImage from "@/assets/observatory-entrance.jpg";

export const CALIBRATION_STEPS = [
  "Loading the 3D engine",
  "Preparing planetary surfaces",
  "Warming the renderer",
  "Bringing the observatory into view",
];

export function CalibrationContent({ step }: { step?: number | undefined }) {
  const progress =
    step === undefined
      ? undefined
      : Math.min(100, Math.round((step / CALIBRATION_STEPS.length) * 100));
  return (
    <div className="loading-content absolute inset-x-0 top-1/2 mx-auto max-w-md -translate-y-1/2 px-6 z-10">
      <div className="calibration-reticle mx-auto mb-10">
        <Orbit className="size-9 text-amber" />
      </div>
      <div className="flex items-center justify-between">
        <span className="label-mono text-foreground">Observatory initialization</span>
        <span className="text-sm tabular-nums text-amber">
          {progress === undefined ? "Connecting" : `${progress.toString().padStart(2, "0")}%`}
        </span>
      </div>
      <progress
        aria-label="Observatory initialization"
        value={progress}
        max={100}
        className="calibration-progress mt-4 h-0.5 w-full"
      />
      <div className="mt-6 space-y-3">
        {CALIBRATION_STEPS.map((label, i) => (
          <div
            key={label}
            className={`flex items-center justify-between text-xs ${i <= (step ?? 0) ? "text-foreground" : "text-muted-foreground"}`}
          >
            <span>{label}</span>
            {i < (step ?? 0) ? (
              <Check className="size-3.5 text-amber" />
            ) : (
              <span
                className={
                  i === (step ?? 0)
                    ? "status-light animate-cosmic-pulse"
                    : "status-light opacity-20"
                }
              />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export function LoadingScreen({
  step,
  bare = false,
  error,
}: {
  step?: number | undefined;
  bare?: boolean;
  error?: string | null;
}) {
  if (bare) {
    return <CalibrationContent step={step} />;
  }

  return (
    <div className="loading-screen fixed inset-0 overflow-hidden bg-background">
      <img
        src={entranceImage}
        width={1920}
        height={1024}
        alt="A ringed planet illuminated by a distant star"
        className="entrance-image absolute inset-0 h-full w-full object-cover"
      />
      <div className="entrance-shade absolute inset-0" />
      <header className="entrance-header absolute inset-x-0 top-0 flex items-center justify-between">
        <span className="flex items-center gap-3 text-sm text-foreground">
          <Orbit className="size-5 text-amber" /> COSMIC OBSERVATORY
        </span>
        <span className="label-mono hidden sm:block">Deep space uplink</span>
      </header>
      {error ? (
        <div className="absolute inset-x-0 top-1/2 z-10 mx-auto max-w-md -translate-y-1/2 px-6 text-center">
          <h2 className="display-title text-3xl">The observatory couldn’t be prepared.</h2>
          <p role="alert" className="mt-4 text-sm text-muted-foreground">
            {error}
          </p>
          <button
            onClick={() => window.location.reload()}
            className="mt-6 rounded border border-border px-6 py-3 text-sm text-foreground"
          >
            Try again
          </button>
        </div>
      ) : (
        <div role="status" aria-live="polite">
          <CalibrationContent step={step} />
        </div>
      )}
      <footer className="entrance-footer absolute inset-x-0 bottom-0 flex justify-between">
        <span className="label-mono">Dome 01</span>
        <span className="label-mono">Signal acquired · Sol</span>
      </footer>
    </div>
  );
}
