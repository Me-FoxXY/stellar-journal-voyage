import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { Environment, Html, Lightformer, OrbitControls, PerformanceMonitor } from "@react-three/drei";
import { useEffect, useMemo, useRef, useState, type ComponentRef } from "react";
import * as THREE from "three";
import {
  BODIES,
  BY_ID,
  MOONS_OF,
  SYSTEM_IDS,
  DEEP_SKY_IDS,
  CONSTELLATIONS,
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
import { Atmosphere, PlanetRings } from "./SolarEffects";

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
}: {
  count: number;
  radius: number;
  size: number;
  speed: number;
}) {
  const ref = useRef<THREE.Points>(null);
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const c = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const v = new THREE.Vector3()
        .randomDirection()
        .multiplyScalar(radius * (0.6 + Math.random() * 0.4));
      pos.set([v.x, v.y, v.z], i * 3);
      const r = Math.random();
      const hue = r < 0.7 ? 0.6 : r < 0.9 ? 0.09 : 0.75;
      c.setHSL(hue, 0.45, 0.6 + Math.random() * 0.4);
      col.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    return g;
  }, [count, radius]);

  useFrame((state, delta) => {
    if (!ref.current) return;
    ref.current.rotation.y += delta * speed;
    const m = ref.current.material as THREE.PointsMaterial;
    m.opacity = 0.75 + Math.sin(state.clock.elapsedTime * 0.8) * 0.08;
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

export function Starfield({ tier }: { tier: number }) {
  return (
    <group>
      <StarLayer count={Math.round(2600 * tier)} radius={280} size={1.1} speed={0.003} />
      <StarLayer count={Math.round(1400 * tier)} radius={160} size={0.7} speed={0.006} />
      <StarLayer count={Math.round(700 * tier)} radius={80} size={0.45} speed={0.012} />
    </group>
  );
}

/* ----------------------------- nebulae ----------------------------- */

function BackgroundNebula({
  position,
  color,
  scale,
}: {
  position: [number, number, number];
  color: string;
  scale: number;
}) {
  const tex = useMemo(() => glowTexture("rgba(255,255,255,0.22)", color), [color]);
  const ref = useRef<THREE.Sprite>(null);
  useFrame((s) => {
    if (ref.current)
      ref.current.material.opacity = 0.16 + Math.sin(s.clock.elapsedTime * 0.2 + scale) * 0.04;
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

/* ----------------------- constellations ---------------------------- */

function ConstellationsMesh() {
  const linesGeos = useMemo(() => {
    return CONSTELLATIONS.map((c) => {
      const pts: THREE.Vector3[] = [];
      c.connections.forEach(([i1, i2]) => {
        const s1 = c.stars[i1]!;
        const s2 = c.stars[i2]!;
        pts.push(new THREE.Vector3(...s1));
        pts.push(new THREE.Vector3(...s2));
      });
      return new THREE.BufferGeometry().setFromPoints(pts);
    });
  }, []);

  return (
    <group>
      {CONSTELLATIONS.map((c, i) => (
        <group key={c.id}>
          {/* Constellation line segments */}
          <primitive
            object={
              new THREE.LineSegments(
                linesGeos[i]!,
                new THREE.LineBasicMaterial({
                  color: "#5e90d8",
                  transparent: true,
                  opacity: 0.35,
                }),
              )
            }
          />
          {/* Star points in constellation */}
          {c.stars.map((pos, sIdx) => (
            <mesh key={sIdx} position={pos}>
              <sphereGeometry args={[0.45, 8, 8]} />
              <meshBasicMaterial color="#a8d0ff" />
            </mesh>
          ))}
          {/* Constellation Label */}
          <Html
            center
            position={c.stars[0] ?? [0, 0, 0]}
            distanceFactor={45}
            style={{ pointerEvents: "none" }}
          >
            <div className="label-mono whitespace-nowrap text-[9px] tracking-[0.25em] text-primary/75 uppercase select-none font-medium">
              ✦ {c.label}
            </div>
          </Html>
        </group>
      ))}
    </group>
  );
}

/* --------------------------- asteroid belt -------------------------- */

function AsteroidBelt({ speed, paused, tier }: { speed: number; paused: boolean; tier: number }) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const groupRef = useRef<THREE.Group>(null);
  const count = Math.round(380 * tier);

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
    meshRef.current.instanceMatrix.needsUpdate = true;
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
    return surfaceTexture({ style: "terran", base: b.color, accent: b.accent, seed: 3, water: 0.49, size: resolution });
  if (b.bands)
    return surfaceTexture({ style: "gas", base: b.color, accent: b.accent, seed: b.id.length, size: resolution, storm: b.id === "jupiter" });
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
  const tex = useMemo(
    () => surfaceTexture({ style: "lava", base: "#ff7a1a", accent: "#fff0c2", seed: 21 }),
    [],
  );
  const glow = useMemo(() => glowTexture("rgba(255,240,200,0.95)", "rgba(255,140,40,0.35)"), []);

  useFrame((s, d) => {
    if (ref.current) {
      ref.current.rotation.y += d * 0.05;
      tex.offset.x = (s.clock.elapsedTime * 0.01) % 1;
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
        <sphereGeometry args={[3.4, 48, 48]} />
        <meshBasicMaterial map={tex} toneMapped={false} />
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
      <pointLight intensity={900} distance={400} decay={2} color="#ffd9a0" />
    </group>
  );
}

/* ----------------------- comet (Halley) ---------------------------- */

function createCometTailGeometry(length = 1, startWidth = 0.3, endWidth = 2.2) {
  const geo = new THREE.BufferGeometry();
  const positions = new Float32Array([
    // Triangle 1
    0, -startWidth * 0.5, 0,
    length, -endWidth * 0.5, 0,
    0, startWidth * 0.5, 0,
    // Triangle 2
    0, startWidth * 0.5, 0,
    length, -endWidth * 0.5, 0,
    length, endWidth * 0.5, 0,
  ]);
  const uvs = new Float32Array([
    0, 0,
    1, 0,
    0, 1,
    0, 1,
    1, 0,
    1, 1,
  ]);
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

  const comaTex = useMemo(
    () => glowTexture("rgba(230,250,255,0.95)", "rgba(70,180,240,0.35)"),
    [],
  );
  const ionTex = useMemo(() => cometTailTexture([160, 240, 255], [40, 150, 240]), []);
  const dustTex = useMemo(() => cometTailTexture([255, 245, 210], [220, 170, 100]), []);

  const ionGeo = useMemo(() => createCometTailGeometry(1, 0.25, 1.4), []);
  const dustGeo = useMemo(() => createCometTailGeometry(1, 0.35, 2.4), []);

  useFrame((_, delta) => {
    if (!paused) {
      const a = 22;
      const b = 8.5;
      const currentDist = Math.hypot(Math.cos(angleRef.current) * a, Math.sin(angleRef.current) * b);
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
          <Html
            center
            distanceFactor={18}
            position={[0, 0.9, 0]}
            style={{ pointerEvents: "none" }}
          >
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
  ...handlers
}: BodyHandlers & {
  body: CelestialBody;
  registry: Registry;
  hovered: string | null;
  selected: string | null;
  paused: boolean;
  speed: number;
  tier: number;
}) {
  const orbit = useRef<THREE.Group>(null);
  const spin = useRef<THREE.Mesh>(null);
  const cloudRef = useRef<THREE.Mesh>(null);
  const tex = useMemo(() => bodyTexture(body, tier), [body, tier]);
  const clouds = useMemo(
    () =>
      body.cloudy
        ? surfaceTexture({ style: "cloud", base: "#fff", accent: "#fff", seed: 17, size: tier > 0.6 ? 512 : 256 })
        : null,
    [body.cloudy, tier],
  );
  const size = body.size ?? 0.4;
  const isActive = hovered === body.id || selected === body.id;

  const segments = tier > 0.6 ? (isActive ? 48 : 32) : 24;

  useFrame((_, rawDelta) => {
    const d = Math.min(rawDelta, 0.05);
    if (orbit.current && !paused) {
      orbit.current.rotation.y += d * (body.orbitSpeed ?? 0.1) * 0.35 * speed;
    }
    if (!paused && spin.current) spin.current.rotation.y += d * (body.spinSpeed ?? 0.2);
    if (!paused && cloudRef.current) cloudRef.current.rotation.y += d * 0.045;
  });

  return (
    <group ref={orbit} rotation-y={body.id.length * 1.1}>
      <group
        position={[body.orbitRadius ?? 0, 0, 0]}
        ref={(o) => {
          if (o) registry.set(body.id, o);
        }}
      >
        <mesh
          ref={spin}
          rotation-z={body.id === "uranus" ? 1.7 : 0.15}
          onClick={(e: ThreeEvent<MouseEvent>) => {
            e.stopPropagation();
            handlers.onSelect(body.id);
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            handlers.onHover(body.id);
          }}
          onPointerOut={() => handlers.onHover(null)}
        >
          <sphereGeometry args={[size, segments, Math.round(segments * 0.67)]} />
          <meshStandardMaterial map={tex} roughness={body.id === "earth" ? 0.5 : 0.88} metalness={0} />
          {clouds && (
            <mesh ref={cloudRef} scale={1.014}>
              <sphereGeometry args={[size, 24, 16]} />
              <meshStandardMaterial map={clouds} transparent opacity={0.68} depthWrite={false} />
            </mesh>
          )}
        </mesh>

        {/* atmosphere */}
        {(body.cloudy || body.bands) && (
          <Atmosphere size={size} color={body.id === "earth" ? body.color : body.accent} />
        )}

        {/* rings */}
        {body.rings && (
          <PlanetRings size={size} color={body.color} segments={tier > 0.6 ? 96 : 48} />
        )}

        {/* targeting ring */}
        {isActive && (
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[size * 2.1, size * 2.2, 64]} />
            <meshBasicMaterial color="#8fb6ff" transparent opacity={0.7} side={THREE.DoubleSide} />
          </mesh>
        )}

        {hovered === body.id && (
          <Html
            center
            position={[0, size * 2.6, 0]}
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
              {...handlers}
            />
          );
        })}
      </group>
    </group>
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

      {/* 4. Equatorial Accretion Disk (Tilted Relativistic Swirling Plasma) */}
      <mesh
        ref={diskRef}
        geometry={diskGeo}
        rotation={[-0.38, 0, 0.05]}
        renderOrder={12}
      >
        <meshBasicMaterial
          map={tex}
          transparent
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          opacity={0.92}
        />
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
      const angle = i / 128 * Math.PI * 2;
      return new THREE.Vector3(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);
    });
    return new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(points),
      new THREE.LineBasicMaterial({ color: "#8ca8bf", transparent: true, opacity: 0.2 }),
    );
  }, [radius]);
  useEffect(() => { line.material.opacity = active ? 0.52 : 0.2; }, [line, active]);
  useEffect(() => () => { line.geometry.dispose(); line.material.dispose(); }, [line]);
  return <primitive object={line} />;
}

function CometOrbitPath() {
  const points = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    const a = 22;
    const b = 8.5;
    for (let i = 0; i <= 128; i++) {
      const ang = (i / 128) * Math.PI * 2;
      pts.push(
        new THREE.Vector3(
          Math.cos(ang) * a,
          Math.sin(ang * 1.5) * 3.2,
          Math.sin(ang) * b,
        ),
      );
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
  const { camera } = useThree();
  const target = useRef(new THREE.Vector3());
  const desired = useRef(new THREE.Vector3(0, 18, 52));
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
  const worldPosition = useRef(new THREE.Vector3());
  const direction = useRef(new THREE.Vector3());
  const origin = useRef(new THREE.Vector3());

  useFrame((_, d) => {
    const k = 1 - Math.exp(-2.0 * d);
    const obj = focusId ? registry.get(focusId) : null;
    if (obj) {
      const wp = obj.getWorldPosition(worldPosition.current);
      target.current.lerp(wp, k);
      const body = focusId ? BY_ID[focusId] : undefined;
      const size = body?.size ?? 1;

      // Adjust camera distance nicely for deep sky objects vs planets
      let dist = closeUp ? Math.max(1.6, size * 3.2) : Math.max(4.5, size * 8.5 + 3);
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

      desired.current
        .copy(wp)
        .add(dir.multiplyScalar(dist))
        ;
      desired.current.y += size * 0.35;
    } else {
      target.current.lerp(origin.current, k);
      const dir = direction.current.copy(camera.position).setY(0);
      if (dir.lengthSq() < 0.001) dir.set(0, 0, 1);
      desired.current.copy(dir.normalize().multiplyScalar(58));
      desired.current.y = 28;
    }
    camera.position.lerp(desired.current, k * 0.92);
    if (controls.current) {
      controls.current.target.copy(target.current);
      controls.current.update();
    }
  });

  return (
    <OrbitControls
      ref={controls}
      enablePan={false}
      enableDamping
      dampingFactor={0.08}
      minDistance={1.2}
      maxDistance={320}
      zoomSpeed={0.65}
      rotateSpeed={0.55}
    />
  );
}

/* --------------------------- main scene ---------------------------- */

export function UniverseScene({
  focusId,
  selectedId,
  closeUp,
  onSelect,
}: {
  focusId: string | null;
  selectedId: string | null;
  closeUp: boolean;
  onSelect: (id: string | null) => void;
}) {
  const [hovered, setHovered] = useState<string | null>(null);
  const registry = useRef<Registry>(new Map());
  const [tier, setTier] = useState(() => perfTier());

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
      dpr={tier > 0.6 ? 1.5 : 1}
      gl={{ antialias: tier > 0.6, powerPreference: "high-performance" }}
      onPointerMissed={() => handleSelect(null)}
    >
      <color attach="background" args={["#05060d"]} />
      <fog attach="fog" args={["#05060d", 180, 850]} />
      <PerformanceMonitor flipflops={1} onDecline={() => setTier((current) => Math.min(current, 0.5))} onFallback={() => setTier((current) => Math.min(current, 0.5))} />
      <Environment resolution={64} frames={1}>
        <Lightformer intensity={0.35} position={[0, 15, -30]} scale={[40, 40, 1]} />
      </Environment>
      <ambientLight intensity={0.4} />
      <hemisphereLight intensity={0.14} color="#6f8fd0" groundColor="#08080f" />

      {/* Starfields & Cosmic Backdrops */}
      <Starfield tier={tier} />
      <BackgroundNebula position={[-90, 30, -140]} color="rgba(140,90,220,0.55)" scale={190} />
      <BackgroundNebula position={[120, -40, -180]} color="rgba(60,120,220,0.45)" scale={220} />
      <BackgroundNebula position={[40, 60, -220]} color="rgba(220,110,160,0.35)" scale={160} />

      {/* Shooting stars */}
      <ShootingStars onCatch={collectStardust} />

      {/* Constellations Layer */}
      {showConstellations && <ConstellationsMesh />}

      {/* The Sun */}
      <Sun registry={registry.current} onSelect={handleSelect} onHover={setHovered} />

      {/* Asteroid Belt */}
      <AsteroidBelt speed={speed} paused={isPaused} tier={tier} />

      {/* Solar System Bodies */}
      {solarPlanets.map((p) => (
        <group key={p.id}>
          {showOrbits && <OrbitPath radius={p.orbitRadius ?? 0} active={selectedId === p.id} />}
          <Body
            body={p}
            registry={registry.current}
            hovered={hovered}
            selected={selectedId}
            paused={isPaused || (closeUp && focusId === p.id)}
            speed={speed}
            tier={tier}
            onSelect={handleSelect}
            onHover={setHovered}
          />
        </group>
      ))}

      {/* Comet Halley */}
      {halley && (
        <group>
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
        <SagittariusA
          body={BY_ID["black-hole"]}
          registry={registry.current}
          hovered={hovered}
          selected={selectedId}
          onSelect={handleSelect}
          onHover={setHovered}
        />
      )}

      {/* Deep Space Stars & Remnants */}
      {["betelgeuse", "sirius", "pulsar"].map((id) => {
        const b = BY_ID[id];
        if (!b) return null;
        return (
          <DeepStarObject
            key={id}
            body={b}
            registry={registry.current}
            hovered={hovered}
            selected={selectedId}
            onSelect={handleSelect}
            onHover={setHovered}
          />
        );
      })}

      {/* Deep Space Nebulae & Galaxies */}
      {["orion-nebula", "crab-nebula", "andromeda"].map((id) => {
        const b = BY_ID[id];
        if (!b) return null;
        return (
          <DeepNebulaObject
            key={id}
            body={b}
            registry={registry.current}
            hovered={hovered}
            selected={selectedId}
            onSelect={handleSelect}
            onHover={setHovered}
          />
        );
      })}

      <CameraRig registry={registry.current} focusId={focusId} closeUp={closeUp} />
    </Canvas>
  );
}
