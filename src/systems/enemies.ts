import Phaser from 'phaser';
import { ENEMIES, type EnemyKind } from '../data/enemies';
import { type AIContext, runAI } from './enemyAI';
import { nearest } from './targeting';

const HIT_FLASH_MS = 70;
const KNOCKBACK_MS = 90;
const KNOCKBACK_SPEED = 180;

export class Enemy extends Phaser.Physics.Arcade.Image {
  kind: EnemyKind = 'drifter';
  hp = 0;
  maxHp = 0;
  radius = 11;
  flashMs = 0;
  knockMs = 0;
  /** Per-type behaviour state (spitter, bosses); see enemyAI.ts. */
  aiMs = 0;
  aiState = 0;
  aiX = 0;
  aiY = 0;

  get stats() {
    return ENEMIES[this.kind];
  }
}

/** Pooled enemies of every kind. They don't collide with each other (design: performance). */
export class EnemyPool {
  readonly group: Phaser.Physics.Arcade.Group;

  constructor(scene: Phaser.Scene, maxSize: number) {
    this.group = scene.physics.add.group({ classType: Enemy, maxSize });
  }

  get list() {
    return this.group.getChildren() as Enemy[];
  }

  /** Returns null when the pool is full. `hpScale` makes later spawns tougher (bosses pass 1). */
  spawn(kind: EnemyKind, x: number, y: number, hpScale = 1) {
    const s = ENEMIES[kind];
    const e = this.group.get(x, y, s.texture) as Enemy | null;
    if (!e) return null;
    e.enableBody(true, x, y, true, true);
    e.setTexture(s.texture); // pooled objects may have been another kind last time
    e.kind = kind;
    e.radius = s.radius;
    e.setCircle(s.radius, e.width / 2 - s.radius, e.height / 2 - s.radius);
    e.setDepth(s.boss ? 6 : 5).clearTint().setRotation(0).setScale(1).setFlipX(false);
    e.hp = e.maxHp = Math.round(s.hp * hpScale);
    e.flashMs = 0;
    e.knockMs = 0;
    e.aiMs = 0;
    e.aiState = 0;
    e.aiX = 0;
    e.aiY = 0;
    return e;
  }

  update(delta: number, ai: AIContext) {
    for (const e of this.list) {
      if (!e.active) continue;
      if (e.flashMs > 0 && (e.flashMs -= delta) <= 0) e.clearTint();
      if (e.knockMs > 0) {
        e.knockMs -= delta;
        continue;
      }
      if (runAI(e, delta, ai)) continue; // spitters and bosses move themselves
      const dx = ai.px - e.x;
      const dy = ai.py - e.y;
      const d = Math.hypot(dx, dy) || 1;
      e.setVelocity((dx / d) * e.stats.speed, (dy / d) * e.stats.speed);
      if (e.kind === 'swarmer') e.setRotation(Math.atan2(dy, dx)); // arrowhead points where it's going
      else e.setFlipX(dx < 0); // eyes look at the player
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
    const push = KNOCKBACK_SPEED * e.stats.knockback;
    if (push > 0) {
      const dx = e.x - fromX;
      const dy = e.y - fromY;
      const d = Math.hypot(dx, dy) || 1;
      e.setVelocity((dx / d) * push, (dy / d) * push);
      e.knockMs = KNOCKBACK_MS;
    }
    return false;
  }

  /** Moves normal enemies that fell far behind to `place()` (a fresh off-screen spot), so the pressure stays on. */
  recycleFar(px: number, py: number, maxDist: number, place: () => { x: number; y: number }) {
    for (const e of this.list) {
      if (!e.active || e.stats.boss || (e.x - px) ** 2 + (e.y - py) ** 2 <= maxDist ** 2) continue;
      const p = place();
      (e.body as Phaser.Physics.Arcade.Body).reset(p.x, p.y);
    }
  }

  nearest(x: number, y: number, maxDist: number) {
    return nearest(x, y, this.list, maxDist);
  }

  /** True if any enemy's body reaches within `reach` of (x, y). Big enemies count from their edge. */
  anyWithin(x: number, y: number, reach: number) {
    return this.list.some((e) => e.active && Math.hypot(e.x - x, e.y - y) - e.radius <= reach);
  }
}
