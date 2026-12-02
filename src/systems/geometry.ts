/** Smallest signed difference between two angles, in (-PI, PI]. */
export function angleDiff(a: number, b: number) {
  const d = (((a - b) % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2) - Math.PI;
  return d === -Math.PI ? Math.PI : d;
}

/**
 * True if a circle (ex, ey, er) touches the sector centred on (px, py), pointing at `angle`,
 * `arcRad` wide and `radius` long. The circle's own radius widens the angle slightly near the edges.
 */
export function inSector(px: number, py: number, angle: number, arcRad: number, radius: number, ex: number, ey: number, er: number) {
  const dx = ex - px;
  const dy = ey - py;
  const d = Math.hypot(dx, dy);
  if (d > radius + er) return false;
  if (d <= er) return true; // overlapping the player: always caught
  const slack = Math.asin(Math.min(1, er / d));
  return Math.abs(angleDiff(Math.atan2(dy, dx), angle)) <= arcRad / 2 + slack;
}
