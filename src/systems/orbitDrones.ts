import Phaser from 'phaser';
import { PAL, RING_TEX_RADIUS, TEX } from '../art/textures';
import { SFX } from '../audio/sfx';
import { DRIFTER } from '../data/enemies';
import { type DroneLevel, ORBIT_DRONES } from '../data/weapons';
import type { Enemy } from './enemies';
import type { WeaponContext } from './weaponContext';

const TAU = Math.PI * 2;
const SELF_SPIN = 9; // rad/s, each blade spinning on its own axis

/** Always-on blades circling the player. Each drone can cut a given enemy once per hit interval. */
export class OrbitDrones {
  stats: DroneLevel | null = null;
  private angle = 0;
  private clockMs = 0;
  private drones: Phaser.GameObjects.Image[] = [];
  private lastHit: WeakMap<Enemy, number>[] = [];
  private guide: Phaser.GameObjects.Image;

  constructor(private scene: Phaser.Scene) {
    // A faint orbit line so the drones' path reads even when they're spread out.
    this.guide = scene.add.image(0, 0, TEX.ring).setVisible(false).setDepth(3).setTint(PAL.blueHex).setAlpha(0.13);
  }

  update(delta: number, ctx: WeaponContext) {
    const s = this.stats;
    if (!s) return;
    while (this.drones.length < s.count) {
      const d = this.scene.add.image(ctx.x, ctx.y, TEX.drone).setDepth(11).setAlpha(0);
      this.scene.tweens.add({ targets: d, alpha: 1, duration: 300 }); // new drones fade in
      this.drones.push(d);
      this.lastHit.push(new WeakMap());
    }
    this.guide.setVisible(true).setPosition(ctx.x, ctx.y).setScale(s.radius / RING_TEX_RADIUS);

    this.clockMs += delta;
    this.angle = (this.angle + (s.spinRadPerSec * delta) / 1000) % TAU;
    const reach2 = (ORBIT_DRONES.hitRadius + DRIFTER.radius) ** 2;
    const n = this.drones.length;
    this.drones.forEach((d, i) => {
      const a = this.angle + (i * TAU) / n;
      const x = ctx.x + Math.cos(a) * s.radius;
      const y = ctx.y + Math.sin(a) * s.radius;
      d.setPosition(x, y);
      d.rotation += (SELF_SPIN * delta) / 1000;
      const hits = this.lastHit[i];
      for (const e of ctx.enemies.list) {
        if (!e.active || (e.x - x) ** 2 + (e.y - y) ** 2 > reach2) continue;
        if (this.clockMs - (hits.get(e) ?? -Infinity) < ORBIT_DRONES.hitIntervalMs) continue;
        hits.set(e, this.clockMs);
        ctx.hit(e, s.damage, x, y, SFX.zap);
      }
    });
  }
}
