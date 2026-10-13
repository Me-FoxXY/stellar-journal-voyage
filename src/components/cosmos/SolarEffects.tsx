import { useMemo } from "react";
import * as THREE from "three";
import { ringTexture } from "@/lib/textures";

/** A view-dependent atmospheric rim; one lightweight pass, no post-processing. */
export function Atmosphere({ size, color }: { size: number; color: string }) {
  const uniforms = useMemo(() => ({ tint: { value: new THREE.Color(color) } }), [color]);
  return (
    <mesh scale={1.055}>
      <sphereGeometry args={[size, 48, 32]} />
      <shaderMaterial
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        vertexShader={`
          varying vec3 vNormal;
          varying vec3 vView;
          void main() {
            vec4 p = modelViewMatrix * vec4(position, 1.0);
            vNormal = normalize(normalMatrix * normal);
            vView = normalize(-p.xyz);
            gl_Position = projectionMatrix * p;
          }
        `}
        fragmentShader={`
          uniform vec3 tint;
          varying vec3 vNormal;
          varying vec3 vView;
          void main() {
            float rim = pow(1.0 - max(dot(normalize(vNormal), normalize(vView)), 0.0), 3.5);
            gl_FragColor = vec4(tint, rim * 0.48);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }
        `}
      />
    </mesh>
  );
}

/** RingGeometry's default XY UVs do not represent radial ring bands. */
export function PlanetRings({ size, color, segments }: { size: number; color: string; segments: number }) {
  const geometry = useMemo(() => {
    const inner = size * 1.35;
    const outer = size * 2.45;
    const geo = new THREE.RingGeometry(inner, outer, segments, 1);
    const position = geo.getAttribute("position");
    const uv = geo.getAttribute("uv");
    for (let i = 0; i < position.count; i++) {
      const radius = Math.hypot(position.getX(i), position.getY(i));
      uv.setXY(i, (radius - inner) / (outer - inner), 0.5);
    }
    return geo;
  }, [size, segments]);
  return (
    <mesh geometry={geometry} rotation={[-Math.PI / 2.2, 0, 0]}>
      <meshStandardMaterial map={ringTexture(color)} emissive={color} emissiveMap={ringTexture(color)} emissiveIntensity={0.15} roughness={0.95} transparent side={THREE.DoubleSide} depthWrite={false} opacity={0.9} />
    </mesh>
  );
}