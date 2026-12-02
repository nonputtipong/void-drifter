import Phaser from 'phaser';
import { TEX } from '../art/textures';
import { SFX, playSfx } from '../audio/sfx';
import { type BoltLevel, PLASMA_BOLT } from '../data/weapons';
import type { WeaponContext } from './weaponContext';

export class Bolt extends Phaser.Physics.Arcade.Image {
  ttlMs = 0;
  damage = 0; // fixed when fired, so an upgrade mid-flight doesn't change bolts already out
}

/** Fires at the nearest enemy in range whenever its cooldown is up; several bolts fan out around that aim. */
export class PlasmaBolt {
  /** Current stats, set by the Game scene from the upgrade levels; null when not owned. */
  stats: BoltLevel | null = null;
  readonly bolts: Phaser.Physics.Arcade.Group;
  private cooldownMs = 0;

  constructor(private scene: Phaser.Scene) {
    this.bolts = scene.physics.add.group({ classType: Bolt, maxSize: 90 });
  }

  update(delta: number, ctx: WeaponContext) {
    for (const b of this.bolts.getChildren() as Bolt[]) {
      if (b.active && (b.ttlMs -= delta) <= 0) b.disableBody(true, true);
    }
    if (!this.stats) return;

    this.cooldownMs = Math.max(0, this.cooldownMs - delta); // a ready weapon fires the moment a target appears
    if (this.cooldownMs > 0) return;
    const target = ctx.enemies.nearest(ctx.x, ctx.y, PLASMA_BOLT.rangePx);
    if (!target) return;

    const aim = Math.atan2(target.y - ctx.y, target.x - ctx.x);
    const n = this.stats.projectiles;
    for (let i = 0; i < n; i++) this.fire(ctx.x, ctx.y, aim + (i - (n - 1) / 2) * PLASMA_BOLT.spreadRad, this.stats.damage);
    this.cooldownMs = this.stats.cooldownMs;
    playSfx(SFX.fire);
  }

  private fire(x: number, y: number, angle: number, damage: number) {
    const b = this.bolts.get(x, y, TEX.bolt) as Bolt | null;
    if (!b) return;
    b.enableBody(true, x, y, true, true);
    b.setCircle(4, b.width / 2 - 4, b.height / 2 - 4);
    b.setDepth(8).setBlendMode(Phaser.BlendModes.ADD).setRotation(angle);
    this.scene.physics.velocityFromRotation(angle, PLASMA_BOLT.speed, (b.body as Phaser.Physics.Arcade.Body).velocity);
    b.ttlMs = PLASMA_BOLT.lifetimeMs;
    b.damage = damage;
  }
}
