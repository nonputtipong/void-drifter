/** Turns held direction keys into a unit-length 8-way vector (diagonals aren't faster). */
export function moveVector(left: boolean, right: boolean, up: boolean, down: boolean) {
  const x = Number(right) - Number(left);
  const y = Number(down) - Number(up);
  if (x !== 0 && y !== 0) return { x: x * Math.SQRT1_2, y: y * Math.SQRT1_2 };
  return { x, y };
}

/**
 * Unit vector from (fromX, fromY) towards a click target. Reports `arrived` once the target
 * is within `stepPx` (one frame's travel), so the caller snaps onto it instead of overshooting.
 */
export function seekVector(fromX: number, fromY: number, toX: number, toY: number, stepPx: number) {
  const dx = toX - fromX;
  const dy = toY - fromY;
  const d = Math.hypot(dx, dy);
  if (d <= stepPx) return { x: 0, y: 0, arrived: true };
  return { x: dx / d, y: dy / d, arrived: false };
}
