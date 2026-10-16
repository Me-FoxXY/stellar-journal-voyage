import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

/** Screen-readable ribbons and an illuminated wake, with no wide-line or bloom pass. */
export function OrbitalTrack({
  radius,
  color,
  active,
  phase,
  moon = false,
}: {
  radius: number;
  color: string;
  active: boolean;
  phase: RefObject<THREE.Group | null>;
  moon?: boolean;
}) {
  const material = useRef<THREE.ShaderMaterial>(null);
  const geometry = useMemo(() => {
    const segments = moon ? 96 : 256;
    const width = moon ? 0.02 : active ? 0.12 : 0.075;
    const ring = new THREE.RingGeometry(radius - width, radius + width, segments);
    const positions = ring.getAttribute("position");
    const uv = ring.getAttribute("uv");
    for (let index = 0; index < positions.count; index++) {
      const x = positions.getX(index);
      const y = positions.getY(index);
      const angle = Math.atan2(y, x);
      uv.setXY(
        index,
        (angle + Math.PI) / (Math.PI * 2),
        (Math.hypot(x, y) - radius + width) / (2 * width),
      );
    }
    return ring;
  }, [radius, active, moon]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const uniforms = useMemo(
    () => ({
      tint: { value: new THREE.Color(color) },
      phase: { value: 0 },
      emphasis: { value: active ? 1 : moon ? 0.12 : 0.24 },
    }),
    [color, active, moon],
  );
  useFrame(() => {
    if (material.current)
      material.current.uniforms["phase"]!.value = phase.current?.rotation.y ?? 0;
  });
  return (
    <mesh geometry={geometry} rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
      <shaderMaterial
        ref={material}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        side={THREE.DoubleSide}
        blending={THREE.AdditiveBlending}
        vertexShader={`varying vec2 vUv; varying vec2 vPlane; void main(){ vUv = uv; vPlane = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`}
        fragmentShader={`
        uniform vec3 tint; uniform float phase; uniform float emphasis; varying vec2 vUv; varying vec2 vPlane;
        void main() {
          float angle = atan(vPlane.y, vPlane.x);
          float behind = mod(phase - angle + 6.2831853, 6.2831853);
          float wake = exp(-behind * 2.2);
          float ticks = pow(max(0.0, cos(angle * 72.0)), 28.0);
          float edge = 1.0 - smoothstep(0.15, 0.5, abs(vUv.y - 0.5));
          float alpha = edge * (0.42 + ticks * 0.22 + wake * emphasis * 0.65);
          vec3 rgb = mix(vec3(0.20, 0.31, 0.43), tint, 0.3 + wake * 0.7);
          gl_FragColor = vec4(rgb * (1.0 + wake * emphasis), alpha);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `}
      />
    </mesh>
  );
}
