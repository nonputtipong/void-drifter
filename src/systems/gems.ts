import Phaser from 'phaser';
import { TEX } from '../art/textures';

const MAGNET_SPEED = 420; // px per second once a gem is pulled in
const COLLECT_DIST = 18;

class Gem extends Phaser.GameObjects.Image {
  magnet = false;
}

/** XP gems. Plain images (no physics): a distance check per gem is all they need. */
export class GemPool {
  private group: Phaser.GameObjects.Group;
  private overflowXp = 0;

  constructor(scene: Phaser.Scene, maxSize: number) {
    this.group = scene.add.group({ classType: Gem, maxSize });
  }

  drop(x: number, y: number) {
    const g = this.group.get(x, y, TEX.gem) as Gem | null;
    // shortcut: a full pool turns the gem straight into XP; gem merging (M5) replaces this
    if (!g) return void this.overflowXp++;
    g.setActive(true).setVisible(true).setDepth(4);
    g.magnet = false;
  }

  /** Drops `count` gems scattered within `spread` px (bosses and tougher enemies drop several). */
  dropBurst(x: number, y: number, count: number, spread: number) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = count > 1 ? Math.sqrt(Math.random()) * spread : 0;
      this.drop(x + Math.cos(a) * r, y + Math.sin(a) * r);
    }
  }

  /** Moves pulled-in gems toward (px, py); returns how many were collected this frame. */
  update(delta: number, px: number, py: number, pickupRadius: number) {
    let collected = this.overflowXp;
    this.overflowXp = 0;
    const step = (MAGNET_SPEED * delta) / 1000;
    for (const g of this.group.getChildren() as Gem[]) {
      if (!g.active) continue;
      const dx = px - g.x;
      const dy = py - g.y;
      const d = Math.hypot(dx, dy);
      if (d <= COLLECT_DIST) {
        this.group.killAndHide(g);
        collected++;
        continue;
      }
      if (d <= pickupRadius) g.magnet = true; // once pulled, it keeps coming even if you walk away
      if (g.magnet) g.setPosition(g.x + (dx / d) * Math.min(step, d), g.y + (dy / d) * Math.min(step, d));
    }
    return collected;
  }
}
