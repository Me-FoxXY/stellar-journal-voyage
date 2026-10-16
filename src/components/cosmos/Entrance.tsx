import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, Orbit, Radio } from "lucide-react";
import { Button } from "@/components/ui/button";
import entranceImage from "@/assets/observatory-entrance.jpg";

export function Entrance({ onEnter, onPrepare }: { onEnter: () => void; onPrepare: () => void }) {
  const reducedMotion = useReducedMotion();

  return (
    <motion.div className="fixed inset-0 overflow-hidden bg-background">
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
          <span className="status-light" /> Your window to the universe
        </span>
      </header>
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
          Follow an orbit. Meet a distant world.
          <br />
          Find something worth discovering.
        </p>
        <Button
          onPointerEnter={onPrepare}
          onFocus={onPrepare}
          onClick={onEnter}
          variant="cosmic"
          className="mt-10 h-14 gap-8 px-6 text-xs"
        >
          Enter the observatory <ArrowUpRight className="size-4" />
        </Button>
        <div className="entrance-capabilities mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-[10px] uppercase tracking-widest text-muted-foreground">
          <span>01 / Explore</span>
          <span>02 / Discover</span>
          <span>03 / Create</span>
        </div>
      </motion.div>
      <footer className="entrance-footer absolute inset-x-0 bottom-0 z-10 flex items-end justify-between gap-5 border-t border-border">
        <div>
          <span className="label-mono text-foreground">Dome 01 / Sol system</span>
          <p className="mt-2 text-xs text-muted-foreground">Our place in the cosmos.</p>
        </div>
        <div className="hidden text-right sm:block">
          <span className="label-mono flex items-center justify-end gap-2">
            <Radio className="size-3 text-amber" /> Observatory uplink
          </span>
          <p className="mt-2 text-xs text-muted-foreground">Seeing conditions: excellent</p>
        </div>
      </footer>
    </motion.div>
  );
}
