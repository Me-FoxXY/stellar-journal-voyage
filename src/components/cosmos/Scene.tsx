import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { Html, OrbitControls } from "@react-three/drei";
import { useEffect, useMemo, useRef, useState, type ComponentRef } from "react";
import * as THREE from "three";
import { BODIES, BY_ID, MOONS_OF, SYSTEM_IDS, type CelestialBody } from "@/data/celestial";
import { glowTexture, ringTexture, surfaceTexture } from "@/lib/textures";

/* ------------------------------------------------------------------ */

export function perfTier() {
  if (typeof window === "undefined") return 1;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const small = window.innerWidth < 820;
  if (reduced) return 0.35;
  return small ? 0.5 : 1;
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
      <StarLayer count={Math.round(2600 * tier)} radius={220} size={1.1} speed={0.004} />
      <StarLayer count={Math.round(1400 * tier)} radius={130} size={0.7} speed={0.008} />
      <StarLayer count={Math.round(700 * tier)} radius={70} size={0.45} speed={0.014} />
    </group>
  );
}

/* ----------------------------- nebulae ----------------------------- */

function Nebula({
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

/* ----------------------------- bodies ------------------------------ */

type Registry = Map<string, THREE.Object3D>;

function bodyTexture(b: CelestialBody) {
  if (b.id === "earth")
    return surfaceTexture({ style: "terran", base: b.color, accent: b.accent, seed: 3 });
  if (b.bands)
    return surfaceTexture({ style: "gas", base: b.color, accent: b.accent, seed: b.id.length });
  if (b.id === "europa" || b.id === "uranus" || b.id === "neptune")
    return surfaceTexture({ style: "ice", base: b.color, accent: b.accent, seed: b.id.length + 2 });
  if (b.id === "io")
    return surfaceTexture({ style: "lava", base: b.color, accent: b.accent, seed: 9 });
  return surfaceTexture({ style: "rocky", base: b.color, accent: b.accent, seed: b.id.length + 5 });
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

type BodyHandlers = {
  onSelect: (id: string) => void;
  onHover: (id: string | null) => void;
};

function Body({
  body,
  registry,
  hovered,
  selected,
  paused,
  ...handlers
}: BodyHandlers & {
  body: CelestialBody;
  registry: Registry;
  hovered: string | null;
  selected: string | null;
  paused: boolean;
}) {
  const orbit = useRef<THREE.Group>(null);
  const spin = useRef<THREE.Mesh>(null);
  const tex = useMemo(() => bodyTexture(body), [body]);
  const clouds = useMemo(
    () =>
      body.cloudy
        ? surfaceTexture({ style: "cloud", base: "#fff", accent: "#fff", seed: 17 })
        : null,
    [body.cloudy],
  );
  const size = body.size ?? 0.4;
  const isActive = hovered === body.id || selected === body.id;

  useFrame((s, d) => {
    if (orbit.current && !paused) orbit.current.rotation.y += d * (body.orbitSpeed ?? 0.1) * 0.35;
    if (spin.current) spin.current.rotation.y += d * (body.spinSpeed ?? 0.2);
    if (orbit.current && paused) orbit.current.rotation.y += d * 0.002;
    void s;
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
          <sphereGeometry args={[size, 42, 42]} />
          <meshStandardMaterial map={tex} roughness={0.85} metalness={0.02} />
          {clouds && (
            <mesh scale={1.02}>
              <sphereGeometry args={[size, 32, 32]} />
              <meshStandardMaterial map={clouds} transparent opacity={0.55} depthWrite={false} />
            </mesh>
          )}
        </mesh>

        {/* atmosphere */}
        {(body.cloudy || body.bands) && (
          <mesh scale={1.14}>
            <sphereGeometry args={[size, 24, 24]} />
            <meshBasicMaterial
              color={body.id === "earth" ? "#6ba8ff" : body.color}
              transparent
              opacity={0.09}
              side={THREE.BackSide}
            />
          </mesh>
        )}

        {/* rings */}
        {body.rings && (
          <mesh rotation={[-Math.PI / 2.2, 0, 0]}>
            <ringGeometry args={[size * 1.4, size * 2.5, 96]} />
            <meshBasicMaterial
              map={ringTexture(body.accent)}
              transparent
              side={THREE.DoubleSide}
              opacity={0.9}
            />
          </mesh>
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
            distanceFactor={18}
            position={[0, size * 2.6, 0]}
            style={{ pointerEvents: "none" }}
          >
            <div className="whitespace-nowrap text-center">
              <div className="text-[13px] tracking-[0.3em] text-foreground">
                {body.name.toUpperCase()}
              </div>
              <div className="text-[9px] tracking-[0.2em] text-muted-foreground">{body.type}</div>
            </div>
          </Html>
        )}

        {/* moons */}
        {(MOONS_OF[body.id] ?? []).map((mid) => {
          const m = BY_ID[mid]!;
          return (
            <Body
              key={mid}
              body={m}
              registry={registry}
              hovered={hovered}
              selected={selected}
              paused={paused}
              {...handlers}
            />
          );
        })}
      </group>
    </group>
  );
}

function OrbitPath({ radius }: { radius: number }) {
  const points = useMemo(() => {
    const p: THREE.Vector3[] = [];
    for (let i = 0; i <= 128; i++) {
      const a = (i / 128) * Math.PI * 2;
      p.push(new THREE.Vector3(Math.cos(a) * radius, 0, Math.sin(a) * radius));
    }
    return new THREE.BufferGeometry().setFromPoints(p);
  }, [radius]);
  return (
    <primitive
      object={
        new THREE.Line(
          points,
          new THREE.LineBasicMaterial({ color: "#5d79c9", transparent: true, opacity: 0.16 }),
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

  useFrame((_, d) => {
    const k = 1 - Math.exp(-1.6 * d);
    const obj = focusId ? registry.get(focusId) : null;
    if (obj) {
      const wp = obj.getWorldPosition(new THREE.Vector3());
      target.current.lerp(wp, k);
      const body = BY_ID[focusId!];
      const size = body?.size ?? 1;
      const dist = closeUp ? Math.max(1.6, size * 3.4) : Math.max(4, size * 9 + 3);
      const dir = camera.position.clone().sub(target.current);
      if (dir.lengthSq() < 0.0001) dir.set(0, 0.4, 1);
      dir.normalize();
      desired.current
        .copy(wp)
        .add(dir.multiplyScalar(dist))
        .add(new THREE.Vector3(0, size * 0.6, 0));
    } else {
      target.current.lerp(new THREE.Vector3(0, 0, 0), k);
      const dir = camera.position.clone().setY(0);
      if (dir.lengthSq() < 0.001) dir.set(0, 0, 1);
      desired.current.copy(dir.normalize().multiplyScalar(58)).add(new THREE.Vector3(0, 20, 0));
    }
    camera.position.lerp(desired.current, k * 0.9);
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
      maxDistance={160}
      zoomSpeed={0.6}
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
  const tier = useMemo(() => perfTier(), []);

  useEffect(() => {
    document.body.style.cursor = hovered ? "pointer" : "default";
    return () => {
      document.body.style.cursor = "default";
    };
  }, [hovered]);

  const planets = BODIES.filter((b) => SYSTEM_IDS.includes(b.id) && b.id !== "sun");

  return (
    <Canvas
      camera={{ position: [0, 18, 52], fov: 55, near: 0.05, far: 800 }}
      dpr={[1, tier > 0.6 ? 2 : 1.3]}
      gl={{ antialias: tier > 0.6, powerPreference: "high-performance" }}
      onPointerMissed={() => onSelect(null)}
    >
      <color attach="background" args={["#05060d"]} />
      <fog attach="fog" args={["#05060d", 180, 620]} />
      <ambientLight intensity={0.18} />
      <hemisphereLight intensity={0.12} color="#6f8fd0" groundColor="#08080f" />

      <Starfield tier={tier} />
      <Nebula position={[-90, 30, -140]} color="rgba(140,90,220,0.55)" scale={190} />
      <Nebula position={[120, -40, -180]} color="rgba(60,120,220,0.45)" scale={220} />
      <Nebula position={[40, 60, -220]} color="rgba(220,110,160,0.35)" scale={160} />

      <Sun registry={registry.current} onSelect={onSelect} onHover={setHovered} />
      {planets.map((p) => (
        <group key={p.id}>
          <OrbitPath radius={p.orbitRadius ?? 0} />
          <Body
            body={p}
            registry={registry.current}
            hovered={hovered}
            selected={selectedId}
            paused={closeUp && focusId === p.id}
            onSelect={onSelect}
            onHover={setHovered}
          />
        </group>
      ))}

      <CameraRig registry={registry.current} focusId={focusId} closeUp={closeUp} />
    </Canvas>
  );
}
