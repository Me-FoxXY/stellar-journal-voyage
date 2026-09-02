import { motion, AnimatePresence } from "framer-motion";
import { useEffect, useState } from "react";

const STEPS = [
  "Loading stars…",
  "Loading planetary systems…",
  "Calibrating telescope…",
  "Preparing the universe…",
];

function DomeStars() {
  const stars = Array.from({ length: 90 }, (_, i) => ({
    left: (i * 37.6) % 100,
    top: (i * 61.3) % 100,
    d: 2 + ((i * 7) % 5),
    s: 1 + ((i * 3) % 3) * 0.5,
  }));
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {stars.map((s, i) => (
        <span
          key={i}
          className="absolute rounded-full bg-foreground animate-cosmic-pulse"
          style={{
            left: `${s.left}%`,
            top: `${s.top}%`,
            width: s.s,
            height: s.s,
            animationDuration: `${s.d}s`,
            opacity: 0.7,
          }}
        />
      ))}
    </div>
  );
}

/** Loading screen + observatory entrance, rendered before the 3D universe mounts. */
export function Entrance({ onEnter }: { onEnter: () => void }) {
  const [step, setStep] = useState(0);
  const [ready, setReady] = useState(false);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    if (step >= STEPS.length) {
      const t = setTimeout(() => setReady(true), 400);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => setStep((s) => s + 1), 620);
    return () => clearTimeout(t);
  }, [step]);

  const progress = Math.min(1, step / STEPS.length);

  return (
    <motion.div
      className="fixed inset-0 overflow-hidden bg-background"
      animate={leaving ? { scale: 6, opacity: 0 } : { scale: 1, opacity: 1 }}
      transition={{ duration: 2, ease: [0.7, 0, 0.3, 1] }}
      onAnimationComplete={() => leaving && onEnter()}
    >
      <DomeStars />

      {/* moonlight shaft */}
      <div
        className="pointer-events-none absolute -top-1/3 left-1/2 h-[160%] w-[55%] -translate-x-1/2 rotate-12 opacity-25 blur-3xl"
        style={{ background: "linear-gradient(180deg, rgba(160,190,255,0.55), transparent 70%)" }}
      />

      {/* dome */}
      <div className="pointer-events-none absolute inset-0 flex items-end justify-center">
        <svg viewBox="0 0 1000 700" className="h-full w-full" preserveAspectRatio="xMidYMax slice">
          <defs>
            <radialGradient id="win" cx="50%" cy="35%" r="60%">
              <stop offset="0%" stopColor="#0d1730" />
              <stop offset="100%" stopColor="#03040a" />
            </radialGradient>
            <mask id="domeMask">
              <rect width="1000" height="700" fill="white" />
              <path d="M500 90 A 330 330 0 0 1 830 420 L 830 700 L 170 700 L 170 420 A 330 330 0 0 1 500 90 Z" fill="black" />
            </mask>
          </defs>
          <rect width="1000" height="700" fill="url(#win)" mask="url(#domeMask)" opacity="0.95" />
          <path
            d="M500 90 A 330 330 0 0 1 830 420 L 830 700 L 170 700 L 170 420 A 330 330 0 0 1 500 90 Z"
            fill="none"
            stroke="rgba(150,180,255,0.22)"
            strokeWidth="1.5"
          />
          {[...Array(7)].map((_, i) => (
            <path
              key={i}
              d={`M500 90 Q ${180 + i * 107} ${330 + i * 12} ${170 + i * 110} 700`}
              fill="none"
              stroke="rgba(150,180,255,0.08)"
              strokeWidth="1"
            />
          ))}
          {/* telescope */}
          <motion.g
            style={{ originX: "300px", originY: "620px" }}
            animate={{ rotate: [-8, 2, -8] }}
            transition={{ duration: 22, repeat: Infinity, ease: "easeInOut" }}
          >
            <rect x="255" y="330" width="92" height="300" rx="46" fill="#0a0d19" stroke="rgba(160,190,255,0.3)" />
            <rect x="268" y="318" width="66" height="20" rx="10" fill="#131a2c" stroke="rgba(160,190,255,0.25)" />
            <circle cx="301" cy="330" r="30" fill="rgba(120,160,255,0.10)" />
          </motion.g>
          <path d="M215 700 L301 560 L387 700 Z" fill="#070a13" stroke="rgba(160,190,255,0.18)" />
        </svg>
      </div>

      {/* dust */}
      <div className="pointer-events-none absolute inset-0">
        {Array.from({ length: 26 }).map((_, i) => (
          <motion.span
            key={i}
            className="absolute h-[2px] w-[2px] rounded-full bg-primary/60"
            style={{ left: `${(i * 13.7) % 100}%`, top: `${(i * 29.3) % 100}%` }}
            animate={{ y: [0, -30, 0], opacity: [0, 0.7, 0] }}
            transition={{ duration: 9 + (i % 5), repeat: Infinity, delay: i * 0.4 }}
          />
        ))}
      </div>

      <div className="relative z-10 flex h-full flex-col items-center justify-center px-6 text-center">
        <AnimatePresence mode="wait">
          {!ready ? (
            <motion.div key="load" exit={{ opacity: 0, y: -12 }} className="w-full max-w-sm">
              <div className="label-mono mb-6">Loading the observatory</div>
              <div className="h-px w-full bg-border">
                <motion.div className="h-px bg-primary" animate={{ width: `${progress * 100}%` }} transition={{ duration: 0.5 }} />
              </div>
              <div className="mt-5 h-5 text-xs tracking-[0.2em] text-muted-foreground">
                {STEPS[Math.min(step, STEPS.length - 1)]}
              </div>
            </motion.div>
          ) : (
            <motion.div key="enter" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1.2 }}>
              <h1 className="display-title text-5xl leading-none text-foreground sm:text-7xl md:text-8xl">
                COSMIC
                <br />
                OBSERVATORY
              </h1>
              <p className="mt-6 text-sm tracking-[0.28em] text-muted-foreground">A LIVING ATLAS OF THE UNIVERSE</p>
              <button
                onClick={() => setLeaving(true)}
                className="mt-14 border border-primary/50 px-10 py-4 text-[11px] tracking-[0.36em] text-foreground transition-all duration-500 hover:border-primary hover:bg-primary/10 hover:tracking-[0.44em]"
              >
                ENTER THE OBSERVATORY
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="absolute bottom-6 left-0 right-0 text-center text-[10px] tracking-[0.3em] text-muted-foreground/60">
        DOME 01 · ATMOSPHERIC SEEING: EXCELLENT
      </div>
    </motion.div>
  );
}
