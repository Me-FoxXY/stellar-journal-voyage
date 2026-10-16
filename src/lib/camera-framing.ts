/** Keep an inspected body within the part of the viewport not occupied by field notes. */
export function inspectionFraming(
  width: number,
  height: number,
  radius: number,
  rings: boolean,
  fov: number,
) {
  const desktop = width >= 640;
  const availableWidth = desktop ? Math.max(160, width - 450) : width - 48;
  const diameter = desktop
    ? Math.min(availableWidth * 0.86, height * 0.6)
    : Math.min(width * 0.55, height * 0.21);
  return {
    offsetX: desktop ? 195 : 0,
    offsetY: desktop ? 0 : Math.min(180, 100 + height * 0.105),
    distance:
      (radius * (rings ? 2.55 : 1.08) * height) / (diameter * Math.tan((fov * Math.PI) / 360)),
  };
}
