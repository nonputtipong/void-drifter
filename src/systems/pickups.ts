import Phaser from 'phaser';
import { nearest } from './targeting';

const MAGNET_SPEED = 420; // px per second once a pickup is pulled in
const COLLECT_DIST = 18;

class Pickup extends Phaser.GameObjects.Image {
  magnet = false;
  value = 1;
}

/** Merged gems grow a little with their value, so a big one reads as worth chasing. */
export const gemScale = (value: number) => Math.min(1.7, 1 + 0.15 * Math.log2(value));

/**
 * Ground pickups (XP gems, medkits). Plain images (no physics): a distance check each is all they need.
 * When full, `mergeWhenFull` folds a new drop into the nearest one (gems: no XP lost); otherwise it's skipped.
 */
export class PickupPool {
  readonly group: Phaser.GameObjects.Group;

  constructor(
    scene: Phaser.Scene,
    maxSize: number,
    private texture: string,
    private mergeWhenFull: boolean,
  ) {
    this.group = scene.add.group({ classType: Pickup, maxSize });
  }

  drop(x: number, y: number) {
    const g = this.group.get(x, y, this.texture) as Pickup | null;
    if (!g) {
      if (!this.mergeWhenFull) return;
      const into = nearest(x, y, this.group.getChildren() as Pickup[], Infinity);
      if (into) into.setScale(gemScale(++into.value));
      return;
    }
    g.setActive(true).setVisible(true).setDepth(4).setScale(1);
    g.magnet = false;
    g.value = 1;
  }

  /** Drops `count` pickups scattered within `spread` px (bosses and tougher enemies drop several). */
  dropBurst(x: number, y: number, count: number, spread: number) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = count > 1 ? Math.sqrt(Math.random()) * spread : 0;
      this.drop(x + Math.cos(a) * r, y + Math.sin(a) * r);
    }
  }

  /**
   * Moves pulled-in pickups toward (px, py); returns the total value collected this frame.
   * With `enabled` false they stay put and nothing is collected (medkits at full HP wait for later).
   */
  update(delta: number, px: number, py: number, pickupRadius: number, enabled = true) {
    let collected = 0;
    if (!enabled) return collected;
    const step = (MAGNET_SPEED * delta) / 1000;
    for (const g of this.group.getChildren() as Pickup[]) {
      if (!g.active) continue;
      const dx = px - g.x;
      const dy = py - g.y;
      const d = Math.hypot(dx, dy);
      if (d <= COLLECT_DIST) {
        this.group.killAndHide(g);
        collected += g.value;
        continue;
      }
      if (d <= pickupRadius) g.magnet = true; // once pulled, it keeps coming even if you walk away
      if (g.magnet) g.setPosition(g.x + (dx / d) * Math.min(step, d), g.y + (dy / d) * Math.min(step, d));
    }
    return collected;
  }
}
