type Target = { x: number; y: number; active: boolean };

/** The closest active item within maxDist of (px, py), or null. */
export function nearest<T extends Target>(px: number, py: number, items: readonly T[], maxDist: number): T | null {
  let best: T | null = null;
  let bestD2 = maxDist * maxDist;
  for (const it of items) {
    if (!it.active) continue;
    const d2 = (it.x - px) ** 2 + (it.y - py) ** 2;
    if (d2 <= bestD2) {
      best = it;
      bestD2 = d2;
    }
  }
  return best;
}
