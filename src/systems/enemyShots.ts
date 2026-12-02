import Phaser from 'phaser';
import { TEX } from '../art/textures';
import type { ShotKind } from './enemyAI';

const LIFETIME_MS = 4500;
const TEXTURE: Record<ShotKind, string> = { spit: TEX.spit, orb: TEX.orb };

export class Shot extends Phaser.Physics.Arcade.Image {
  ttlMs = 0;
  damage = 0;
}

/** Pooled enemy projectiles (spitter globs, boss orbs). They hurt the player on contact. */
export class EnemyShots {
  readonly group: Phaser.Physics.Arcade.Group;

  constructor(scene: Phaser.Scene) {
    this.group = scene.physics.add.group({ classType: Shot, maxSize: 160 });
  }

  fire(x: number, y: number, angle: number, speed: number, damage: number, kind: ShotKind) {
    const s = this.group.get(x, y, TEXTURE[kind]) as Shot | null;
    if (!s) return;
    s.enableBody(true, x, y, true, true);
    s.setTexture(TEXTURE[kind]).setDepth(9).setBlendMode(Phaser.BlendModes.ADD).setRotation(angle);
    s.setCircle(6, s.width / 2 - 6, s.height / 2 - 6);
    s.setVelocity(Math.cos(angle) * speed, Math.sin(angle) * speed);
    s.ttlMs = LIFETIME_MS;
    s.damage = damage;
  }

  update(delta: number) {
    for (const s of this.group.getChildren() as Shot[]) {
      if (s.active && (s.ttlMs -= delta) <= 0) s.disableBody(true, true);
    }
  }
}
