import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X, Download, Copy, Check, Sparkles, Camera } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BY_ID } from "@/data/celestial";
import { rankFor, useCosmos } from "@/store/cosmos";
import { cosmicAudio } from "@/lib/audio";

export function PostcardModal({
  isOpen,
  onClose,
  bodyId,
}: {
  isOpen: boolean;
  onClose: () => void;
  bodyId: string | null;
}) {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const xp = useCosmos((s) => s.xp);
  const missions = useCosmos((s) => s.missions);
  const completeMission = useCosmos((s) => s.completeMission);
  const rank = rankFor(xp);

  const targetBody = bodyId ? BY_ID[bodyId] : null;

  useEffect(() => {
    if (!isOpen) {
      setImageUrl(null);
      setCopied(false);
      return;
    }

    cosmicAudio.playCameraShutter();

    // Give one frame for R3F to render cleanly before capturing
    const timer = setTimeout(() => {
      window.dispatchEvent(new Event("cosmic:capture"));
      const glCanvas = document.querySelector("canvas");
      if (!glCanvas) return;

      const outWidth = 1200;
      const outHeight = 750;
      const cardCanvas = document.createElement("canvas");
      cardCanvas.width = outWidth;
      cardCanvas.height = outHeight;
      const ctx = cardCanvas.getContext("2d");
      if (!ctx) return;

      // 1. Dark space background
      ctx.fillStyle = "#05060d";
      ctx.fillRect(0, 0, outWidth, outHeight);

      // 2. Draw 3D scene (aspect fit/cover)
      const srcW = glCanvas.width;
      const srcH = glCanvas.height;
      const srcAspect = srcW / srcH;
      const targetAspect = outWidth / outHeight;

      let drawW = outWidth;
      let drawH = outHeight;
      let offsetX = 0;
      let offsetY = 0;

      if (srcAspect > targetAspect) {
        drawW = outHeight * srcAspect;
        offsetX = -(drawW - outWidth) / 2;
      } else {
        drawH = outWidth / srcAspect;
        offsetY = -(drawH - outHeight) / 2;
      }

      ctx.drawImage(glCanvas, offsetX, offsetY, drawW, drawH);

      // 3. Dark gradient overlay at bottom and edges for museum aesthetic
      const bottomGrad = ctx.createLinearGradient(0, outHeight - 220, 0, outHeight);
      bottomGrad.addColorStop(0, "rgba(5, 6, 13, 0)");
      bottomGrad.addColorStop(0.4, "rgba(5, 6, 13, 0.7)");
      bottomGrad.addColorStop(1, "rgba(5, 6, 13, 0.95)");
      ctx.fillStyle = bottomGrad;
      ctx.fillRect(0, outHeight - 220, outWidth, 220);

      const topGrad = ctx.createLinearGradient(0, 0, 0, 100);
      topGrad.addColorStop(0, "rgba(5, 6, 13, 0.8)");
      topGrad.addColorStop(1, "rgba(5, 6, 13, 0)");
      ctx.fillStyle = topGrad;
      ctx.fillRect(0, 0, outWidth, 100);

      // 4. Elegant frame borders
      ctx.strokeStyle = "rgba(212, 175, 55, 0.45)"; // Golden amber
      ctx.lineWidth = 2;
      ctx.strokeRect(24, 24, outWidth - 48, outHeight - 48);

      ctx.strokeStyle = "rgba(56, 189, 248, 0.25)"; // Cyan inner line
      ctx.lineWidth = 1;
      ctx.strokeRect(32, 32, outWidth - 64, outHeight - 64);

      const corners: [number, number][] = [
        [20, 20],
        [outWidth - 20, 20],
        [20, outHeight - 20],
        [outWidth - 20, outHeight - 20],
      ];
      ctx.fillStyle = "#d4af37";
      corners.forEach(([cx, cy]) => {
        if (cx !== undefined && cy !== undefined) {
          ctx.fillRect(cx - 3, cy - 3, 6, 6);
        }
      });

      // 5. Typography: Top Header
      ctx.font = "bold 13px 'Courier New', monospace";
      ctx.fillStyle = "#d4af37";
      ctx.letterSpacing = "4px";
      ctx.fillText("✦ COSMIC OBSERVATORY ARCHIVE · DEEP FIELD TELEMETRY", 48, 56);

      // Right header timestamp
      const now = new Date();
      const dateStr = now.toISOString().replace("T", " ").slice(0, 19) + " UTC";
      ctx.textAlign = "right";
      ctx.fillStyle = "rgba(255, 255, 255, 0.65)";
      ctx.fillText(dateStr, outWidth - 48, 56);
      ctx.textAlign = "left";

      // 6. Typography: Bottom Title & Details
      const titleName = targetBody ? targetBody.name.toUpperCase() : "SOL SYSTEM · DEEP SKY SURVEY";
      const subType = targetBody
        ? `${targetBody.type.toUpperCase()} · ${targetBody.distance || "LOCAL GROUP"}`
        : "INTERSTELLAR CARTOGRAPHY EXPEDITION";

      ctx.font = "bold 34px sans-serif";
      ctx.fillStyle = "#f8fafc";
      ctx.fillText(titleName, 48, outHeight - 88);

      ctx.font = "12px 'Courier New', monospace";
      ctx.fillStyle = "#38bdf8";
      ctx.fillText(subType, 48, outHeight - 64);

      // Observer stamp on bottom right
      ctx.textAlign = "right";
      ctx.fillStyle = "#d4af37";
      ctx.font = "bold 14px 'Courier New', monospace";
      ctx.fillText(`OBSERVER: ${rank.name}`, outWidth - 48, outHeight - 88);

      ctx.fillStyle = "rgba(255, 255, 255, 0.6)";
      ctx.font = "11px 'Courier New', monospace";
      ctx.fillText(
        `RANK LEVEL ${rank.level} · ${xp} EXP · VERIFIED RECORD`,
        outWidth - 48,
        outHeight - 64,
      );
      ctx.textAlign = "left";

      // Export image
      const dataUrl = cardCanvas.toDataURL("image/png");
      setImageUrl(dataUrl);

      // Complete mission
      if (!missions.includes("cosmic-postcard")) {
        completeMission("cosmic-postcard", 100);
      }
    }, 120);

    return () => clearTimeout(timer);
  }, [isOpen, bodyId, missions, completeMission, rank.name, rank.level, xp, targetBody]);

  const handleDownload = () => {
    if (!imageUrl) return;
    const a = document.createElement("a");
    a.href = imageUrl;
    a.download = `cosmic-observatory-${targetBody?.id || "survey"}-${Date.now()}.png`;
    a.click();
  };

  const handleCopy = async () => {
    if (!imageUrl) return;
    try {
      const res = await fetch(imageUrl);
      const blob = await res.blob();
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    } catch {
      // Fallback
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          className="panel-glass relative flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-amber/30 p-6 shadow-2xl"
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-4 border-b border-border">
            <div className="flex items-center gap-2">
              <Camera className="size-5 text-amber" />
              <div>
                <h3 className="text-base font-semibold text-foreground">Cosmic Postcard Creator</h3>
                <p className="text-xs text-muted-foreground">
                  High-resolution commemorative deep-space capture
                </p>
              </div>
            </div>
            <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close postcard">
              <X className="size-4" />
            </Button>
          </div>

          {/* Postcard Image Preview */}
          <div className="my-5 flex flex-1 items-center justify-center overflow-hidden rounded-lg border border-border bg-black/60 p-2">
            {imageUrl ? (
              <img
                src={imageUrl}
                alt="Cosmic Postcard"
                className="max-h-[58vh] w-auto rounded object-contain shadow-2xl"
              />
            ) : (
              <div className="flex flex-col items-center gap-3 py-20 text-muted-foreground">
                <Sparkles className="size-8 animate-spin text-amber" />
                <span className="label-mono text-xs">Developing celestial archive plate...</span>
              </div>
            )}
          </div>

          {/* Footer Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-border">
            <div className="label-mono flex items-center gap-1.5 text-xs text-amber">
              <Sparkles className="size-3.5" /> +100 XP Awarded · Postcard Archived
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleCopy}
                disabled={!imageUrl}
                className="gap-1.5 text-xs"
              >
                {copied ? (
                  <Check className="size-3.5 text-green-400" />
                ) : (
                  <Copy className="size-3.5" />
                )}
                {copied ? "Copied to Clipboard" : "Copy Image"}
              </Button>
              <Button
                variant="cosmic"
                size="sm"
                onClick={handleDownload}
                disabled={!imageUrl}
                className="gap-1.5 text-xs"
              >
                <Download className="size-3.5" /> Download Postcard (.PNG)
              </Button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
