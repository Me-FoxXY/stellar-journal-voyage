import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { Html, OrbitControls, PerformanceMonitor } from "@react-three/drei";
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from "react";
import * as THREE from "three";
import {
  BODIES,
  BY_ID,
  MOONS_OF,
  SYSTEM_IDS,
  DEEP_SKY_IDS,
  type CelestialBody,
} from "@/data/celestial";
import {
  glowTexture,
  ringTexture,
  surfaceTexture,
  accretionDiskTexture,
  cometTailTexture,
} from "@/lib/textures";
import { useCosmos } from "@/store/cosmos";
import { cosmicAudio } from "@/lib/audio";
import {
  Atmosphere,
  NightLights,
  SolarSurface,
  PlanetRings,
  SolarProminences,
  AccretionDiskShaderMaterial,
} from "./SolarEffects";
import { useQuality, type QualityConfig } from "@/lib/quality";
import { usePlanetMaps } from "@/lib/planet-maps";
import { OrbitalTrack } from "./OrbitalTrack";
import { inspectionFraming } from "@/lib/camera-framing";
import { ConstellationSky } from "./ConstellationSky";
import { createSceneReadiness } from "@/lib/scene-readiness";
import { buildStarField } from "@/lib/star-field";
export { preloadPlanetMaps as prepareSceneAssets } from "@/lib/planet-maps";

/* ----------------------- mouse parallax hook ----------------------- */

/** Normalised pointer position (-1..1) updated every frame via R3F pointer */
function useMouseParallax() {
  const px = useRef(0);
  const py = useRef(0);
  useFrame(({ pointer }) => {
    // Smoothly interpolate towards actual pointer to avoid jitter
    px.current += (pointer.x - px.current) * 0.04;
    py.current += (pointer.y - py.current) * 0.04;
  });
  return { px, py };
}

/* ------------------------------------------------------------------ */

export function perfTier() {
  if (typeof window === "undefined") return 1;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const small = window.innerWidth < 820;
  if (reduced) return 0.35;
  const constrained = navigator.hardwareConcurrency <= 4;
  return small || constrained ? 0.5 : 1;
}

/* ---------------------------- star field --------------------------- */

function StarLayer({
  count,
  radius,
  size,
  speed,
  parallaxStrength = 0,
  px,
  py,
}: {
  count: number;
  radius: number;
  size: number;
  speed: number;
  parallaxStrength?: number;
  px: React.MutableRefObject<number>;
  py: React.MutableRefObject<number>;
}) {
  const ref = useRef<THREE.Points>(null);
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const { positions, colors } = buildStarField(count, radius);
    g.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    return g;
  }, [count, radius]);

  useFrame((state, delta) => {
    if (!ref.current) return;
    ref.current.rotation.y += delta * speed;
    const m = ref.current.material as THREE.PointsMaterial;
    m.opacity = 0.75 + Math.sin(state.clock.elapsedTime * 0.8) * 0.08;
    // Mouse parallax: shift star layers based on pointer position
    if (parallaxStrength > 0) {
      ref.current.position.x = px.current * parallaxStrength;
      ref.current.position.y = py.current * parallaxStrength * 0.6;
    }
  });

  return (
    <points ref={ref} geometry={geo} frustumCulled={false}>
      <pointsMaterial
        size={size}
        vertexColors
        transparent
        opacity={0.85}
        sizeAttenuation
        depthWrite={false}
        map={glowTexture("#ffffff", "rgba(180,200,255,0.6)")}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

export function Starfield({
  tier,
  px,
  py,
}: {
  tier: number;
  px: React.MutableRefObject<number>;
  py: React.MutableRefObject<number>;
}) {
  return (
    <group>
      <StarLayer
        count={Math.round(2600 * tier)}
        radius={280}
        size={1.1}
        speed={0.003}
        parallaxStrength={0.8}
        px={px}
        py={py}
      />
      <StarLayer
        count={Math.round(1400 * tier)}
        radius={160}
        size={0.7}
        speed={0.006}
        parallaxStrength={1.4}
        px={px}
        py={py}
      />
      <StarLayer
        count={Math.round(700 * tier)}
        radius={80}
        size={0.45}
        speed={0.012}
        parallaxStrength={2.2}
        px={px}
        py={py}
      />
    </group>
  );
}

/* ----------------------------- nebulae ----------------------------- */

function BackgroundNebula({
  position,
  color,
  scale,
  px,
  py,
}: {
  position: [number, number, number];
  color: string;
  scale: number;
  px: React.MutableRefObject<number>;
  py: React.MutableRefObject<number>;
}) {
  const tex = useMemo(() => glowTexture("rgba(255,255,255,0.22)", color), [color]);
  const ref = useRef<THREE.Sprite>(null);
  useFrame((s) => {
    if (ref.current) {
      ref.current.material.opacity = 0.16 + Math.sin(s.clock.elapsedTime * 0.2 + scale) * 0.04;
      // Mouse parallax: nebulae shift more than stars for stronger depth
      ref.current.position.x = position[0] + px.current * 1.8;
      ref.current.position.y = position[1] + py.current * 1.2;
    }
  });
  return (
    <sprite ref={ref} position={position} scale={[scale, scale * 0.7, 1]}>
      <spriteMaterial
        map={tex}
        transparent
        opacity={0.18}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </sprite>
  );
}

/* ----------------------- ambient cosmic dust ----------------------- */

/** Thousands of tiny, barely-visible dust motes drifting through the scene.
 *  Brightness modulated by proximity to the sun direction. */
function CosmicDust({ count = 600 }: { count?: number }) {
  const ref = useRef<THREE.Points>(null);
  const velocities = useRef<Float32Array | null>(null);

  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const vel = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 120;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 60;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 120;
      vel[i * 3] = (Math.random() - 0.5) * 0.04;
      vel[i * 3 + 1] = (Math.random() - 0.5) * 0.02;
      vel[i * 3 + 2] = (Math.random() - 0.5) * 0.04;
    }
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    velocities.current = vel;
    return g;
  }, [count]);

  useFrame((state, delta) => {
    if (!ref.current || !velocities.current) return;
    const posAttr = ref.current.geometry.getAttribute("position") as THREE.BufferAttribute;
    const pos = posAttr.array as Float32Array;
    const vel = velocities.current;
    const d = Math.min(delta, 0.05);
    for (let i = 0; i < count; i++) {
      const ix = i * 3;
      const vx = vel[ix] ?? 0;
      const vy = vel[ix + 1] ?? 0;
      const vz = vel[ix + 2] ?? 0;

      let px = (pos[ix] ?? 0) + vx * d * 60;
      let py = (pos[ix + 1] ?? 0) + vy * d * 60;
      let pz = (pos[ix + 2] ?? 0) + vz * d * 60;

      // Recycle particles that drift too far
      if (Math.abs(px) > 65 || Math.abs(py) > 35 || Math.abs(pz) > 65) {
        px = (Math.random() - 0.5) * 100;
        py = (Math.random() - 0.5) * 50;
        pz = (Math.random() - 0.5) * 100;
      }

      pos[ix] = px;
      pos[ix + 1] = py;
      pos[ix + 2] = pz;
    }
    posAttr.needsUpdate = true;
    // Gentle brightness pulsation
    const m = ref.current.material as THREE.PointsMaterial;
    m.opacity = 0.22 + Math.sin(state.clock.elapsedTime * 0.5) * 0.06;
  });

  return (
    <points ref={ref} geometry={geo} frustumCulled={false}>
      <pointsMaterial
        size={0.15}
        transparent
        opacity={0.25}
        color="#c8d4e8"
        sizeAttenuation
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

/* ----------------------- constellations ---------------------------- */

/* --------------------------- asteroid belt -------------------------- */

function AsteroidBelt({
  speed,
  paused,
  tier,
  asteroidCount,
}: {
  speed: number;
  paused: boolean;
  tier: number;
  asteroidCount?: number;
}) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const groupRef = useRef<THREE.Group>(null);
  const count = asteroidCount ?? Math.round(380 * tier);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const asteroidData = useMemo(() => {
    const items = [];
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.15;
      const dist = 16.8 + Math.random() * 2.8; // between 16.8 and 19.6
      const y = (Math.random() - 0.5) * 1.1;
      const s = 0.04 + Math.random() * 0.075;
      items.push({ angle, dist, y, s });
    }
    return items;
  }, [count]);

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    asteroidData.forEach((item, i) => {
      dummy.position.set(
        Math.cos(item.angle) * item.dist,
        item.y,
        Math.sin(item.angle) * item.dist,
      );
      dummy.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, 0);
      dummy.scale.set(item.s, item.s * (0.8 + Math.random() * 0.4), item.s);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, [asteroidData, dummy]);

  useFrame((_, delta) => {
    if (groupRef.current && !paused) {
      groupRef.current.rotation.y += delta * 0.035 * speed;
    }
  });

  const geo = useMemo(() => new THREE.DodecahedronGeometry(1, 0), []);
  const mat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: "#7e7870", roughness: 0.95, metalness: 0.05 }),
    [],
  );

  return (
    <group ref={groupRef}>
      <instancedMesh ref={meshRef} args={[geo, mat, count]} frustumCulled={false} />
    </group>
  );
}

/* -------------------------- shooting stars ------------------------- */

function ShootingStars({ onCatch }: { onCatch: () => void }) {
  const [activeStar, setActiveStar] = useState<{
    id: number;
    start: [number, number, number];
    end: [number, number, number];
    progress: number;
  } | null>(null);

  const starMesh = useRef<THREE.Group>(null);
  const progress = useRef(0);

  useEffect(() => {
    let timeout: NodeJS.Timeout;
    const spawn = () => {
      const sx = (Math.random() - 0.5) * 70;
      const sy = 12 + Math.random() * 30;
      const sz = -15 - Math.random() * 35;
      const dx = (Math.random() - 0.5) * 35;
      const dy = -16 - Math.random() * 16;
      const dz = (Math.random() - 0.5) * 35;

      progress.current = 0;
      setActiveStar({
        id: Date.now(),
        start: [sx, sy, sz],
        end: [sx + dx, sy + dy, sz + dz],
        progress: 0,
      });

      timeout = setTimeout(spawn, 8000 + Math.random() * 10000);
    };
    timeout = setTimeout(spawn, 4000);
    return () => clearTimeout(timeout);
  }, []);

  useFrame((_, delta) => {
    if (!activeStar) return;
    progress.current += Math.min(delta, 0.05) * 1.5;
    if (progress.current >= 1) {
      setActiveStar(null);
      return;
    }
    starMesh.current?.position.set(
      THREE.MathUtils.lerp(activeStar.start[0], activeStar.end[0], progress.current),
      THREE.MathUtils.lerp(activeStar.start[1], activeStar.end[1], progress.current),
      THREE.MathUtils.lerp(activeStar.start[2], activeStar.end[2], progress.current),
    );
  });

  if (!activeStar) return null;

  return (
    <group
      ref={starMesh}
      position={activeStar.start}
      onClick={(e) => {
        e.stopPropagation();
        onCatch();
        setActiveStar(null);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = "crosshair";
      }}
    >
      <mesh>
        <sphereGeometry args={[0.25, 12, 12]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>
      <pointLight color="#b8e8ff" intensity={35} distance={12} />
      <Html center position={[0, 0.6, 0]} style={{ pointerEvents: "auto" }}>
        <button
          onClick={(e) => {
            e.stopPropagation();
            onCatch();
            setActiveStar(null);
          }}
          className="label-mono animate-pulse rounded bg-amber/20 px-2 py-0.5 text-[9px] text-amber border border-amber/40 shadow-lg cursor-pointer whitespace-nowrap hover:bg-amber/30 transition-colors"
        >
          ✦ Catch Meteor (+50 XP)
        </button>
      </Html>
    </group>
  );
}

/* ----------------------------- bodies ------------------------------ */

type Registry = Map<string, THREE.Object3D>;

type BodyHandlers = {
  onSelect: (id: string) => void;
  onHover: (id: string | null) => void;
};

function bodyTexture(b: CelestialBody, tier: number) {
  const resolution = tier > 0.6 ? 512 : 256;
  if (b.id === "earth")
    return surfaceTexture({
      style: "terran",
      base: b.color,
      accent: b.accent,
      seed: 3,
      water: 0.55,
      size: resolution,
    });
  if (b.bands)
    return surfaceTexture({
      style: "gas",
      base: b.color,
      accent: b.accent,
      seed: b.id.length,
      size: resolution,
      storm: b.id === "jupiter",
    });
  if (b.id === "europa" || b.id === "uranus" || b.id === "neptune" || b.id === "pluto")
    return surfaceTexture({
      style: "ice",
      base: b.color,
      accent: b.accent,
      seed: b.id.length + 2,
      size: resolution,
    });
  if (b.id === "io")
    return surfaceTexture({ style: "lava", base: b.color, accent: b.accent, seed: 9 });
  return surfaceTexture({
    style: "rocky",
    base: b.color,
    accent: b.accent,
    seed: b.id.length + 5,
    size: resolution,
  });
}

function Sun({ registry, onSelect, onHover }: BodyHandlers & { registry: Registry }) {
  const ref = useRef<THREE.Mesh>(null);
  const halo = useRef<THREE.Sprite>(null);
  const quality = useQuality((state) => state.config);
  const glow = useMemo(() => glowTexture("rgba(255,240,200,0.95)", "rgba(255,140,40,0.35)"), []);

  useFrame((s, d) => {
    if (ref.current) {
      ref.current.rotation.y += d * 0.05;
    }
    if (halo.current) {
      const p = 1 + Math.sin(s.clock.elapsedTime * 0.7) * 0.02;
      halo.current.scale.set(16 * p, 16 * p, 1);
    }
  });

  return (
    <group
      ref={(o) => {
        if (o) registry.set("sun", o);
      }}
    >
      <mesh
        ref={ref}
        onClick={(e) => {
          e.stopPropagation();
          onSelect("sun");
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          onHover("sun");
        }}
        onPointerOut={() => onHover(null)}
      >
        <sphereGeometry args={[3.4, quality.meshSegments, quality.meshSegments]} />
        <SolarSurface />
      </mesh>
      <sprite ref={halo} scale={[16, 16, 1]}>
        <spriteMaterial
          map={glow}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          opacity={0.75}
        />
      </sprite>
      {quality.enableProminences && <SolarProminences size={3.4} />}
    </group>
  );
}

/* ----------------------- comet (Halley) ---------------------------- */

function createCometTailGeometry(length = 1, startWidth = 0.3, endWidth = 2.2) {
  const geo = new THREE.BufferGeometry();
  const positions = new Float32Array([
    // Triangle 1
    0,
    -startWidth * 0.5,
    0,
    length,
    -endWidth * 0.5,
    0,
    0,
    startWidth * 0.5,
    0,
    // Triangle 2
    0,
    startWidth * 0.5,
    0,
    length,
    -endWidth * 0.5,
    0,
    length,
    endWidth * 0.5,
    0,
  ]);
  const uvs = new Float32Array([0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1]);
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

function CometObject({
  body,
  registry,
  hovered,
  selected,
  paused,
  speed,
  onSelect,
  onHover,
}: BodyHandlers & {
  body: CelestialBody;
  registry: Registry;
  hovered: string | null;
  selected: string | null;
  paused: boolean;
  speed: number;
}) {
  const cometGroup = useRef<THREE.Group>(null);
  const ionTailRef = useRef<THREE.Group>(null);
  const dustTailRef = useRef<THREE.Group>(null);
  const comaRef = useRef<THREE.Sprite>(null);
  const angleRef = useRef(0.4);
  const isActive = hovered === body.id || selected === body.id;

  const comaTex = useMemo(() => glowTexture("rgba(230,250,255,0.95)", "rgba(70,180,240,0.35)"), []);
  const ionTex = useMemo(() => cometTailTexture([160, 240, 255], [40, 150, 240]), []);
  const dustTex = useMemo(() => cometTailTexture([255, 245, 210], [220, 170, 100]), []);

  const ionGeo = useMemo(() => createCometTailGeometry(1, 0.25, 1.4), []);
  const dustGeo = useMemo(() => createCometTailGeometry(1, 0.35, 2.4), []);

  useFrame((_, delta) => {
    if (!paused) {
      const a = 22;
      const b = 8.5;
      const currentDist = Math.hypot(
        Math.cos(angleRef.current) * a,
        Math.sin(angleRef.current) * b,
      );
      const velocity = (18 / Math.max(5, currentDist)) * (body.orbitSpeed ?? 0.25) * speed;
      angleRef.current += delta * velocity * 0.15;
    }

    if (cometGroup.current) {
      const a = 22;
      const b = 8.5;
      const x = Math.cos(angleRef.current) * a;
      const z = Math.sin(angleRef.current) * b;
      const y = Math.sin(angleRef.current * 1.5) * 3.2; // Inclination
      cometGroup.current.position.set(x, y, z);

      const awayFromSun = cometGroup.current.position.clone().normalize();
      const distToSun = cometGroup.current.position.length();

      // Tail length expands smoothly as comet nears the sun
      const tailLength = Math.max(3.2, 18 - distToSun * 0.65);

      // 1. Ion Tail: points directly away from Sun
      if (ionTailRef.current) {
        ionTailRef.current.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), awayFromSun);
        ionTailRef.current.scale.set(tailLength, 1, 1);
      }

      // 2. Dust Tail: points away from sun with slight orbital lag
      if (dustTailRef.current) {
        const dustDir = awayFromSun
          .clone()
          .applyAxisAngle(new THREE.Vector3(0, 1, 0), -0.16)
          .normalize();
        dustTailRef.current.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), dustDir);
        dustTailRef.current.scale.set(tailLength * 0.85, 1.1, 1.1);
      }
    }
  });

  return (
    <group>
      <group
        ref={(o) => {
          cometGroup.current = o;
          if (o) registry.set(body.id, o);
        }}
      >
        {/* Nucleus */}
        <mesh
          onClick={(e) => {
            e.stopPropagation();
            onSelect(body.id);
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            onHover(body.id);
          }}
          onPointerOut={() => onHover(null)}
        >
          <sphereGeometry args={[body.size ?? 0.22, 18, 18]} />
          <meshStandardMaterial
            color="#d8edf6"
            roughness={0.7}
            metalness={0.1}
            emissive="#4090b8"
            emissiveIntensity={0.5}
          />
        </mesh>

        {/* Luminous Diffuse Coma */}
        <sprite ref={comaRef} scale={[1.3, 1.3, 1]}>
          <spriteMaterial
            map={comaTex}
            transparent
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            opacity={0.85}
          />
        </sprite>

        {/* 1. Ion Tail (Narrow Cyan Double Ribbon) */}
        <group ref={ionTailRef}>
          <mesh geometry={ionGeo}>
            <meshBasicMaterial
              map={ionTex}
              transparent
              depthWrite={false}
              blending={THREE.AdditiveBlending}
              side={THREE.DoubleSide}
              opacity={0.72}
            />
          </mesh>
          <mesh geometry={ionGeo} rotation={[Math.PI / 2, 0, 0]}>
            <meshBasicMaterial
              map={ionTex}
              transparent
              depthWrite={false}
              blending={THREE.AdditiveBlending}
              side={THREE.DoubleSide}
              opacity={0.72}
            />
          </mesh>
        </group>

        {/* 2. Dust Tail (Soft Fanning Golden-White Plume) */}
        <group ref={dustTailRef}>
          <mesh geometry={dustGeo}>
            <meshBasicMaterial
              map={dustTex}
              transparent
              depthWrite={false}
              blending={THREE.AdditiveBlending}
              side={THREE.DoubleSide}
              opacity={0.48}
            />
          </mesh>
          <mesh geometry={dustGeo} rotation={[Math.PI / 2, 0, 0]}>
            <meshBasicMaterial
              map={dustTex}
              transparent
              depthWrite={false}
              blending={THREE.AdditiveBlending}
              side={THREE.DoubleSide}
              opacity={0.48}
            />
          </mesh>
        </group>

        {isActive && (
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.55, 0.6, 32]} />
            <meshBasicMaterial color="#64d8ff" transparent opacity={0.8} side={THREE.DoubleSide} />
          </mesh>
        )}

        {hovered === body.id && (
          <Html center distanceFactor={18} position={[0, 0.9, 0]} style={{ pointerEvents: "none" }}>
            <div className="whitespace-nowrap text-center">
              <div className="text-[13px] tracking-[0.3em] text-foreground font-medium">
                {body.name.toUpperCase()}
              </div>
              <div className="text-[9px] tracking-[0.2em] text-cyan-300">{body.type}</div>
            </div>
          </Html>
        )}
      </group>
    </group>
  );
}

/* -------------------------- regular body --------------------------- */

function Body({
  body,
  registry,
  hovered,
  selected,
  paused,
  speed,
  tier,
  showTracks,
  inspectionId,
  ...handlers
}: BodyHandlers & {
  body: CelestialBody;
  registry: Registry;
  hovered: string | null;
  selected: string | null;
  paused: boolean;
  speed: number;
  tier: number;
  showTracks: boolean;
  inspectionId: string | null;
}) {
  const orbit = useRef<THREE.Group>(null);
  const spin = useRef<THREE.Mesh>(null);
  const cloudRef = useRef<THREE.Mesh>(null);
  const quality = useQuality((state) => state.config);
  const maps = usePlanetMaps(body.id, selected === body.id, quality.tier);
  const surface = useMemo(
    () => maps.surface ?? bodyTexture(body, tier),
    [maps.surface, body, tier],
  );
  const clouds = useMemo(
    () =>
      body.cloudy && selected === body.id && quality.tier < 3 && !maps.clouds
        ? surfaceTexture({
            style: "cloud",
            base: "#fff",
            accent: "#fff",
            seed: 17,
            size: 128,
          })
        : null,
    [body.cloudy, body.id, selected, quality.tier, maps.clouds],
  );
  const size = body.size ?? 0.4;
  const isActive = hovered === body.id || selected === body.id;

  const segments = isActive ? Math.min(64, quality.meshSegments + 16) : quality.meshSegments;

  const bodyPos = useRef(new THREE.Vector3());
  const camDir = useRef(new THREE.Vector3());
  const toBody = useRef(new THREE.Vector3());
  const isRulerActive = useCosmos((s) => s.isRulerActive);
  const setRulerPoint = useCosmos((s) => s.setRulerPoint);

  useFrame(({ camera }, rawDelta) => {
    const d = Math.min(rawDelta, 0.05);
    if (orbit.current && !paused) {
      orbit.current.rotation.y += d * (body.orbitSpeed ?? 0.1) * 0.35 * speed;
    }
    if (paused) return;

    // Phase 5.1: Offscreen body suspension — skip spin/cloud update if behind camera and inactive
    if (!isActive && spin.current) {
      spin.current.getWorldPosition(bodyPos.current);
      toBody.current.subVectors(bodyPos.current, camera.position);
      camera.getWorldDirection(camDir.current);
      if (camDir.current.dot(toBody.current) < -0.1) {
        return;
      }
    }

    if (spin.current) spin.current.rotation.y += d * (body.spinSpeed ?? 0.2);
    if (cloudRef.current) cloudRef.current.rotation.y += d * 0.045;
  });

  return (
    <>
      {showTracks && (
        <OrbitalTrack
          radius={body.orbitRadius ?? 0}
          color={body.color}
          active={isActive}
          phase={orbit}
          moon={body.category === "MOONS"}
        />
      )}
      <group ref={orbit} rotation-y={body.id.length * 1.1}>
        <group
          position={[body.orbitRadius ?? 0, 0, 0]}
          ref={(o) => {
            if (o) registry.set(body.id, o);
          }}
        >
          <group visible={!inspectionId || inspectionId === body.id}>
            <mesh
              ref={spin}
              rotation-z={
                body.id === "uranus"
                  ? 1.7
                  : body.id === "saturn"
                    ? 0.47
                    : body.id === "earth"
                      ? 0.41
                      : 0.1
              }
              onClick={(e: ThreeEvent<MouseEvent>) => {
                e.stopPropagation();
                if (isRulerActive) {
                  setRulerPoint(body.id);
                } else {
                  handlers.onSelect(body.id);
                }
              }}
              onPointerOver={(e) => {
                e.stopPropagation();
                handlers.onHover(body.id);
              }}
              onPointerOut={() => handlers.onHover(null)}
            >
              <sphereGeometry args={[size, segments, Math.round(segments * 0.67)]} />
              <meshStandardMaterial
                map={surface}
                bumpMap={
                  body.category === "MOONS" ||
                  ["mars", "mercury", "ceres", "pluto"].includes(body.id)
                    ? surface
                    : null
                }
                bumpScale={size * 0.022}
                roughness={body.id === "earth" ? 0.48 : body.bands ? 0.9 : 0.96}
                metalness={0}
              />
              {(clouds || maps.clouds) && (
                <mesh ref={cloudRef} scale={1.014}>
                  <sphereGeometry args={[size, 24, 16]} />
                  <meshStandardMaterial
                    map={maps.clouds ? null : clouds}
                    alphaMap={maps.clouds ?? null}
                    color="#ffffff"
                    transparent
                    opacity={0.78}
                    depthWrite={false}
                    roughness={1}
                  />
                </mesh>
              )}
              {maps.night && <NightLights size={size} texture={maps.night} segments={segments} />}
            </mesh>

            {/* atmosphere */}
            {(body.cloudy ||
              body.bands ||
              ["mars", "venus", "uranus", "neptune", "titan"].includes(body.id)) && (
              <Atmosphere
                size={size}
                color={
                  body.id === "earth" ? "#68aaff" : body.id === "mars" ? "#e7a478" : body.accent
                }
                segments={quality.meshSegments}
                strength={body.id === "earth" ? 0.75 : 0.35}
              />
            )}

            {/* rings */}
            {body.rings && (
              <PlanetRings size={size} color={body.color} segments={tier > 0.6 ? 96 : 48} />
            )}

            {/* hover glow halo */}
            <HoverGlow size={size} color={body.accent || body.color} active={hovered === body.id} />

            {/* targeting ring */}
            {isActive && showTracks && (
              <mesh rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry
                  args={[size * (body.rings ? 2.6 : 1.4), size * (body.rings ? 2.615 : 1.415), 96]}
                />
                <meshBasicMaterial
                  color="#a4caff"
                  transparent
                  opacity={0.35}
                  depthWrite={false}
                  side={THREE.DoubleSide}
                />
              </mesh>
            )}

            {hovered === body.id && (
              <Html center position={[0, size * 2.6, 0]} style={{ pointerEvents: "none" }}>
                <div className="whitespace-nowrap text-center">
                  <div className="text-[13px] tracking-[0.3em] text-foreground font-medium">
                    {body.name.toUpperCase()}
                  </div>
                  <div className="text-[9px] tracking-[0.2em] text-muted-foreground">
                    {body.type}
                  </div>
                </div>
              </Html>
            )}
          </group>
          {/* moons */}
          {(MOONS_OF[body.id] ?? []).map((mid) => {
            const m = BY_ID[mid];
            if (!m) return null;
            return (
              <Body
                key={mid}
                body={m}
                registry={registry}
                hovered={hovered}
                selected={selected}
                paused={paused}
                speed={speed}
                tier={tier}
                showTracks={showTracks}
                inspectionId={inspectionId}
                {...handlers}
              />
            );
          })}
        </group>
      </group>
    </>
  );
}

/* ----------------------------- hover glow ----------------------------- */

/** A pulsing aura sprite that appears behind a body when hovered */
function HoverGlow({ size, color, active }: { size: number; color: string; active: boolean }) {
  const ref = useRef<THREE.Sprite>(null);
  const glowTex = useMemo(() => glowTexture("rgba(255,255,255,0.4)", color + "88"), [color]);

  useFrame((state) => {
    if (!ref.current) return;
    if (active) {
      const pulse = 1 + Math.sin(state.clock.elapsedTime * 3.5) * 0.08;
      const targetScale = size * 4.0 * pulse;
      ref.current.scale.lerp(new THREE.Vector3(targetScale, targetScale, 1), 0.12);
      ref.current.material.opacity = THREE.MathUtils.lerp(ref.current.material.opacity, 0.45, 0.1);
    } else {
      ref.current.scale.lerp(new THREE.Vector3(0.01, 0.01, 1), 0.15);
      ref.current.material.opacity = THREE.MathUtils.lerp(ref.current.material.opacity, 0, 0.15);
    }
  });

  return (
    <sprite ref={ref} scale={[0.01, 0.01, 1]}>
      <spriteMaterial
        map={glowTex}
        transparent
        opacity={0}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </sprite>
  );
}

/* ----------------------- deep sky objects -------------------------- */

function createAccretionDiskGeometry(
  innerRadius: number,
  outerRadius: number,
  radialSegments = 128,
  rings = 32,
) {
  const geo = new THREE.BufferGeometry();
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let r = 0; r <= rings; r++) {
    const v = r / rings;
    const radius = innerRadius + v * (outerRadius - innerRadius);
    for (let s = 0; s <= radialSegments; s++) {
      const u = s / radialSegments;
      const theta = u * Math.PI * 2;
      const x = Math.cos(theta) * radius;
      const z = Math.sin(theta) * radius;
      positions.push(x, 0, z);
      // U repeats twice along angle for rich spiral strands, V is 0..1 from inner to outer radius
      uvs.push(u * 2, v);
    }
  }

  for (let r = 0; r < rings; r++) {
    for (let s = 0; s < radialSegments; s++) {
      const a = r * (radialSegments + 1) + s;
      const b = (r + 1) * (radialSegments + 1) + s;
      const c = (r + 1) * (radialSegments + 1) + (s + 1);
      const d = r * (radialSegments + 1) + (s + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function SagittariusA({
  body,
  registry,
  hovered,
  selected,
  ...handlers
}: BodyHandlers & {
  body: CelestialBody;
  registry: Registry;
  hovered: string | null;
  selected: string | null;
}) {
  const diskRef = useRef<THREE.Mesh>(null);
  const lensedRef = useRef<THREE.Mesh>(null);
  const tex = useMemo(() => accretionDiskTexture(), []);
  const size = body.size ?? 4.0;
  const horizonRadius = size * 0.82;
  const isActive = hovered === body.id || selected === body.id;

  const diskGeo = useMemo(
    () => createAccretionDiskGeometry(horizonRadius * 1.04, size * 3.4, 128, 24),
    [horizonRadius, size],
  );

  const lensedGeo = useMemo(
    () => createAccretionDiskGeometry(horizonRadius * 1.02, size * 2.8, 128, 24),
    [horizonRadius, size],
  );

  useFrame((_, delta) => {
    // Continuously swirl the plasma along the radial UV coordinates
    tex.offset.x = (tex.offset.x - delta * 0.07) % 1;
    if (diskRef.current) {
      diskRef.current.rotation.y += delta * 0.04;
    }
    if (lensedRef.current) {
      lensedRef.current.rotation.z += delta * 0.04;
    }
  });

  return (
    <group
      position={body.position ?? [0, 8, -130]}
      ref={(o) => {
        if (o) registry.set(body.id, o);
      }}
    >
      {/* 1. Lensed Vertical Halo (Interstellar Arched Ring behind Event Horizon) */}
      <mesh
        ref={lensedRef}
        geometry={lensedGeo}
        position={[0, 0, -0.12]}
        rotation={[Math.PI * 0.46, 0, 0]}
        renderOrder={1}
      >
        <meshBasicMaterial
          map={tex}
          transparent
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          opacity={0.72}
        />
      </mesh>

      {/* 2. True Event Horizon (Pure Black Cosmic Void Sphere) */}
      <mesh
        renderOrder={10}
        onClick={(e) => {
          e.stopPropagation();
          handlers.onSelect(body.id);
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          handlers.onHover(body.id);
        }}
        onPointerOut={() => handlers.onHover(null)}
      >
        <sphereGeometry args={[horizonRadius, 64, 64]} />
        <meshBasicMaterial color="#000000" />
      </mesh>

      {/* 3. Razor-sharp High Energy Photon Ring */}
      <mesh renderOrder={11} rotation={[-0.38, 0, 0]}>
        <ringGeometry args={[horizonRadius * 1.01, horizonRadius * 1.12, 128]} />
        <meshBasicMaterial
          color="#fff5dc"
          transparent
          opacity={0.95}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* 4. Equatorial Accretion Disk (Tilted Relativistic Swirling Plasma with Doppler Beaming) */}
      <mesh ref={diskRef} geometry={diskGeo} rotation={[-0.38, 0, 0.05]} renderOrder={12}>
        <AccretionDiskShaderMaterial texture={tex} />
      </mesh>

      {/* 5. Ambient Einstein Lensing Ring */}
      <mesh rotation={[-0.38, 0, 0]} renderOrder={2}>
        <ringGeometry args={[horizonRadius * 1.05, size * 3.8, 96]} />
        <meshBasicMaterial
          color="#ffaa33"
          transparent
          opacity={0.14}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* 6. Target Indicator Ring */}
      {isActive && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} renderOrder={20}>
          <ringGeometry args={[size * 3.7, size * 3.85, 64]} />
          <meshBasicMaterial color="#ffa040" transparent opacity={0.85} side={THREE.DoubleSide} />
        </mesh>
      )}

      {hovered === body.id && (
        <Html
          center
          distanceFactor={32}
          position={[0, size * 3.0, 0]}
          style={{ pointerEvents: "none" }}
        >
          <div className="whitespace-nowrap text-center">
            <div className="text-[14px] tracking-[0.3em] text-foreground font-medium drop-shadow-md">
              {body.name.toUpperCase()}
            </div>
            <div className="text-[9px] tracking-[0.2em] text-amber font-mono">{body.type}</div>
          </div>
        </Html>
      )}
    </group>
  );
}

function DeepStarObject({
  body,
  registry,
  hovered,
  selected,
  ...handlers
}: BodyHandlers & {
  body: CelestialBody;
  registry: Registry;
  hovered: string | null;
  selected: string | null;
}) {
  const ref = useRef<THREE.Mesh>(null);
  const companionRef = useRef<THREE.Mesh>(null);
  const glow = useMemo(() => glowTexture("#ffffff", body.color), [body.color]);
  const size = body.size ?? 3;
  const isActive = hovered === body.id || selected === body.id;

  useFrame((s, delta) => {
    if (ref.current) {
      ref.current.rotation.y += delta * 0.1;
    }
    if (companionRef.current) {
      const a = s.clock.elapsedTime * 0.8;
      companionRef.current.position.set(Math.cos(a) * (size * 1.6), 0, Math.sin(a) * (size * 1.6));
    }
  });

  return (
    <group
      position={body.position ?? [0, 0, -140]}
      ref={(o) => {
        if (o) registry.set(body.id, o);
      }}
    >
      <mesh
        ref={ref}
        onClick={(e) => {
          e.stopPropagation();
          handlers.onSelect(body.id);
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          handlers.onHover(body.id);
        }}
        onPointerOut={() => handlers.onHover(null)}
      >
        <sphereGeometry args={[size, 32, 32]} />
        <meshBasicMaterial color={body.color} />
      </mesh>

      <sprite scale={[size * 4.5, size * 4.5, 1]}>
        <spriteMaterial
          map={glow}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          opacity={0.8}
        />
      </sprite>

      {/* Sirius companion white dwarf */}
      {body.id === "sirius" && (
        <mesh ref={companionRef}>
          <sphereGeometry args={[0.35, 16, 16]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
      )}

      {/* Crab Pulsar radiation cones */}
      {body.id === "pulsar" && (
        <group>
          <mesh position={[0, size * 2.2, 0]}>
            <coneGeometry args={[size * 0.3, size * 4.2, 16, 1, true]} />
            <meshBasicMaterial
              color="#a8f0ff"
              transparent
              opacity={0.4}
              blending={THREE.AdditiveBlending}
            />
          </mesh>
          <mesh position={[0, -size * 2.2, 0]} rotation={[Math.PI, 0, 0]}>
            <coneGeometry args={[size * 0.3, size * 4.2, 16, 1, true]} />
            <meshBasicMaterial
              color="#a8f0ff"
              transparent
              opacity={0.4}
              blending={THREE.AdditiveBlending}
            />
          </mesh>
        </group>
      )}

      {isActive && (
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[size * 2.2, size * 2.35, 64]} />
          <meshBasicMaterial color="#8fb6ff" transparent opacity={0.8} side={THREE.DoubleSide} />
        </mesh>
      )}

      {hovered === body.id && (
        <Html
          center
          distanceFactor={30}
          position={[0, size * 2.5, 0]}
          style={{ pointerEvents: "none" }}
        >
          <div className="whitespace-nowrap text-center">
            <div className="text-[13px] tracking-[0.3em] text-foreground font-medium">
              {body.name.toUpperCase()}
            </div>
            <div className="text-[9px] tracking-[0.2em] text-muted-foreground">{body.type}</div>
          </div>
        </Html>
      )}
    </group>
  );
}

function DeepNebulaObject({
  body,
  registry,
  hovered,
  selected,
  ...handlers
}: BodyHandlers & {
  body: CelestialBody;
  registry: Registry;
  hovered: string | null;
  selected: string | null;
}) {
  const tex = useMemo(() => glowTexture(body.color, body.accent), [body.color, body.accent]);
  const size = body.size ?? 12;
  const isActive = hovered === body.id || selected === body.id;

  return (
    <group
      position={body.position ?? [0, 0, -150]}
      ref={(o) => {
        if (o) registry.set(body.id, o);
      }}
    >
      <sprite
        scale={[size * 2, size * 1.5, 1]}
        onClick={(e) => {
          e.stopPropagation();
          handlers.onSelect(body.id);
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          handlers.onHover(body.id);
        }}
        onPointerOut={() => handlers.onHover(null)}
      >
        <spriteMaterial
          map={tex}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          opacity={0.5}
        />
      </sprite>

      {/* Core dense cluster */}
      <mesh
        onClick={(e) => {
          e.stopPropagation();
          handlers.onSelect(body.id);
        }}
      >
        <sphereGeometry args={[size * 0.12, 16, 16]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.6} />
      </mesh>

      {isActive && (
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[size * 1.3, size * 1.4, 64]} />
          <meshBasicMaterial color="#d0a8ff" transparent opacity={0.8} side={THREE.DoubleSide} />
        </mesh>
      )}

      {hovered === body.id && (
        <Html
          center
          distanceFactor={35}
          position={[0, size * 1.3, 0]}
          style={{ pointerEvents: "none" }}
        >
          <div className="whitespace-nowrap text-center">
            <div className="text-[14px] tracking-[0.3em] text-foreground font-medium">
              {body.name.toUpperCase()}
            </div>
            <div className="text-[9px] tracking-[0.2em] text-violet-300">{body.type}</div>
          </div>
        </Html>
      )}
    </group>
  );
}

/* ---------------------------- orbit path --------------------------- */

function OrbitPath({ radius, active }: { radius: number; active: boolean }) {
  const line = useMemo(() => {
    const points = Array.from({ length: 129 }, (_, i) => {
      const angle = (i / 128) * Math.PI * 2;
      return new THREE.Vector3(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);
    });
    return new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(points),
      new THREE.LineBasicMaterial({ color: "#8ca8bf", transparent: true, opacity: 0.2 }),
    );
  }, [radius]);
  useEffect(() => {
    line.material.opacity = active ? 0.52 : 0.2;
  }, [line, active]);
  useEffect(
    () => () => {
      line.geometry.dispose();
      line.material.dispose();
    },
    [line],
  );
  return <primitive object={line} />;
}

function CometOrbitPath() {
  const points = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    const a = 22;
    const b = 8.5;
    for (let i = 0; i <= 128; i++) {
      const ang = (i / 128) * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(ang) * a, Math.sin(ang * 1.5) * 3.2, Math.sin(ang) * b));
    }
    return new THREE.BufferGeometry().setFromPoints(pts);
  }, []);

  return (
    <primitive
      object={
        new THREE.Line(
          points,
          new THREE.LineBasicMaterial({ color: "#48c8b0", transparent: true, opacity: 0.22 }),
        )
      }
    />
  );
}

/* --------------------------- camera rig ---------------------------- */

function CameraRig({
  registry,
  focusId,
  closeUp,
}: {
  registry: Registry;
  focusId: string | null;
  closeUp: boolean;
}) {
  const { camera, size: viewport } = useThree();
  const target = useRef(new THREE.Vector3());
  const desired = useRef(new THREE.Vector3(0, 18, 52));
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
  const worldPosition = useRef(new THREE.Vector3());
  const direction = useRef(new THREE.Vector3());
  const origin = useRef(new THREE.Vector3());
  const previousTarget = useRef(new THREE.Vector3());
  const flying = useRef(true);
  // Idle auto-drift: tracks time since last user interaction
  const lastInteraction = useRef(Date.now());
  const idleActive = useRef(false);

  useEffect(() => {
    flying.current = true;
  }, [focusId, closeUp]);

  // Listen for user interaction to reset idle timer
  useEffect(() => {
    const reset = () => {
      lastInteraction.current = Date.now();
      idleActive.current = false;
    };
    window.addEventListener("pointerdown", reset);
    window.addEventListener("pointermove", reset);
    window.addEventListener("wheel", reset);
    window.addEventListener("keydown", reset);
    return () => {
      window.removeEventListener("pointerdown", reset);
      window.removeEventListener("pointermove", reset);
      window.removeEventListener("wheel", reset);
      window.removeEventListener("keydown", reset);
    };
  }, []);

  useFrame((_, d) => {
    if (camera instanceof THREE.PerspectiveCamera) {
      // R3F can refresh the projection during resize. Reconcile only when needed.
      const framing = inspectionFraming(viewport.width, viewport.height, 1, false, camera.fov);
      const horizontal = focusId ? framing.offsetX : 0;
      const vertical = focusId ? framing.offsetY : 0;
      const view = camera.view;
      if (
        focusId &&
        (!view?.enabled ||
          view.offsetX !== horizontal ||
          view.offsetY !== vertical ||
          view.fullWidth !== viewport.width ||
          view.fullHeight !== viewport.height)
      ) {
        camera.setViewOffset(
          viewport.width,
          viewport.height,
          horizontal,
          vertical,
          viewport.width,
          viewport.height,
        );
      } else if (!focusId && view?.enabled) {
        camera.clearViewOffset();
      }
    }
    const k = 1 - Math.exp(-2.0 * d);
    previousTarget.current.copy(target.current);
    const obj = focusId ? registry.get(focusId) : null;
    if (obj) {
      const wp = obj.getWorldPosition(worldPosition.current);
      target.current.lerp(wp, k);
      const body = focusId ? BY_ID[focusId] : undefined;
      const size = body?.size ?? 1;

      // Adjust camera distance nicely for deep sky objects vs planets
      let dist = closeUp ? Math.max(1.6, size * 3.2) : Math.max(4.5, size * 8.5 + 3);
      if (closeUp && camera instanceof THREE.PerspectiveCamera) {
        dist = Math.max(
          dist,
          inspectionFraming(viewport.width, viewport.height, size, !!body?.rings, camera.fov)
            .distance,
        );
      }
      if (body?.category === "NEBULAE" || body?.category === "GALAXIES") {
        dist = closeUp ? size * 1.8 : size * 3.5;
      }
      if (focusId === "black-hole") {
        dist = closeUp ? 9.2 : 18.5;
      }

      const dir = direction.current.copy(camera.position).sub(target.current);
      if (dir.lengthSq() < 0.0001) dir.set(0, 0.4, 1);
      dir.normalize();

      // Give black hole an elevated cinematic 3D perspective angle
      if (focusId === "black-hole") {
        if (dir.y < 0.25) {
          dir.y = 0.32;
          dir.normalize();
        }
      }

      desired.current.copy(wp).add(dir.multiplyScalar(dist));
    } else {
      target.current.lerp(origin.current, k);
      const dir = direction.current.copy(camera.position).setY(0);
      if (dir.lengthSq() < 0.001) dir.set(0, 0, 1);
      desired.current.copy(dir.normalize().multiplyScalar(58));
      desired.current.y = 28;
    }
    if (flying.current) {
      camera.position.lerp(desired.current, k * 0.92);
      if (
        camera.position.distanceToSquared(desired.current) < 0.0025 &&
        target.current.distanceToSquared(obj ? worldPosition.current : origin.current) < 0.0025
      ) {
        flying.current = false;
      }
    } else {
      // Follow the target's movement without overwriting the user's orbit or zoom.
      camera.position.add(
        previousTarget.current.subVectors(target.current, previousTarget.current),
      );
    }

    // Idle auto-drift: gentle auto-rotate after 8 seconds of inactivity
    const ctrl = controls.current;
    if (ctrl) {
      const idleMs = Date.now() - lastInteraction.current;
      if (idleMs > 8000 && !focusId) {
        if (!idleActive.current) {
          idleActive.current = true;
        }
        ctrl.autoRotate = true;
        ctrl.autoRotateSpeed = 0.15;
      } else {
        if (idleActive.current) {
          idleActive.current = false;
        }
        ctrl.autoRotate = false;
      }
      ctrl.target.copy(target.current);
      ctrl.update();
    }
  });

  return (
    <OrbitControls
      ref={controls}
      onStart={() => {
        flying.current = false;
        lastInteraction.current = Date.now();
        idleActive.current = false;
      }}
      enablePan={false}
      enableDamping
      dampingFactor={0.04}
      minDistance={1.2}
      maxDistance={320}
      zoomSpeed={0.65}
      rotateSpeed={0.55}
    />
  );
}

/* ------------------------ deep space probe ------------------------- */

function DeepSpaceProbe({ registry }: { registry: Registry }) {
  const activeProbe = useCosmos((s) => s.activeProbe);
  const completeProbeMission = useCosmos((s) => s.completeProbeMission);
  const probeMesh = useRef<THREE.Group>(null);
  const progress = useRef(0);
  const label = useRef<HTMLDivElement>(null);
  const startPos = useMemo(() => new THREE.Vector3(), []);
  const endPos = useMemo(() => new THREE.Vector3(), []);
  useEffect(() => {
    progress.current = 0;
  }, [activeProbe]);

  useFrame((_, delta) => {
    if (!activeProbe || useCosmos.getState().isPaused) return;
    const earthObj = registry.get("earth");
    const targetObj = registry.get(activeProbe.targetId);
    if (!earthObj || !targetObj) return;

    earthObj.getWorldPosition(startPos);
    targetObj.getWorldPosition(endPos);

    const nextProgress = progress.current + Math.min(delta, 0.05) * 0.22;
    progress.current = nextProgress;
    if (nextProgress >= 1) {
      completeProbeMission(activeProbe.targetId);
      return;
    }
    if (label.current)
      label.current.textContent = `Telemetry Probe: ${Math.round(nextProgress * 100)}%`;

    if (probeMesh.current) {
      const currentPos = probeMesh.current.position.lerpVectors(startPos, endPos, nextProgress);
      const arc = Math.sin(nextProgress * Math.PI) * 5.0;
      currentPos.y += arc;
      probeMesh.current.position.copy(currentPos);
      probeMesh.current.lookAt(endPos);
    }
  });

  if (!activeProbe) return null;

  return (
    <group ref={probeMesh}>
      <mesh>
        <boxGeometry args={[0.22, 0.22, 0.38]} />
        <meshStandardMaterial color="#d4af37" metalness={0.85} roughness={0.15} />
      </mesh>
      <mesh position={[0, 0.18, 0.08]} rotation={[-Math.PI / 4, 0, 0]}>
        <cylinderGeometry args={[0.26, 0.03, 0.08, 16]} />
        <meshStandardMaterial color="#f0f4f8" metalness={0.9} roughness={0.1} />
      </mesh>
      <pointLight color="#60d0ff" intensity={8} distance={5} />
      <Html center position={[0, 0.65, 0]} style={{ pointerEvents: "none" }}>
        <div
          ref={label}
          className="label-mono rounded bg-amber/20 px-2 py-0.5 text-[9px] text-amber border border-amber/40 shadow-lg whitespace-nowrap animate-pulse"
        >
          Telemetry Probe: 0%
        </div>
      </Html>
    </group>
  );
}

/* -------------------- gravity assist slingshot --------------------- */

function GravitySlingshotSim({ registry }: { registry: Registry }) {
  const activeSlingshot = useCosmos((s) => s.activeSlingshot);
  const completeSlingshot = useCosmos((s) => s.completeSlingshot);

  const shipRef = useRef<THREE.Group>(null);
  const progress = useRef(0);
  const velocityLabel = useRef<HTMLDivElement>(null);
  const forward = useMemo(() => new THREE.Vector3(0, 0, 1), []);
  const flightPosition = useMemo(() => new THREE.Vector3(), []);
  const flightTangent = useMemo(() => new THREE.Vector3(), []);
  useEffect(() => {
    progress.current = 0;
  }, [activeSlingshot]);
  const curveRef = useRef<THREE.CatmullRomCurve3 | null>(null);
  const lineGeoRef = useRef<THREE.BufferGeometry | null>(null);

  const targetId = activeSlingshot?.targetId;
  const targetObj = targetId ? registry.get(targetId) : null;

  useMemo(() => {
    if (!targetObj) {
      curveRef.current = null;
      lineGeoRef.current = null;
      return;
    }
    const targetPos = new THREE.Vector3();
    targetObj.getWorldPosition(targetPos);

    // Hyperbolic flyby path relative to target's position
    const p0 = new THREE.Vector3(targetPos.x - 16, targetPos.y + 3.5, targetPos.z - 12);
    const p1 = new THREE.Vector3(targetPos.x - 6, targetPos.y + 1.2, targetPos.z - 4);
    const p2 = new THREE.Vector3(targetPos.x + 0.8, targetPos.y + 0.5, targetPos.z + 1.2); // Periapsis
    const p3 = new THREE.Vector3(targetPos.x + 7, targetPos.y - 0.8, targetPos.z + 5);
    const p4 = new THREE.Vector3(targetPos.x + 20, targetPos.y - 2.5, targetPos.z + 14);

    const curve = new THREE.CatmullRomCurve3([p0, p1, p2, p3, p4]);
    curveRef.current = curve;
    const pts = curve.getPoints(80);
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    lineGeoRef.current = geo;
  }, [targetObj]);

  const trajectory = useMemo(
    () =>
      lineGeoRef.current
        ? new THREE.Line(
            lineGeoRef.current,
            new THREE.LineBasicMaterial({ color: "#38bdf8", transparent: true, opacity: 0.75 }),
          )
        : null,
    [targetObj],
  );
  useEffect(
    () => () => {
      trajectory?.geometry.dispose();
      trajectory?.material.dispose();
    },
    [trajectory],
  );

  useFrame((_, delta) => {
    if (!activeSlingshot || !curveRef.current || useCosmos.getState().isPaused) return;
    const d = Math.min(delta, 0.05);

    // Speed up dynamically near periapsis (progress ~ 0.5) to mimic orbital mechanics
    const distToCenter = Math.abs(progress.current - 0.5);
    const velocityMultiplier = 1.0 + Math.max(0, 1.0 - distToCenter * 2.5) * 1.8;
    const nextProgress = progress.current + d * 0.22 * velocityMultiplier;
    progress.current = nextProgress;

    if (nextProgress >= 1) {
      completeSlingshot();
      return;
    }
    if (velocityLabel.current) {
      const velocity = THREE.MathUtils.lerp(
        activeSlingshot.vIn,
        activeSlingshot.vOut,
        Math.pow(nextProgress, 0.7),
      );
      velocityLabel.current.textContent = `Gravity Assist: ${velocity.toFixed(1)} km/s (ΔV +${(velocity - activeSlingshot.vIn).toFixed(1)})`;
    }

    if (shipRef.current) {
      const pos = curveRef.current.getPointAt(Math.min(0.999, nextProgress), flightPosition);
      shipRef.current.position.copy(pos);
      const tangent = curveRef.current.getTangentAt(Math.min(0.999, nextProgress), flightTangent);
      shipRef.current.quaternion.setFromUnitVectors(forward, tangent);
    }
  });

  if (!activeSlingshot || !curveRef.current || !lineGeoRef.current) return null;

  const currentV = THREE.MathUtils.lerp(
    activeSlingshot.vIn,
    activeSlingshot.vOut,
    Math.pow(activeSlingshot.progress, 0.7),
  ).toFixed(1);

  return (
    <group>
      {/* Hyperbolic trajectory glow line */}
      {trajectory && <primitive object={trajectory} />}

      {/* Flyby spacecraft probe */}
      <group ref={shipRef}>
        <mesh>
          <coneGeometry args={[0.18, 0.45, 12]} />
          <meshStandardMaterial color="#f8fafc" metalness={0.9} roughness={0.15} />
        </mesh>
        {/* Solar panels */}
        <mesh position={[0.35, 0, 0]}>
          <boxGeometry args={[0.5, 0.02, 0.2]} />
          <meshStandardMaterial color="#2563eb" metalness={0.8} roughness={0.2} />
        </mesh>
        <mesh position={[-0.35, 0, 0]}>
          <boxGeometry args={[0.5, 0.02, 0.2]} />
          <meshStandardMaterial color="#2563eb" metalness={0.8} roughness={0.2} />
        </mesh>
        {/* Ion thruster flare */}
        <pointLight color="#38bdf8" intensity={12} distance={4} />
        <Html center position={[0, 0.75, 0]} style={{ pointerEvents: "none" }}>
          <div className="label-mono rounded bg-sky-950/80 px-2 py-0.5 text-[9px] text-sky-300 border border-sky-400/50 shadow-xl whitespace-nowrap">
            <span ref={velocityLabel}>Gravity Assist: {currentV} km/s</span>
          </div>
        </Html>
      </group>
    </group>
  );
}

/* -------------------- astronomical ruler tool ---------------------- */

function CosmicRulerVisualizer({ registry }: { registry: Registry }) {
  const isRulerActive = useCosmos((s) => s.isRulerActive);
  const rulerPoints = useCosmos((s) => s.rulerPoints);
  const pulseRef = useRef<THREE.Mesh>(null);
  const pulseProgress = useRef(0);

  const [idA, idB] = rulerPoints;
  const objA = idA ? registry.get(idA) : null;
  const objB = idB ? registry.get(idB) : null;

  const posA = useRef(new THREE.Vector3());
  const posB = useRef(new THREE.Vector3());
  const rulerLine = useMemo(() => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(6), 3));
    const material = new THREE.LineBasicMaterial({
      color: "#f59e0b",
      transparent: true,
      opacity: 0.85,
    });
    return new THREE.Line(geometry, material);
  }, []);
  useEffect(
    () => () => {
      rulerLine.geometry.dispose();
      rulerLine.material.dispose();
    },
    [rulerLine],
  );

  useFrame((_, delta) => {
    if (!isRulerActive || !objA || !objB) return;
    objA.getWorldPosition(posA.current);
    objB.getWorldPosition(posB.current);

    const positions = rulerLine.geometry.getAttribute("position") as THREE.BufferAttribute;
    positions.setXYZ(0, posA.current.x, posA.current.y, posA.current.z);
    positions.setXYZ(1, posB.current.x, posB.current.y, posB.current.z);
    positions.needsUpdate = true;
    rulerLine.geometry.computeBoundingSphere();

    // Animate photon packet at speed of light along the ruler line
    pulseProgress.current = (pulseProgress.current + delta * 0.8) % 1;
    if (pulseRef.current) {
      pulseRef.current.position.lerpVectors(posA.current, posB.current, pulseProgress.current);
    }
  });

  if (!isRulerActive) return null;

  return (
    <group>
      {objA && objB && (
        <>
          <primitive object={rulerLine} />
          {/* Light packet photon traveling at speed c */}
          <mesh ref={pulseRef}>
            <sphereGeometry args={[0.2, 12, 12]} />
            <meshBasicMaterial color="#ffffff" />
            <pointLight color="#f59e0b" intensity={6} distance={6} />
          </mesh>
        </>
      )}
    </group>
  );
}

/* --------------------- eclipse shadow cone ------------------------- */

function EclipseVisualizer({ registry }: { registry: Registry }) {
  const activeEclipse = useCosmos((s) => s.activeEclipse);
  const coneRef = useRef<THREE.Mesh>(null);

  useFrame(() => {
    if (!activeEclipse) return;
    const earthObj = registry.get("earth");
    const moonObj = registry.get("moon");
    if (!earthObj || !moonObj || !coneRef.current) return;

    const earthPos = new THREE.Vector3();
    const moonPos = new THREE.Vector3();
    earthObj.getWorldPosition(earthPos);
    moonObj.getWorldPosition(moonPos);

    // Align cone from Moon toward Earth
    const dir = new THREE.Vector3().subVectors(earthPos, moonPos);
    const len = dir.length();
    const mid = new THREE.Vector3().addVectors(moonPos, earthPos).multiplyScalar(0.5);

    coneRef.current.position.copy(mid);
    coneRef.current.scale.set(1, len, 1);
    coneRef.current.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  });

  if (!activeEclipse) return null;

  return (
    <mesh ref={coneRef}>
      <cylinderGeometry args={[0.06, 0.45, 1, 24]} />
      <meshBasicMaterial
        color="#020617"
        transparent
        opacity={0.55}
        side={THREE.DoubleSide}
        depthWrite={false}
      />
    </mesh>
  );
}

/* ----------------------- parallax backdrop scene ------------------- */

function ParallaxScene({
  tier,
  quality,
  collectStardust,
}: {
  tier: number;
  quality: QualityConfig;
  collectStardust: () => void;
}) {
  const { px, py } = useMouseParallax();
  return (
    <>
      <Starfield tier={tier} px={px} py={py} />
      <BackgroundNebula
        position={[-90, 30, -140]}
        color="rgba(140,90,220,0.55)"
        scale={190}
        px={px}
        py={py}
      />
      <BackgroundNebula
        position={[120, -40, -180]}
        color="rgba(60,120,220,0.45)"
        scale={220}
        px={px}
        py={py}
      />
      <BackgroundNebula
        position={[40, 60, -220]}
        color="rgba(220,110,160,0.35)"
        scale={160}
        px={px}
        py={py}
      />
      <ShootingStars onCatch={collectStardust} />
      {quality.tier <= 2 && (
        <CosmicDust count={quality.tier === 0 ? 600 : quality.tier === 1 ? 400 : 200} />
      )}
    </>
  );
}

/* --------------------------- main scene ---------------------------- */

function PostcardCapture() {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    // Capture synchronously in the same task as drawImage. Normal frames can
    // discard their drawing buffer instead of retaining it on the GPU.
    const capture = () => gl.render(scene, camera);
    window.addEventListener("cosmic:capture", capture);
    return () => window.removeEventListener("cosmic:capture", capture);
  }, [gl, scene, camera]);
  return null;
}

function SceneBootstrap({
  onReady,
  onWarm,
  onError,
}: {
  onReady: () => void;
  onWarm: () => void;
  onError: () => void;
}) {
  const { gl, scene, camera } = useThree();
  const gate = useRef<ReturnType<typeof createSceneReadiness> | null>(null);
  useEffect(() => {
    let cancelled = false;
    let frame = 0;
    const readiness = createSceneReadiness(() => {
      frame = requestAnimationFrame(() => {
        if (!cancelled) onReady();
      });
    });
    gate.current = readiness;
    void gl
      .compileAsync(scene, camera)
      .then(() => {
        if (cancelled) return;
        gl.render(scene, camera);
        onWarm();
        readiness.warm();
      })
      .catch(() => {
        if (!cancelled) onError();
      });
    return () => {
      cancelled = true;
      readiness.cancel();
      cancelAnimationFrame(frame);
    };
  }, [gl, scene, camera, onReady, onWarm, onError]);
  useFrame(() => gate.current?.frame());
  return null;
}

export function UniverseScene({
  focusId,
  selectedId,
  closeUp,
  onSelect,
  onReady,
  onWarm,
  onStartupError,
}: {
  focusId: string | null;
  selectedId: string | null;
  closeUp: boolean;
  onSelect: (id: string | null) => void;
  onReady: () => void;
  onWarm: () => void;
  onStartupError: () => void;
}) {
  const [hovered, setHovered] = useState<string | null>(null);
  const registry = useRef<Registry>(new Map());
  const quality = useQuality((s) => s.config);
  const tier = Math.min(perfTier(), quality.tier >= 2 ? 0.5 : 1);
  const [visible, setVisible] = useState(() => !document.hidden);
  useEffect(() => {
    const update = () => setVisible(!document.hidden);
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);
  const degradeTier = useQuality((s) => s.degradeTier);

  const speed = useCosmos((s) => s.speed);
  const isPaused = useCosmos((s) => s.isPaused);
  const showConstellations = useCosmos((s) => s.showConstellations);
  const showOrbits = useCosmos((s) => s.showOrbits);
  const collectStardust = useCosmos((s) => s.collectStardust);

  useEffect(() => {
    document.body.style.cursor = hovered ? "pointer" : "default";
    return () => {
      document.body.style.cursor = "default";
    };
  }, [hovered]);

  const handleSelect = (id: string | null) => {
    if (id) {
      cosmicAudio.playSelectSound();
    }
    onSelect(id);
  };

  const solarPlanets = BODIES.filter(
    (b) => SYSTEM_IDS.includes(b.id) && b.id !== "sun" && !b.isComet,
  );
  const halley = BY_ID["halley"];

  return (
    <Canvas
      camera={{ position: [0, 18, 52], fov: 55, near: 0.05, far: 1200 }}
      dpr={quality.dpr}
      frameloop={visible ? "always" : "never"}
      gl={{
        antialias: quality.tier <= 1,
        powerPreference: "high-performance",
      }}
      onPointerMissed={() => handleSelect(null)}
    >
      <color attach="background" args={["#05060d"]} />
      <PostcardCapture />
      <SceneBootstrap onReady={onReady} onWarm={onWarm} onError={onStartupError} />
      <fog attach="fog" args={["#05060d", 180, 850]} />
      <PerformanceMonitor flipflops={1} onDecline={degradeTier} onFallback={degradeTier} />
      <ambientLight intensity={0.14} />
      <pointLight intensity={3.2} decay={0} color="#fff1dd" />
      <hemisphereLight intensity={0.2} color="#a8bfe0" groundColor="#101420" />

      {/* Phase 1: Parallax, Dust & Enhanced Starfield */}
      <ParallaxScene tier={tier} quality={quality} collectStardust={collectStardust} />

      {/* Constellations Layer */}
      <ConstellationSky enabled={showConstellations && !selectedId && !closeUp} />

      {/* The Sun */}
      <group visible={!closeUp || focusId === "sun"}>
        <Sun registry={registry.current} onSelect={handleSelect} onHover={setHovered} />
      </group>

      {/* Asteroid Belt */}
      <group visible={!closeUp}>
        <AsteroidBelt
          speed={speed}
          paused={isPaused || closeUp}
          tier={tier}
          asteroidCount={quality.asteroidCount}
        />
      </group>

      {/* Deep Space Autonomous Probe */}
      <DeepSpaceProbe registry={registry.current} />

      {/* Phase 2: Gravity Assist Simulator */}
      <GravitySlingshotSim registry={registry.current} />

      {/* Phase 2: Astronomical Laser Ruler */}
      <CosmicRulerVisualizer registry={registry.current} />

      {/* Phase 2: Eclipse Shadow Alignment */}
      <EclipseVisualizer registry={registry.current} />

      {/* Solar System Bodies */}
      {solarPlanets.map((p) => (
        <group key={p.id}>
          <Body
            body={p}
            registry={registry.current}
            hovered={hovered}
            selected={selectedId}
            paused={isPaused || (closeUp && focusId === p.id)}
            speed={speed}
            tier={tier}
            showTracks={showOrbits && !closeUp}
            inspectionId={closeUp ? focusId : null}
            onSelect={handleSelect}
            onHover={setHovered}
          />
        </group>
      ))}

      {/* Comet Halley */}
      {halley && (
        <group visible={!closeUp || focusId === "halley"}>
          {showOrbits && <CometOrbitPath />}
          <CometObject
            body={halley}
            registry={registry.current}
            hovered={hovered}
            selected={selectedId}
            paused={isPaused || (closeUp && focusId === "halley")}
            speed={speed}
            onSelect={handleSelect}
            onHover={setHovered}
          />
        </group>
      )}

      {/* Deep Space: Sagittarius A* (Supermassive Black Hole) */}
      {BY_ID["black-hole"] && (
        <group visible={!closeUp || focusId === "black-hole"}>
          <SagittariusA
            body={BY_ID["black-hole"]}
            registry={registry.current}
            hovered={hovered}
            selected={selectedId}
            onSelect={handleSelect}
            onHover={setHovered}
          />
        </group>
      )}

      {/* Deep Space Stars & Remnants */}
      {["betelgeuse", "sirius", "pulsar"].map((id) => {
        const b = BY_ID[id];
        if (!b) return null;
        return (
          <group key={id} visible={!closeUp || focusId === id}>
            <DeepStarObject
              key={id}
              body={b}
              registry={registry.current}
              hovered={hovered}
              selected={selectedId}
              onSelect={handleSelect}
              onHover={setHovered}
            />
          </group>
        );
      })}

      {/* Deep Space Nebulae & Galaxies */}
      {["orion-nebula", "crab-nebula", "andromeda"].map((id) => {
        const b = BY_ID[id];
        if (!b) return null;
        return (
          <group key={id} visible={!closeUp || focusId === id}>
            <DeepNebulaObject
              key={id}
              body={b}
              registry={registry.current}
              hovered={hovered}
              selected={selectedId}
              onSelect={handleSelect}
              onHover={setHovered}
            />
          </group>
        );
      })}

      <CameraRig registry={registry.current} focusId={focusId} closeUp={closeUp} />
    </Canvas>
  );
}
