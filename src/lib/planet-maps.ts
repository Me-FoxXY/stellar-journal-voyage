import { useEffect, useState } from "react";
import * as THREE from "three";
import type { QualityTier } from "./quality";

const MAPPED_BODIES = new Set([
  "earth",
  "mercury",
  "venus",
  "mars",
  "jupiter",
  "saturn",
  "uranus",
  "neptune",
  "moon",
]);
const pending = new Map<string, Promise<THREE.Texture>>();
const resolved = new Map<string, THREE.Texture>();

function loadMap(name: string, resolution: number, color: boolean) {
  const url = `/textures/${resolution}/${name}.webp`;
  const cached = pending.get(url);
  if (cached) return cached;
  const request = new THREE.TextureLoader()
    .loadAsync(url)
    .then((texture) => {
      texture.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      texture.wrapS = THREE.RepeatWrapping;
      texture.anisotropy = 4;
      resolved.set(url, texture);
      return texture;
    })
    .catch((error: unknown) => {
      pending.delete(url);
      throw error;
    });
  pending.set(url, request);
  return request;
}

type Maps = { surface?: THREE.Texture; clouds?: THREE.Texture; night?: THREE.Texture };

/** Settle every overview map before the canvas is revealed; failures retain procedural surfaces. */
export async function preloadPlanetMaps() {
  await Promise.allSettled([...MAPPED_BODIES].map((id) => loadMap(id, 512, true)));
}

/** Local WebP maps load behind the procedural surface, so a failed map never blocks exploration. */
export function usePlanetMaps(id: string, selected: boolean, tier: QualityTier) {
  const [loaded, setLoaded] = useState<{ id: string; maps: Maps }>({ id, maps: {} });
  const resolution = selected && tier <= 1 ? 1024 : 512;
  const earthDetails = id === "earth" && selected && tier < 3;

  useEffect(() => {
    if (!MAPPED_BODIES.has(id)) return;
    let cancelled = false;
    loadMap(id, resolution, true)
      .then((surface) => {
        if (!cancelled)
          setLoaded((previous) => ({
            id,
            maps: { ...(previous.id === id ? previous.maps : {}), surface },
          }));
      })
      .catch(() => {
        /* Retain the procedural fallback. */
      });
    if (earthDetails) {
      Promise.all([
        loadMap("earth-clouds", resolution, false),
        loadMap("earth-night", resolution, true),
      ])
        .then(([clouds, night]) => {
          if (!cancelled)
            setLoaded((previous) => ({
              id,
              maps: { ...(previous.id === id ? previous.maps : {}), clouds, night },
            }));
        })
        .catch(() => {
          /* The day map remains usable without extra layers. */
        });
    }
    return () => {
      cancelled = true;
    };
  }, [id, resolution, earthDetails]);

  const maps = loaded.id === id ? loaded.maps : {};
  return {
    surface: resolved.get(`/textures/${resolution}/${id}.webp`) ?? maps.surface,
    clouds: earthDetails ? maps.clouds : undefined,
    night: earthDetails ? maps.night : undefined,
  };
}
