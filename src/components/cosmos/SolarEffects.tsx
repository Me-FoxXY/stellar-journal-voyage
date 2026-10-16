import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { ringTexture } from "@/lib/textures";

/** A view-dependent atmospheric rim; one lightweight pass, no expensive post-processing. */
export function Atmosphere({
  size,
  color,
  segments = 48,
  strength = 0.65,
}: {
  size: number;
  color: string;
  segments?: number;
  strength?: number;
}) {
  const uniforms = useMemo(
    () => ({
      tint: { value: new THREE.Color(color) },
      sunset: { value: new THREE.Color("#ffaa44") },
      strength: { value: strength },
    }),
    [color, strength],
  );

  return (
    <mesh scale={1.055}>
      <sphereGeometry args={[size, segments, Math.round(segments * 0.66)]} />
      <shaderMaterial
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        vertexShader={`
          varying vec3 vNormal;
          varying vec3 vView;
          varying vec3 vWorldPos;
          void main() {
            vec4 worldP = modelMatrix * vec4(position, 1.0);
            vWorldPos = worldP.xyz;
            vec4 p = modelViewMatrix * vec4(position, 1.0);
            vNormal = normalize(mat3(modelMatrix) * normal);
            vView = normalize(cameraPosition - worldP.xyz);
            gl_Position = projectionMatrix * p;
          }
        `}
        fragmentShader={`
          uniform vec3 tint;
          uniform vec3 sunset;
          uniform float strength;
          varying vec3 vNormal;
          varying vec3 vView;
          varying vec3 vWorldPos;
          void main() {
            vec3 n = normalize(vNormal);
            vec3 v = normalize(vView);
            float rim = pow(1.0 - max(dot(n, v), 0.0), 3.8);
            
            // Light from the central Sun at (0, 0, 0)
            vec3 sunDir = normalize(-vWorldPos);
            float sunFacing = dot(n, sunDir);
            
            // Warm sunset rim when viewing grazing angle to the sunlit terminator
            vec3 col = mix(sunset, tint, clamp(sunFacing * 1.5 + 0.3, 0.0, 1.0));
            float intensity = rim * strength * (0.12 + 0.8 * smoothstep(-0.25, 0.6, sunFacing));
            
            gl_FragColor = vec4(col, intensity);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }
        `}
      />
    </mesh>
  );
}

/** RingGeometry's default XY UVs do not represent radial ring bands; remapped radially with analytical planet shadow. */
export function PlanetRings({
  size,
  color,
  segments,
}: {
  size: number;
  color: string;
  segments: number;
}) {
  const meshRef = useRef<THREE.Mesh>(null);
  const worldPosition = useMemo(() => new THREE.Vector3(), []);
  const inverse = useMemo(() => new THREE.Matrix4(), []);
  const inner = size * 1.35;
  const outer = size * 2.45;

  const geometry = useMemo(() => {
    const geo = new THREE.RingGeometry(inner, outer, segments, 1);
    const position = geo.getAttribute("position");
    const uv = geo.getAttribute("uv");
    for (let i = 0; i < position.count; i++) {
      const radius = Math.hypot(position.getX(i), position.getY(i));
      uv.setXY(i, (radius - inner) / (outer - inner), 0.5);
    }
    return geo;
  }, [inner, outer, segments]);

  const uniforms = useMemo(() => {
    const tex = ringTexture(color);
    return {
      ringMap: { value: tex },
      ringColor: { value: new THREE.Color(color) },
      planetRadius: { value: size * 1.02 },
      sunWorldDir: { value: new THREE.Vector3(1, 0, 0) },
    };
  }, [color, size]);

  useFrame(() => {
    if (meshRef.current) {
      // Vector from Sun (origin) to the planet in ring local space
      const worldPos = worldPosition;
      meshRef.current.getWorldPosition(worldPos);
      if (worldPos.lengthSq() > 0.01) {
        // World Sun direction towards planet
        const sunDirWorld = worldPos.normalize();
        // Convert sun direction into ring local orientation
        const invMatrix = inverse.copy(meshRef.current.matrixWorld).invert();
        const localSunDir = sunDirWorld.transformDirection(invMatrix).normalize();
        uniforms.sunWorldDir.value.copy(localSunDir);
      }
    }
  });

  return (
    <mesh ref={meshRef} geometry={geometry} rotation={[-Math.PI / 2 + 0.47, 0, 0]}>
      <shaderMaterial
        uniforms={uniforms}
        transparent
        side={THREE.DoubleSide}
        depthWrite={false}
        vertexShader={`
          varying vec2 vUv;
          varying vec3 vLocalPos;
          void main() {
            vUv = uv;
            vLocalPos = position;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `}
        fragmentShader={`
          uniform sampler2D ringMap;
          uniform vec3 ringColor;
          uniform float planetRadius;
          uniform vec3 sunWorldDir;
          varying vec2 vUv;
          varying vec3 vLocalPos;

          void main() {
            vec4 texColor = texture2D(ringMap, vUv);
            if (texColor.a < 0.03) discard;

            // Analytical cylinder shadow cast by the planet onto the ring plane
            // Light comes from -sunWorldDir towards the planet
            // Ring points behind planet along sunWorldDir are shaded
            float proj = dot(vLocalPos, sunWorldDir);
            float distToAxis = length(vLocalPos - sunWorldDir * proj);
            
            // If behind the planet and within planet radius
            float inShadow = (proj > 0.0 && distToAxis < planetRadius) ? 1.0 : 0.0;
            // Soft shadow penumbra edge
            float shadowFactor = 1.0;
            if (proj > 0.0) {
              shadowFactor = smoothstep(planetRadius * 0.95, planetRadius * 1.08, distToAxis);
              shadowFactor = mix(0.12, 1.0, shadowFactor); // ambient light in shadow
            }

            float lit = 0.65 + 0.35 * abs(sunWorldDir.z);
            vec3 finalRgb = texColor.rgb * shadowFactor * lit * 1.3;
            gl_FragColor = vec4(finalRgb, texColor.a * 0.92);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }
        `}
      />
    </mesh>
  );
}

/** A separate night-side layer keeps city lights out of the illuminated hemisphere. */
export function NightLights({
  size,
  texture,
  segments,
}: {
  size: number;
  texture: THREE.Texture;
  segments: number;
}) {
  const uniforms = useMemo(() => ({ nightMap: { value: texture } }), [texture]);
  return (
    <mesh scale={1.002} raycast={() => null}>
      <sphereGeometry args={[size, segments, Math.round(segments * 0.67)]} />
      <shaderMaterial
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        vertexShader={`varying vec2 vUv; varying vec3 vNormal; varying vec3 vWorld; void main(){vUv=uv; vec4 world=modelMatrix*vec4(position,1.0); vWorld=world.xyz; vNormal=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*world;}`}
        fragmentShader={`uniform sampler2D nightMap; varying vec2 vUv; varying vec3 vNormal; varying vec3 vWorld; void main(){ float darkness=1.0-smoothstep(-0.3,0.12,dot(normalize(vNormal),normalize(-vWorld))); vec3 lights=texture2D(nightMap,vUv).rgb; float bright=max(max(lights.r,lights.g),lights.b); gl_FragColor=vec4(lights*1.5,darkness*smoothstep(0.08,0.4,bright));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`}
      />
    </mesh>
  );
}

export function SolarSurface() {
  const uniforms = useMemo(() => ({ time: { value: 0 } }), []);
  useFrame((_, delta) => {
    uniforms.time.value += Math.min(delta, 0.05) * 0.15;
  });
  return (
    <shaderMaterial
      uniforms={uniforms}
      toneMapped={false}
      vertexShader={`varying vec3 vPos; varying vec3 vNormal; varying vec3 vView; void main(){vPos=position; vec4 p=modelViewMatrix*vec4(position,1.0); vNormal=normalize(normalMatrix*normal); vView=normalize(-p.xyz); gl_Position=projectionMatrix*p;}`}
      fragmentShader={`uniform float time; varying vec3 vPos; varying vec3 vNormal; varying vec3 vView;
      float granules(vec3 p){return sin(p.x*13.0+sin(p.z*9.0+time))*sin(p.y*15.0+sin(p.x*7.0-time))*sin(p.z*12.0+sin(p.y*8.0));}
      void main(){float grain=granules(vPos+time*0.2)*0.5+0.5; float fine=granules(vPos*3.2-time*0.1)*0.5+0.5; float facing=pow(max(dot(normalize(vNormal),normalize(vView)),0.0),0.4); vec3 surface=mix(vec3(1.0,0.24,0.025),vec3(1.0,0.83,0.35),grain*0.45+fine*0.2+0.25); gl_FragColor=vec4(surface*(0.7+facing*0.55),1.0);
      #include <colorspace_fragment>
      }`}
    />
  );
}

/** Erupting magnetic flux prominence loops along the Sun's limb */
export function SolarProminences({ size }: { size: number }) {
  const groupRef = useRef<THREE.Group>(null);
  const loopCount = 4;

  const curves = useMemo(() => {
    const list = [];
    for (let i = 0; i < loopCount; i++) {
      const angle = (i / loopCount) * Math.PI * 2 + 0.4;
      const r = size * 0.98;
      const h = size * 1.35;
      const p0 = new THREE.Vector3(Math.cos(angle - 0.2) * r, Math.sin(angle - 0.2) * r, 0);
      const p1 = new THREE.Vector3(
        Math.cos(angle) * h,
        Math.sin(angle) * h,
        (Math.random() - 0.5) * size * 0.3,
      );
      const p2 = new THREE.Vector3(Math.cos(angle + 0.2) * r, Math.sin(angle + 0.2) * r, 0);
      const curve = new THREE.QuadraticBezierCurve3(p0, p1, p2);
      list.push(new THREE.TubeGeometry(curve, 24, size * 0.035, 8, false));
    }
    return list;
  }, [size]);

  useFrame((_, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.z += delta * 0.08;
    }
  });

  return (
    <group ref={groupRef}>
      {curves.map((geo, idx) => (
        <mesh key={idx} geometry={geo}>
          <meshBasicMaterial
            color="#ff7711"
            transparent
            opacity={0.65}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      ))}
    </group>
  );
}

/** Relativistic Doppler beaming shader for Sagittarius A* accretion disk */
export function AccretionDiskShaderMaterial({ texture }: { texture: THREE.Texture }) {
  const uniforms = useMemo(
    () => ({
      diskTex: { value: texture },
      time: { value: 0 },
    }),
    [texture],
  );

  return (
    <shaderMaterial
      uniforms={uniforms}
      transparent
      depthWrite={false}
      blending={THREE.AdditiveBlending}
      side={THREE.DoubleSide}
      vertexShader={`
        varying vec2 vUv;
        varying vec3 vViewPos;
        varying vec3 vLocalPos;
        void main() {
          vUv = uv;
          vLocalPos = position;
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vViewPos = mvPos.xyz;
          gl_Position = projectionMatrix * mvPos;
        }
      `}
      fragmentShader={`
        uniform sampler2D diskTex;
        uniform float time;
        varying vec2 vUv;
        varying vec3 vViewPos;
        varying vec3 vLocalPos;

        void main() {
          vec4 diskSample = texture2D(diskTex, vUv);
          if (diskSample.a < 0.01) discard;

          // Relativistic Doppler Beaming approximation:
          // Rotation is counter-clockwise around local Y.
          // The side rotating towards the observer's camera view vector is boosted.
          // Local orbital tangent vector at (x, 0, z): (-z, 0, x) normalized.
          vec3 tangent = normalize(vec3(-vLocalPos.z, 0.0, vLocalPos.x));
          vec3 viewDir = normalize(vViewPos);
          
          // Project view vector into tangent orientation
          float doppler = clamp(-tangent.x * 0.65 + 0.5, 0.35, 1.65);
          
          // Boosted side is hotter/whiter, receding side is red-shifted and dimmer
          vec3 col = diskSample.rgb * doppler;
          if (doppler > 1.0) {
            col = mix(col, vec3(1.0, 0.95, 0.85), (doppler - 1.0) * 0.4);
          } else {
            col = mix(col, vec3(diskSample.r * 0.9, diskSample.g * 0.4, diskSample.b * 0.2), (1.0 - doppler) * 0.5);
          }

          gl_FragColor = vec4(col, diskSample.a * (0.6 + 0.4 * doppler));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `}
    />
  );
}
