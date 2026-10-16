import * as THREE from "three";

/* ------------------------------------------------------------------ */
/* Tiny deterministic value-noise                                      */
/* ------------------------------------------------------------------ */

function hash(x: number, y: number, seed: number) {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function smooth(t: number) {
  return t * t * (3 - 2 * t);
}

function valueNoise(x: number, y: number, seed: number) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const a = hash(xi, yi, seed);
  const b = hash(xi + 1, yi, seed);
  const c = hash(xi, yi + 1, seed);
  const d = hash(xi + 1, yi + 1, seed);
  const u = smooth(xf);
  const v = smooth(yf);
  return a * (1 - u) * (1 - v) + b * u * (1 - v) + c * (1 - u) * v + d * u * v;
}

export function fbm(x: number, y: number, seed = 1, octaves = 5) {
  let amp = 0.5;
  let freq = 1;
  let sum = 0;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += amp * valueNoise(x * freq, y * freq, seed + i * 13);
    norm += amp;
    amp *= 0.5;
    freq *= 2.1;
  }
  return sum / norm;
}

function mix(a: number[], b: number[], t: number) {
  return a.map((value, index) => value + ((b[index] ?? value) - value) * t);
}

function rgb(hex: string) {
  // Canvas bytes are sRGB, while Three.Color stores linear values internally.
  const c = new THREE.Color(hex).convertLinearToSRGB();
  return [c.r * 255, c.g * 255, c.b * 255];
}

export type SurfaceStyle = "rocky" | "terran" | "gas" | "ice" | "lava" | "ocean" | "cloud";

export type SurfaceOptions = {
  style: SurfaceStyle;
  base: string;
  accent: string;
  seed?: number;
  water?: number; // 0..1 for terran / ocean
  size?: number;
  storm?: boolean;
};

const cache = new Map<string, THREE.CanvasTexture>();

/** Procedural equirectangular planet surface. Cached by option signature. */
export function surfaceTexture(opts: SurfaceOptions): THREE.CanvasTexture {
  const key = JSON.stringify(opts);
  const hit = cache.get(key);
  if (hit) return hit;

  const w = opts.size ?? 512;
  const h = w / 2;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Planet texture canvas is unavailable");
  const img = ctx.createImageData(w, h);
  const base = rgb(opts.base);
  const accent = rgb(opts.accent);
  const seed = opts.seed ?? 7;
  const water = opts.water ?? 0.62;

  for (let y = 0; y < h; y++) {
    const lat = y / h; // 0 pole .. 1 pole
    const polar = Math.abs(lat - 0.5) * 2;
    for (let x = 0; x < w; x++) {
      const u = (x / w) * 8;
      const v = (y / h) * 4;
      // Blend opposite longitude edges so the equirectangular seam is invisible.
      const longitude = x / w;
      const noise = (frequency = 1, octaves = 4) =>
        fbm(u * frequency, v * frequency, seed, octaves) * (1 - longitude) +
        fbm((u - 8) * frequency, v * frequency, seed, octaves) * longitude;
      let n = noise();
      let col: number[];
      let alpha = 255;

      switch (opts.style) {
        case "gas": {
          const bands = Math.sin(lat * Math.PI * 24 + (n - 0.5) * 3);
          const t = 0.5 + bands * 0.35 + (n - 0.5) * 0.25;
          col = mix(accent, base, Math.min(1, Math.max(0, t)));
          const fineBands = Math.sin(lat * Math.PI * 95 + n * 5) * 0.045;
          col = col.map((channel) => Math.min(255, channel * (1 + fineBands)));
          if (opts.storm) {
            const ellipse = Math.hypot((longitude - 0.66) / 0.07, (lat - 0.59) / 0.045);
            if (ellipse < 1) col = mix(col, [180, 85, 51], (1 - ellipse) * 0.8);
          }
          break;
        }
        case "ice": {
          const t = 0.4 + n * 0.5 + polar * 0.25;
          col = mix(accent, base, Math.min(1, t));
          break;
        }
        case "lava": {
          const cracks = Math.pow(1 - Math.abs(n - 0.5) * 2, 6);
          col = mix(base, accent, cracks);
          break;
        }
        case "ocean": {
          const t = n * 0.6 + 0.2;
          col = mix(base, accent, t);
          break;
        }
        case "terran": {
          const land = n + polar * 0.04;
          if (land < water) {
            col = mix([12, 34, 78], [26, 74, 150], n / Math.max(0.001, water));
          } else {
            const g = (land - water) / Math.max(0.001, 1 - water);
            col = mix(rgb("#3f7a48"), rgb("#b39869"), Math.min(1, g * 1.4));
          }
          if (polar > 0.82) col = mix(col, [235, 242, 250], (polar - 0.82) / 0.18);
          break;
        }
        case "cloud": {
          const c = Math.pow(Math.max(0, noise(1.4, 5) - 0.42) * 2.6, 1.3);
          col = [255, 255, 255];
          alpha = Math.min(255, c * 255);
          break;
        }
        default: {
          // Reuse the existing noise instead of generating a second six-octave field.
          const craters = Math.pow(1 - Math.abs(n - 0.55) * 3, 4);
          col = mix(base, accent, Math.min(1, n * 0.8 + craters * 0.4));
          if (polar > 0.9) col = mix(col, [230, 235, 240], (polar - 0.9) / 0.1);
        }
      }

      const i = (y * w + x) * 4;
      img.data[i] = col[0] ?? 0;
      img.data[i + 1] = col[1] ?? 0;
      img.data[i + 2] = col[2] ?? 0;
      img.data[i + 3] = alpha;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = 2;
  cache.set(key, tex);
  return tex;
}

/** Radial ring texture for Saturn-like systems. */
export function ringTexture(color = "#e0c48c"): THREE.CanvasTexture {
  const key = `ring:${color}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const w = 512;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = 1;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Ring texture canvas is unavailable");
  const c = rgb(color);
  for (let x = 0; x < w; x++) {
    const t = x / w;
    const gap1 = Math.abs(t - 0.62) < 0.03 ? 0.1 : 1;
    const gap2 = Math.abs(t - 0.38) < 0.015 ? 0.35 : 1;
    const grain = 0.55 + fbm(t * 60, 0.5, 11, 4) * 0.6;
    const a = Math.min(1, grain * gap1 * gap2) * (t < 0.08 || t > 0.98 ? 0 : 1);
    ctx.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},${a})`;
    ctx.fillRect(x, 0, 1, 1);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.set(key, tex);
  return tex;
}

/** Soft radial glow sprite used for stars, coronae and nebula puffs. */
export function glowTexture(inner = "#ffffff", outer = "#ff9a3c"): THREE.CanvasTexture {
  const key = `glow:${inner}:${outer}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const s = 256;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = s;
  const ctx = canvas.getContext("2d")!;
  const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  g.addColorStop(0, inner);
  g.addColorStop(0.25, outer);
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.set(key, tex);
  return tex;
}

/** Accretion disk texture for black holes (512x256 2D polar mapping with relativistic Doppler effect & turbulence). */
export function accretionDiskTexture(): THREE.CanvasTexture {
  const key = "accretion:disk:v2";
  const hit = cache.get(key);
  if (hit) return hit;

  const w = 512;
  const h = 256;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  const img = ctx.createImageData(w, h);

  for (let y = 0; y < h; y++) {
    const radiusNorm = y / h; // 0 = inner horizon edge, 1 = outer edge
    for (let x = 0; x < w; x++) {
      const angleNorm = x / w; // 0..1 around the circumference

      // Relativistic Doppler beaming: approaching side is brighter and hotter
      const doppler = 0.65 + 0.35 * Math.sin(angleNorm * Math.PI * 2);

      // Procedural turbulent spiral filaments
      const noise = fbm(angleNorm * 6 + radiusNorm * 3, radiusNorm * 4, 17, 4);

      // Radial profile
      let r = 0,
        g = 0,
        b = 0,
        alpha = 0;

      if (radiusNorm < 0.12) {
        // Inner edge: sharp cut-off near the event horizon with ultra-hot white-blue photon ring
        const t = radiusNorm / 0.12;
        r = 255;
        g = Math.round(235 * t + 255 * (1 - t));
        b = Math.round(180 * t + 255 * (1 - t));
        alpha = Math.round(255 * Math.pow(t, 0.4) * doppler);
      } else if (radiusNorm < 0.45) {
        // Main incandescent plasma flow: brilliant gold into fiery amber with turbulent streaks
        const t = (radiusNorm - 0.12) / 0.33;
        const streak = 0.8 + 0.35 * (noise - 0.5);
        r = Math.round(255 * streak);
        g = Math.round((200 * (1 - t) + 110 * t) * streak);
        b = Math.round((90 * (1 - t) + 20 * t) * streak);
        alpha = Math.round(240 * (1 - t * 0.25) * doppler);
      } else {
        // Outer cooler accretion dust: fading from deep vermilion/orange to smoky dark transparent
        const t = (radiusNorm - 0.45) / 0.55;
        const fade = Math.pow(1 - t, 1.8);
        const streak = 0.85 + 0.3 * (noise - 0.5);
        r = Math.round((210 * (1 - t) + 120 * t) * streak);
        g = Math.round((95 * (1 - t) + 25 * t) * streak);
        b = Math.round((20 * (1 - t) + 5 * t) * streak);
        alpha = Math.round(200 * fade * streak);
      }

      const idx = (y * w + x) * 4;
      img.data[idx] = Math.min(255, Math.max(0, r));
      img.data[idx + 1] = Math.min(255, Math.max(0, g));
      img.data[idx + 2] = Math.min(255, Math.max(0, b));
      img.data[idx + 3] = Math.min(255, Math.max(0, alpha));
    }
  }

  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = 8;
  cache.set(key, tex);
  return tex;
}

/** Soft, feathered volumetric texture for comet dust and ion tails. */
export function cometTailTexture(
  headColor = [180, 240, 255],
  tailColor = [60, 160, 240],
): THREE.CanvasTexture {
  const key = `comet:tail:${headColor.join("-")}:${tailColor.join("-")}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const w = 256;
  const h = 64;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  const img = ctx.createImageData(w, h);

  const [hr = 180, hg = 240, hb = 255] = headColor;
  const [tr = 60, tg = 160, tb = 240] = tailColor;

  for (let y = 0; y < h; y++) {
    // Distance from center along Y: -1 at top, 0 at center, +1 at bottom
    const ny = (y / (h - 1) - 0.5) * 2;
    // Gaussian profile across width (soft feathered edges, zero at top/bottom)
    const crossProfile = Math.max(0, 1 - ny * ny);
    const crossSoft = Math.pow(crossProfile, 2.5);

    for (let x = 0; x < w; x++) {
      const nx = x / (w - 1); // 0 at nucleus, 1 at tail tip
      // Exponential decay along length: bright near nucleus, tapering smoothly to zero
      const lengthFade = Math.pow(1 - nx, 1.8) * Math.exp(-nx * 1.5);

      const r = Math.round(hr * (1 - nx) + tr * nx);
      const g = Math.round(hg * (1 - nx) + tg * nx);
      const b = Math.round(hb * (1 - nx) + tb * nx);
      const alpha = Math.round(255 * crossSoft * lengthFade);

      const idx = (y * w + x) * 4;
      img.data[idx] = r;
      img.data[idx + 1] = g;
      img.data[idx + 2] = b;
      img.data[idx + 3] = alpha;
    }
  }

  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.set(key, tex);
  return tex;
}
