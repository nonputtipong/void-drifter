import Phaser from 'phaser';
import { PAL, SLASH_TEX_RADIUS, TEX } from '../art/textures';
import { SFX, playSfx } from '../audio/sfx';
import { DRIFTER } from '../data/enemies';
import { ARC_SLASH, type SlashLevel } from '../data/weapons';
import { inSector } from './geometry';
import type { WeaponContext } from './weaponContext';

const SWEEP_RAD = 0.55; // how far the crescent visibly travels across the arc during a swing

/** A blade arc in the last move direction (and behind, from level 4). Hits land on the swing's first frame. */
export class ArcSlash {
  stats: SlashLevel | null = null;
  private cooldownMs = 0;
  private side = 1; // alternates the sweep direction each swing, like a back-and-forth blade
  private blades: Phaser.GameObjects.Image[];

  constructor(private scene: Phaser.Scene) {
    this.blades = [0, 1].map(() =>
      scene.add.image(0, 0, TEX.slash).setVisible(false).setDepth(11).setBlendMode(Phaser.BlendModes.ADD).setTint(PAL.iceHex),
    );
  }

  update(delta: number, ctx: WeaponContext) {
    for (const b of this.blades) if (b.visible) b.setPosition(ctx.x, ctx.y); // the blade travels with you
    if (!this.stats) return;

    this.cooldownMs = Math.max(0, this.cooldownMs - delta);
    if (this.cooldownMs > 0) return;
    // Only swing when something is within reach in any direction, so an empty field stays quiet.
    if (!ctx.enemies.nearest(ctx.x, ctx.y, this.stats.radius + DRIFTER.radius)) return;

    this.swing(ctx, ctx.facing, this.blades[0], this.stats);
    if (this.stats.backSlash) this.swing(ctx, ctx.facing + Math.PI, this.blades[1], this.stats);
    this.side = -this.side;
    this.cooldownMs = this.stats.cooldownMs;
    playSfx(SFX.slash);
  }

  private swing(ctx: WeaponContext, angle: number, blade: Phaser.GameObjects.Image, s: SlashLevel) {
    for (const e of ctx.enemies.list) {
      if (e.active && inSector(ctx.x, ctx.y, angle, ARC_SLASH.arcRad, s.radius, e.x, e.y, DRIFTER.radius)) {
        ctx.hit(e, s.damage, ctx.x, ctx.y, SFX.hit);
      }
    }
    const scale = s.radius / SLASH_TEX_RADIUS;
    this.scene.tweens.killTweensOf(blade);
    blade
      .setPosition(ctx.x, ctx.y)
      .setVisible(true)
      .setAlpha(1)
      .setScale(scale * 0.86)
      .setFlipY(this.side < 0)
      .setRotation(angle - (SWEEP_RAD / 2) * this.side);
    this.scene.tweens.add({
      targets: blade,
      rotation: angle + (SWEEP_RAD / 2) * this.side,
      scale,
      duration: ARC_SLASH.swingMs,
      ease: 'Cubic.Out',
    });
    // Fade separately so the blade stays bright through the sweep and drops off at the end.
    this.scene.tweens.add({
      targets: blade,
      alpha: 0,
      duration: ARC_SLASH.swingMs,
      ease: 'Cubic.In',
      onComplete: () => blade.setVisible(false),
    });
  }
}
