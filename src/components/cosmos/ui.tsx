import { motion } from "framer-motion";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { X, Orbit } from "lucide-react";
import { Button } from "@/components/ui/button";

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
  const titleId = useId();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const element = ref.current;
    (
      element?.querySelector<HTMLElement>("[data-autofocus]") ??
      element?.querySelector<HTMLButtonElement>("button")
    )?.focus();
    const trap = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        onClose();
        return;
      }
      if (event.key !== "Tab" || !element) return;
      const items = [
        ...element.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), select, [tabindex="0"]',
        ),
      ];
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    };
    element?.addEventListener("keydown", trap);
    return () => {
      element?.removeEventListener("keydown", trap);
      previous?.focus();
    };
  }, []);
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
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`cosmos-panel panel-glass relative flex max-h-[min(86dvh,900px)] w-full flex-col overflow-hidden rounded-lg ${
          wide ? "max-w-5xl" : "max-w-2xl"
        }`}
      >
        <header className="flex items-start justify-between gap-4 border-b border-border px-5 py-6 sm:px-8">
          <div>
            <div className="mb-3 flex items-center gap-2 text-amber">
              <Orbit className="size-3.5" />
              <span className="label-mono text-amber">Observatory / archive</span>
            </div>
            <h2 id={titleId} className="display-title text-4xl text-foreground">
              {title}
            </h2>
            {subtitle && <p className="label-mono mt-2">{subtitle}</p>}
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            aria-label="Close panel"
            title="Close panel"
            className="shrink-0 border border-border text-muted-foreground hover:bg-secondary"
          >
            <X />
          </Button>
        </header>
        <div className="min-h-0 overflow-y-auto px-5 py-6 sm:px-8 sm:py-8">{children}</div>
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

export function Meter({
  value,
  tone = "primary",
}: {
  value: number;
  tone?: "primary" | "amber" | "violet";
}) {
  const color =
    tone === "amber" ? "var(--amber)" : tone === "violet" ? "var(--violet)" : "var(--primary)";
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
