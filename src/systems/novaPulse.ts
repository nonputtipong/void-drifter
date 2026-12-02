import Phaser from 'phaser';
import { PAL, RING_TEX_RADIUS, TEX } from '../art/textures';
import { SFX, playSfx } from '../audio/sfx';
import { DRIFTER } from '../data/enemies';
import { NOVA_PULSE, type NovaLevel } from '../data/weapons';
import type { Enemy } from './enemies';
import type { WeaponContext } from './weaponContext';

const easeOut = (k: number) => 1 - (1 - k) ** 3;

/** An expanding shockwave around the player; each enemy is hit once, as the ring reaches it. */
export class NovaPulse {
  stats: NovaLevel | null = null;
  private cooldownMs = 0;
  private elapsedMs = -1; // < 0: no pulse in flight
  private pulseRadius = 0;
  private pulseDamage = 0;
  private hitThisPulse = new Set<Enemy>();
  private ring: Phaser.GameObjects.Image;
  private core: Phaser.GameObjects.Image;

  constructor(private scene: Phaser.Scene) {
    this.ring = scene.add.image(0, 0, TEX.ring).setVisible(false).setDepth(6).setBlendMode(Phaser.BlendModes.ADD).setTint(PAL.violetHex);
    this.core = scene.add.image(0, 0, TEX.spark).setVisible(false).setDepth(6).setBlendMode(Phaser.BlendModes.ADD).setTint(0xe6dcff);
  }

  update(delta: number, ctx: WeaponContext) {
    if (this.elapsedMs >= 0) this.expand(delta, ctx);
    if (!this.stats) return;

    this.cooldownMs = Math.max(0, this.cooldownMs - delta);
    if (this.cooldownMs > 0 || this.elapsedMs >= 0) return;
    if (!ctx.enemies.nearest(ctx.x, ctx.y, this.stats.radius)) return; // hold it until something's in range

    this.elapsedMs = 0;
    this.pulseRadius = this.stats.radius;
    this.pulseDamage = this.stats.damage;
    this.hitThisPulse.clear();
    this.cooldownMs = this.stats.cooldownMs;
    playSfx(SFX.nova);
    this.scene.cameras.main.shake(80, 0.0022);
    this.expand(0, ctx);
  }

  private expand(delta: number, ctx: WeaponContext) {
    this.elapsedMs += delta;
    const k = Math.min(1, this.elapsedMs / NOVA_PULSE.expandMs);
    const r = this.pulseRadius * easeOut(k);
    this.ring.setVisible(true).setPosition(ctx.x, ctx.y).setScale(Math.max(r, 1) / RING_TEX_RADIUS).setAlpha(1 - k * k);
    this.core.setVisible(true).setPosition(ctx.x, ctx.y).setScale(2 + 5 * k).setAlpha(0.8 * (1 - k));

    for (const e of ctx.enemies.list) {
      if (!e.active || this.hitThisPulse.has(e)) continue;
      if ((e.x - ctx.x) ** 2 + (e.y - ctx.y) ** 2 > (r + DRIFTER.radius) ** 2) continue;
      this.hitThisPulse.add(e);
      ctx.hit(e, this.pulseDamage, ctx.x, ctx.y, SFX.hit);
    }

    if (k >= 1) {
      this.elapsedMs = -1;
      this.ring.setVisible(false);
      this.core.setVisible(false);
      this.hitThisPulse.clear();
    }
  }
}
