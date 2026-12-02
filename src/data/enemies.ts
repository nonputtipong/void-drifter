/**
 * Enemy types. Texture keys are plain strings here (they match TEX in art/textures.ts) so this file
 * stays free of Phaser and can be unit-tested.
 * knockback: how far hits push it (1 = normal, 0 = immovable). gems: XP gems dropped on death.
 */
export const ENEMIES = {
  drifter: { texture: 'enemy_drifter', hp: 20, speed: 60, contactDamage: 10, radius: 11, knockback: 1, gems: 1, boss: false },
  swarmer: { texture: 'enemy_swarmer', hp: 10, speed: 115, contactDamage: 6, radius: 8, knockback: 1.2, gems: 1, boss: false },
  brute: { texture: 'enemy_brute', hp: 90, speed: 42, contactDamage: 18, radius: 18, knockback: 0.35, gems: 3, boss: false },
  spitter: { texture: 'enemy_spitter', hp: 30, speed: 70, contactDamage: 8, radius: 12, knockback: 1, gems: 2, boss: false },
  warden: { texture: 'boss_warden', hp: 900, speed: 55, contactDamage: 25, radius: 30, knockback: 0, gems: 25, boss: true },
  voidHeart: { texture: 'boss_void_heart', hp: 3600, speed: 32, contactDamage: 30, radius: 46, knockback: 0, gems: 0, boss: true },
} as const;

export type EnemyKind = keyof typeof ENEMIES;

/** Boss display names (HP bar and banners). */
export const BOSS_NAMES: Partial<Record<EnemyKind, string>> = { warden: 'WARDEN', voidHeart: 'VOID HEART' };

export const SPITTER = {
  keepRange: 230, // it tries to hold this distance
  fireRange: 420,
  cooldownMs: 2600,
  shotSpeed: 170,
  shotDamage: 10,
} as const;

export const WARDEN = {
  chargeEveryMs: 3400,
  windupMs: 750,
  dashMs: 600,
  dashSpeed: 430,
  minChargeDist: 140,
  maxChargeDist: 560,
} as const;

export const VOID_HEART = {
  volleyEveryMs: 3000,
  volleyWindupMs: 600,
  volleyCount: 16,
  shotSpeed: 125,
  shotDamage: 14,
  summonEveryMs: 8000,
  summonCount: 5,
  enragedPace: 0.65, // below 50% HP its timers run this much shorter
  enragedVolleyCount: 24,
} as const;
