/**
 * A spawn point on a ring centred on the camera, just past the view's corners,
 * so enemies always appear off-screen in any direction.
 */
export function spawnPoint(centerX: number, centerY: number, viewW: number, viewH: number, angle: number, margin = 40) {
  const r = Math.hypot(viewW, viewH) / 2 + margin;
  return { x: centerX + Math.cos(angle) * r, y: centerY + Math.sin(angle) * r };
}
