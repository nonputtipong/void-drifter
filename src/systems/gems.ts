import Phaser from 'phaser';
import { TEX } from '../art/textures';
import { nearest } from './targeting';

const MAGNET_SPEED = 420; // px per second once a gem is pulled in
const COLLECT_DIST = 18;

class Gem extends Phaser.GameObjects.Image {
  magnet = false;
  value = 1;
}

/** Merged gems grow a little with their value, so a big one reads as worth chasing. */
export const gemScale = (value: number) => Math.min(1.7, 1 + 0.15 * Math.log2(value));

/** XP gems. Plain images (no physics): a distance check per gem is all they need. */
export class GemPool {
  private group: Phaser.GameObjects.Group;

  constructor(scene: Phaser.Scene, maxSize: number) {
    this.group = scene.add.group({ classType: Gem, maxSize });
  }

  drop(x: number, y: number) {
    const g = this.group.get(x, y, TEX.gem) as Gem | null;
    if (!g) {
      // Too many gems: fold this one into the nearest, so no XP is lost and the count stays capped.
      const into = nearest(x, y, this.group.getChildren() as Gem[], Infinity);
      if (into) into.setScale(gemScale(++into.value));
      return;
    }
    g.setActive(true).setVisible(true).setDepth(4).setScale(1);
    g.magnet = false;
    g.value = 1;
  }

  /** Drops `count` gems scattered within `spread` px (bosses and tougher enemies drop several). */
  dropBurst(x: number, y: number, count: number, spread: number) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = count > 1 ? Math.sqrt(Math.random()) * spread : 0;
      this.drop(x + Math.cos(a) * r, y + Math.sin(a) * r);
    }
  }

  /** Moves pulled-in gems toward (px, py); returns the XP collected this frame. */
  update(delta: number, px: number, py: number, pickupRadius: number) {
    let collected = 0;
    const step = (MAGNET_SPEED * delta) / 1000;
    for (const g of this.group.getChildren() as Gem[]) {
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
