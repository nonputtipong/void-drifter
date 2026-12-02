import { SFX, type SfxKey } from '../audio/synth';
import { ENEMIES, type EnemyKind, SPITTER, VOID_HEART, WARDEN } from '../data/enemies';
import type { Enemy } from './enemies';

export type ShotKind = 'spit' | 'orb';

/** What special enemies can do to the world. The Game scene provides it. */
export interface AIContext {
  px: number;
  py: number;
  shoot(x: number, y: number, angle: number, speed: number, damage: number, kind: ShotKind): void;
  summon(kind: EnemyKind, x: number, y: number): void;
  /** Shows a charge-lane warning from (x, y) along `angle` for `ms`. */
  lane(x: number, y: number, angle: number, length: number, width: number, ms: number): void;
  sfx(key: SfxKey): void;
  announce(text: string, color: string): void;
}

/** Runs a special enemy's behaviour. Returns false for plain chasers, which the pool moves itself. */
export function runAI(e: Enemy, delta: number, ai: AIContext) {
  switch (e.kind) {
    case 'spitter':
      return spitter(e, delta, ai);
    case 'warden':
      return warden(e, delta, ai);
    case 'voidHeart':
      return voidHeart(e, delta, ai);
    default:
      return false;
  }
}

/** Holds its distance (backs off if you close in, drifts sideways when in range) and spits at you. */
function spitter(e: Enemy, delta: number, ai: AIContext) {
  const dx = ai.px - e.x;
  const dy = ai.py - e.y;
  const d = Math.hypot(dx, dy) || 1;
  const speed = ENEMIES.spitter.speed;
  if (e.aiState === 0) e.aiState = Math.random() < 0.5 ? 1 : -1; // which way it circles
  if (d > SPITTER.keepRange + 30) e.setVelocity((dx / d) * speed, (dy / d) * speed);
  else if (d < SPITTER.keepRange - 40) e.setVelocity((-dx / d) * speed * 0.8, (-dy / d) * speed * 0.8);
  else e.setVelocity((-dy / d) * speed * 0.35 * e.aiState, (dx / d) * speed * 0.35 * e.aiState);
  e.setRotation(Math.atan2(dy, dx)); // mouth faces the player

  e.aiMs -= delta;
  if (e.aiMs <= 0 && d <= SPITTER.fireRange) {
    e.aiMs = SPITTER.cooldownMs + Math.random() * 600;
    ai.shoot(e.x + (dx / d) * 14, e.y + (dy / d) * 14, Math.atan2(dy, dx), SPITTER.shotSpeed, SPITTER.shotDamage, 'spit');
    ai.sfx(SFX.spit);
    e.scene.tweens.add({ targets: e, scaleX: { from: 1.3, to: 1 }, scaleY: { from: 0.75, to: 1 }, duration: 200 });
  }
  return true;
}

// Warden states
const W_START = 0;
const W_CHASE = 1;
const W_WINDUP = 2;
const W_DASH = 3;

/** Chases, then stops, shows its lane, and dashes along it. */
function warden(e: Enemy, delta: number, ai: AIContext) {
  const dx = ai.px - e.x;
  const dy = ai.py - e.y;
  const d = Math.hypot(dx, dy) || 1;
  e.aiMs -= delta;
  switch (e.aiState) {
    case W_START:
      e.aiState = W_CHASE;
      e.aiMs = 2000; // first charge a moment after it arrives
      break;
    case W_CHASE: {
      const speed = ENEMIES.warden.speed;
      e.setVelocity((dx / d) * speed, (dy / d) * speed);
      e.setRotation(Math.atan2(dy, dx));
      // Only charge from a distance: point-blank, the lane would start under the player and be unreadable.
      if (e.aiMs <= 0 && d > WARDEN.minChargeDist && d < WARDEN.maxChargeDist) {
        e.aiState = W_WINDUP;
        e.aiMs = WARDEN.windupMs;
        e.aiX = Math.atan2(dy, dx); // the lane is locked in now: step out of it
        e.setVelocity(0, 0).setRotation(e.aiX);
        ai.lane(e.x, e.y, e.aiX, (WARDEN.dashSpeed * WARDEN.dashMs) / 1000 + e.radius, e.radius * 2, WARDEN.windupMs);
        ai.sfx(SFX.charge);
      }
      break;
    }
    case W_WINDUP:
      e.setVelocity(0, 0);
      if (e.aiMs <= 0) {
        e.aiState = W_DASH;
        e.aiMs = WARDEN.dashMs;
      }
      break;
    case W_DASH:
      e.setVelocity(Math.cos(e.aiX) * WARDEN.dashSpeed, Math.sin(e.aiX) * WARDEN.dashSpeed);
      if (e.aiMs <= 0) {
        e.aiState = W_CHASE;
        e.aiMs = WARDEN.chargeEveryMs + Math.random() * 800;
      }
      break;
  }
  return true;
}

// Void Heart states
const H_START = 0;
const H_IDLE = 1;
const H_CHARGING = 2;

/** Drifts toward you, fires telegraphed rings of slow orbs and summons drifters. Faster below half HP. */
function voidHeart(e: Enemy, delta: number, ai: AIContext) {
  const enraged = e.hp < e.maxHp / 2;
  const pace = enraged ? VOID_HEART.enragedPace : 1;
  if (e.aiState === H_START) {
    e.aiState = H_IDLE;
    e.aiMs = 2500; // first volley
    e.aiX = 4000; // first summon
  }
  if (enraged && e.aiY === 0) {
    e.aiY = 1; // announced once
    ai.announce('THE VOID HEART ENRAGES', '#ff4fd8');
    ai.sfx(SFX.roar);
  }

  const dx = ai.px - e.x;
  const dy = ai.py - e.y;
  const d = Math.hypot(dx, dy) || 1;
  const speed = ENEMIES.voidHeart.speed * (enraged ? 1.3 : 1);
  e.setVelocity((dx / d) * speed, (dy / d) * speed);
  e.rotation += (delta / 1000) * (enraged ? 0.9 : 0.4); // slow menacing spin

  e.aiMs -= delta;
  if (e.aiState === H_IDLE && e.aiMs <= 0) {
    e.aiState = H_CHARGING;
    e.aiMs = VOID_HEART.volleyWindupMs;
    e.scene.tweens.add({ targets: e, scale: 1.14, duration: VOID_HEART.volleyWindupMs, ease: 'Sine.In', yoyo: false });
    ai.sfx(SFX.charge);
  } else if (e.aiState === H_CHARGING && e.aiMs <= 0) {
    e.aiState = H_IDLE;
    e.aiMs = VOID_HEART.volleyEveryMs * pace;
    e.scene.tweens.add({ targets: e, scale: 1, duration: 160, ease: 'Back.Out' });
    const n = enraged ? VOID_HEART.enragedVolleyCount : VOID_HEART.volleyCount;
    const offset = e.rotation; // each ring is rotated, so the gaps move
    for (let i = 0; i < n; i++) {
      const a = offset + (i * Math.PI * 2) / n;
      ai.shoot(e.x + Math.cos(a) * e.radius, e.y + Math.sin(a) * e.radius, a, VOID_HEART.shotSpeed, VOID_HEART.shotDamage, 'orb');
    }
    ai.sfx(SFX.volley);
  }

  e.aiX -= delta;
  if (e.aiX <= 0) {
    e.aiX = VOID_HEART.summonEveryMs * pace;
    for (let i = 0; i < VOID_HEART.summonCount; i++) {
      const a = Math.random() * Math.PI * 2;
      ai.summon('drifter', e.x + Math.cos(a) * (e.radius + 30), e.y + Math.sin(a) * (e.radius + 30));
    }
  }
  return true;
}
