import { motion } from "framer-motion";
import type { ReactNode } from "react";

export function Panel({
  title,
  subtitle,
  onClose,
  children,
  wide,
}: {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 24 }}
      transition={{ duration: 0.45, ease: [0.2, 0.7, 0.2, 1] }}
      className="pointer-events-auto fixed inset-x-0 bottom-0 top-0 z-30 flex items-center justify-center p-4 sm:p-8"
    >
      <div className="absolute inset-0 bg-background/70 backdrop-blur-sm" onClick={onClose} />
      <div
        className={`panel-glass relative flex max-h-[86vh] w-full flex-col overflow-hidden rounded-lg ${
          wide ? "max-w-5xl" : "max-w-2xl"
        }`}
      >
        <header className="flex items-start justify-between gap-6 border-b border-border px-6 py-5">
          <div>
            <h2 className="display-title text-3xl text-foreground">{title}</h2>
            {subtitle && <p className="label-mono mt-2">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            className="label-mono border border-border px-3 py-2 transition-colors hover:border-primary hover:text-foreground"
          >
            Close
          </button>
        </header>
        <div className="overflow-y-auto px-6 py-6">{children}</div>
      </div>
    </motion.div>
  );
}

export function Stat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="border-l border-border pl-3">
      <div className="label-mono">{label}</div>
      <div className="mt-1 text-sm text-foreground">{value}</div>
    </div>
  );
}

export function Meter({ value, tone = "primary" }: { value: number; tone?: "primary" | "amber" | "violet" }) {
  const color = tone === "amber" ? "var(--amber)" : tone === "violet" ? "var(--violet)" : "var(--primary)";
  return (
    <div className="h-[3px] w-full bg-border/70">
      <motion.div
        className="h-[3px]"
        style={{ background: color }}
        animate={{ width: `${Math.max(0, Math.min(1, value)) * 100}%` }}
        transition={{ duration: 0.6 }}
      />
    </div>
  );
}
