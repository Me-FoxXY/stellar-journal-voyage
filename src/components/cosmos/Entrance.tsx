import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useState } from "react";
import { ArrowUpRight, Orbit, Radio } from "lucide-react";
import { Button } from "@/components/ui/button";
import entranceImage from "@/assets/observatory-entrance.jpg";
import { CALIBRATION_STEPS, LoadingScreen } from "./LoadingScreen";

export function Entrance({ onEnter }: { onEnter: () => void }) {
  const [step, setStep] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const reducedMotion = useReducedMotion();
  const ready = step >= CALIBRATION_STEPS.length;
  useEffect(() => {
    if (ready) return;
    const timer = setTimeout(() => setStep((s) => s + 1), 650);
    return () => clearTimeout(timer);
  }, [step, ready]);

  useEffect(() => {
    if (!leaving) return;
    const fallbackTimer = setTimeout(() => {
      onEnter();
    }, reducedMotion ? 200 : 900);
    return () => clearTimeout(fallbackTimer);
  }, [leaving, onEnter, reducedMotion]);

  return (
    <motion.div
      className="fixed inset-0 overflow-hidden bg-background"
      animate={{ opacity: leaving ? 0 : 1, scale: leaving && !reducedMotion ? 1.06 : 1 }}
      transition={{ duration: reducedMotion ? 0.15 : 0.85 }}
      onAnimationComplete={() => {
        if (leaving) onEnter();
      }}
    >
      <img
        src={entranceImage}
        alt="A luminous ringed planet in deep space"
        width={1920}
        height={1024}
        fetchPriority="high"
        className="entrance-image absolute inset-0 h-full w-full object-cover"
      />
      <div className="entrance-shade absolute inset-0" />
      <header className="entrance-header absolute inset-x-0 top-0 z-10 flex items-center justify-between gap-4">
        <span className="flex items-center gap-3 text-sm text-foreground">
          <Orbit className="size-6 text-amber" /> COSMIC OBSERVATORY
        </span>
        <span className="label-mono hidden items-center gap-2 sm:flex">
          <span className="status-light" /> {ready ? "All systems online" : "Calibrating systems..."}
        </span>
      </header>
      <AnimatePresence mode="wait">
        {!ready ? (
          <motion.div key="loading" exit={{ opacity: 0 }}>
            <LoadingScreen step={step} bare />
          </motion.div>
        ) : (
          <motion.div
            key="entrance"
            initial={{ opacity: 0, y: reducedMotion ? 0 : 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9 }}
            className="entrance-content absolute z-10"
          >
            <div className="mb-6 flex items-center gap-3">
              <span className="h-px w-8 bg-amber" />
              <span className="label-mono text-amber">A living atlas of the universe</span>
            </div>
            <h1 className="entrance-title display-title text-foreground">
              Cosmic
              <br />
              <span className="text-foreground/80">Observatory</span>
            </h1>
            <p className="mt-7 max-w-xs text-sm leading-7 text-muted-foreground">
              Beyond the familiar.
              <br />
              Into the extraordinary.
            </p>
            <Button
              disabled={leaving}
              onClick={() => setLeaving(true)}
              variant="cosmic"
              className="mt-10 h-14 gap-8 px-6 text-xs"
            >
              Enter the observatory <ArrowUpRight className="size-4" />
            </Button>
          </motion.div>
        )}
      </AnimatePresence>
      <footer className="entrance-footer absolute inset-x-0 bottom-0 z-10 flex items-end justify-between gap-5 border-t border-border">
        <div>
          <span className="label-mono text-foreground">Dome 01 / Sol system</span>
          <p className="mt-2 text-xs text-muted-foreground">Our place in the cosmos.</p>
        </div>
        <div className="hidden text-right sm:block">
          <span className="label-mono flex items-center justify-end gap-2">
            <Radio className="size-3 text-amber" /> Observatory uplink
          </span>
          <p className="mt-2 text-xs text-muted-foreground">
            {ready ? "Seeing conditions: excellent" : "Signal acquired · Sol"}
          </p>
        </div>
      </footer>
    </motion.div>
  );
}
