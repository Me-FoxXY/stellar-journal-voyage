import { Color } from "three";

/** Lower tiers use a prefix of the same sky rather than reshuffling every star. */
export function buildStarField(count: number, radius: number) {
  let seed = Math.round(radius * 12345) >>> 0;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const color = new Color();
  for (let index = 0; index < count; index++) {
    const angle = random() * Math.PI * 2;
    const z = random() * 2 - 1;
    const planar = Math.sqrt(1 - z * z);
    const distance = radius * (0.6 + random() * 0.4);
    positions.set(
      [Math.cos(angle) * planar * distance, Math.sin(angle) * planar * distance, z * distance],
      index * 3,
    );
    const tint = random();
    color.setHSL(tint < 0.7 ? 0.6 : tint < 0.9 ? 0.09 : 0.75, 0.45, 0.6 + random() * 0.4);
    colors.set([color.r, color.g, color.b], index * 3);
  }
  return { positions, colors };
}
