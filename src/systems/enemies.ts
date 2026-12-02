import Phaser from 'phaser';
import { DRIFTER } from '../data/enemies';
import { nearest } from './targeting';

const HIT_FLASH_MS = 70;
const KNOCKBACK_MS = 90;
const KNOCKBACK_SPEED = 180;

export class Enemy extends Phaser.Physics.Arcade.Image {
  hp = 0;
  flashMs = 0;
  knockMs = 0;
}

/** Pooled enemies that chase a point. They don't collide with each other (design: performance). */
export class EnemyPool {
  readonly group: Phaser.Physics.Arcade.Group;

  constructor(scene: Phaser.Scene, maxSize: number) {
    this.group = scene.physics.add.group({ classType: Enemy, maxSize });
  }

  get list() {
    return this.group.getChildren() as Enemy[];
  }

  /** Returns null when the pool is full. */
  spawn(x: number, y: number) {
    const e = this.group.get(x, y, DRIFTER.texture) as Enemy | null;
    if (!e) return null;
    e.enableBody(true, x, y, true, true);
    const r = DRIFTER.radius;
    e.setCircle(r, e.width / 2 - r, e.height / 2 - r);
    e.setDepth(5).clearTint();
    e.hp = DRIFTER.hp;
    e.flashMs = 0;
    e.knockMs = 0;
    return e;
  }

  update(delta: number, targetX: number, targetY: number) {
    for (const e of this.list) {
      if (!e.active) continue;
      if (e.flashMs > 0 && (e.flashMs -= delta) <= 0) e.clearTint();
      if (e.knockMs > 0) {
        e.knockMs -= delta;
        continue;
      }
      const dx = targetX - e.x;
      const dy = targetY - e.y;
      const d = Math.hypot(dx, dy) || 1;
      e.setVelocity((dx / d) * DRIFTER.speed, (dy / d) * DRIFTER.speed);
      e.setFlipX(dx < 0); // the eye looks at the player
    }
  }

  /** Damages with a white flash and a knockback away from (fromX, fromY). Returns true if it died. */
  damage(e: Enemy, amount: number, fromX: number, fromY: number) {
    e.hp -= amount;
    if (e.hp <= 0) {
      e.disableBody(true, true);
      return true;
    }
    e.setTintFill(0xffffff);
    e.flashMs = HIT_FLASH_MS;
    const dx = e.x - fromX;
    const dy = e.y - fromY;
    const d = Math.hypot(dx, dy) || 1;
    e.setVelocity((dx / d) * KNOCKBACK_SPEED, (dy / d) * KNOCKBACK_SPEED);
    e.knockMs = KNOCKBACK_MS;
    return false;
  }

  nearest(x: number, y: number, maxDist: number) {
    return nearest(x, y, this.list, maxDist);
  }
}
