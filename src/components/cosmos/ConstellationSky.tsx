import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { CONSTELLATIONS } from "@/data/celestial";
import { glowTexture } from "@/lib/textures";

/** A celestial-sphere overlay: camera travel never stretches its star patterns. */
export function ConstellationSky({ enabled }: { enabled: boolean }) {
  const group = useRef<THREE.Group>(null);
  const opacity = useRef(enabled ? 1 : 0);
  const constellations = useMemo(
    () =>
      CONSTELLATIONS.map((constellation) => {
        const stars = constellation.stars.map((position) =>
          new THREE.Vector3(...position).normalize().multiplyScalar(420),
        );
        const segments = constellation.connections.flatMap(([a, b]) => [stars[a]!, stars[b]!]);
        const lines = new THREE.LineSegments(
          new THREE.BufferGeometry().setFromPoints(segments),
          new THREE.LineBasicMaterial({
            color: "#9aaebe",
            transparent: true,
            opacity: 0.13,
            depthWrite: false,
            fog: false,
          }),
        );
        const points = new THREE.Points(
          new THREE.BufferGeometry().setFromPoints(stars),
          new THREE.PointsMaterial({
            color: "#e1e8ef",
            size: 2.5,
            sizeAttenuation: false,
            transparent: true,
            opacity: 0.8,
            map: glowTexture("#ffffff", "rgba(210,225,245,0.3)"),
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            fog: false,
          }),
        );
        const canvas = document.createElement("canvas");
        canvas.width = 512;
        canvas.height = 80;
        const context = canvas.getContext("2d")!;
        context.font = "400 30px sans-serif";
        context.textAlign = "center";
        context.fillStyle = "#a8b5c5";
        context.fillText(constellation.name, 256, 48);
        const texture = new THREE.CanvasTexture(canvas);
        texture.colorSpace = THREE.SRGBColorSpace;
        const label = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: texture,
            transparent: true,
            opacity: 0.45,
            depthWrite: false,
            fog: false,
          }),
        );
        const center = stars
          .reduce((sum, star) => sum.add(star), new THREE.Vector3())
          .divideScalar(stars.length);
        label.position.copy(center).normalize().multiplyScalar(425);
        label.position.y -= 10;
        label.scale.set(42, 6.5, 1);
        return { id: constellation.id, lines, points, label, texture };
      }),
    [],
  );

  useFrame(({ camera }, delta) => {
    if (group.current) group.current.position.copy(camera.position);
    opacity.current = THREE.MathUtils.damp(
      opacity.current,
      enabled ? 1 : 0,
      5,
      Math.min(delta, 0.1),
    );
    for (const item of constellations) {
      item.lines.material.opacity = opacity.current * 0.13;
      item.points.material.opacity = opacity.current * 0.8;
      item.label.material.opacity = opacity.current * 0.45;
    }
    if (group.current) group.current.visible = opacity.current > 0.005;
  });
  useEffect(
    () => () => {
      for (const item of constellations) {
        item.lines.geometry.dispose();
        item.lines.material.dispose();
        item.points.geometry.dispose();
        item.points.material.dispose();
        item.label.material.dispose();
        item.texture.dispose();
      }
    },
    [constellations],
  );

  return (
    <group ref={group}>
      {constellations.map((item) => (
        <group key={item.id}>
          <primitive object={item.lines} />
          <primitive object={item.points} />
          <primitive object={item.label} />
        </group>
      ))}
    </group>
  );
}
