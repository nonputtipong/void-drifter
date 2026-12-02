import { PLAYER_SPEED } from '../config';
import { PASSIVES, type PassiveId } from '../data/passives';
import {
  ARC_SLASH_LEVELS,
  NOVA_PULSE_LEVELS,
  ORBIT_DRONES_LEVELS,
  PLASMA_BOLT_LEVELS,
  WEAPONS,
  type WeaponId,
} from '../data/weapons';
import { type MetaBonus, NO_BONUS } from './meta';

export type UpgradeId = WeaponId | PassiveId;
export type Levels = Record<UpgradeId, number>;

export const MAX_LEVEL = 5;
export const BASE_PICKUP_RADIUS = 70;

// Slot limits (4 weapons + 4 passives, per the design) can't bind with exactly 4 of each; check them here if more arrive.
export const UPGRADE_IDS: readonly UpgradeId[] = [
  'plasmaBolt',
  'arcSlash',
  'orbitDrones',
  'novaPulse',
  'powerCore',
  'thrusters',
  'overclock',
  'tractorField',
];

const isWeapon = (id: UpgradeId): id is WeaponId => id in WEAPONS;

const LEVEL_TABLES: { [K in WeaponId]: readonly ({ damage: number; cooldownMs?: number } & Record<string, number>)[] } = {
  plasmaBolt: PLASMA_BOLT_LEVELS,
  arcSlash: ARC_SLASH_LEVELS,
  orbitDrones: ORBIT_DRONES_LEVELS,
  novaPulse: NOVA_PULSE_LEVELS,
};

export const startingLevels = (): Levels => ({
  plasmaBolt: 1,
  arcSlash: 0,
  orbitDrones: 0,
  novaPulse: 0,
  powerCore: 0,
  thrusters: 0,
  overclock: 0,
  tractorField: 0,
});

/** Applies Power Core and the Shop's damage bonus, and Overclock (cooldown), to one weapon's level stats. */
function scaled<T extends { damage: number; cooldownMs?: number }>(s: T, lv: Levels, bonus: MetaBonus): T {
  const out = { ...s, damage: Math.round(s.damage * (1 + PASSIVES.powerCore.perLevel * lv.powerCore + bonus.damage)) };
  if (s.cooldownMs !== undefined) out.cooldownMs = Math.round(s.cooldownMs * (1 - PASSIVES.overclock.perLevel * lv.overclock));
  return out;
}

/** A weapon's current stats, or null if it isn't owned. */
function weapon<T extends { damage: number; cooldownMs?: number }>(table: readonly T[], level: number, lv: Levels, bonus: MetaBonus) {
  return level > 0 ? scaled(table[level - 1], lv, bonus) : null;
}

/** Everything the run's upgrades change, derived from item levels plus the Shop's permanent bonuses. */
export function computeStats(lv: Levels, bonus: MetaBonus = NO_BONUS) {
  return {
    moveSpeed: PLAYER_SPEED * (1 + PASSIVES.thrusters.perLevel * lv.thrusters + bonus.moveSpeed),
    pickupRadius: BASE_PICKUP_RADIUS * (1 + PASSIVES.tractorField.perLevel * lv.tractorField + bonus.pickupRadius),
    plasmaBolt: weapon(PLASMA_BOLT_LEVELS, lv.plasmaBolt, lv, bonus),
    arcSlash: weapon(ARC_SLASH_LEVELS, lv.arcSlash, lv, bonus),
    orbitDrones: weapon(ORBIT_DRONES_LEVELS, lv.orbitDrones, lv, bonus),
    novaPulse: weapon(NOVA_PULSE_LEVELS, lv.novaPulse, lv, bonus),
  };
}

export type Stats = ReturnType<typeof computeStats>;

/** Up to `count` distinct items that can still level up, in random order. */
export function rollChoices(lv: Levels, rand: () => number, count = 3): UpgradeId[] {
  const pool = UPGRADE_IDS.filter((id) => lv[id] < MAX_LEVEL);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count);
}

const pct = (x: number) => `${Math.round(x * 100)}%`;
const plural = (n: number, word: string) => `+${n} ${word}${n === 1 ? '' : 's'}`;

/** How each weapon stat reads on a card when it goes from a to b. */
const STAT_TEXT: Record<string, (a: number, b: number, id: WeaponId) => string> = {
  damage: (a, b) => `+${b - a} damage`,
  projectiles: (a, b) => plural(b - a, 'bolt'),
  count: (a, b) => plural(b - a, 'drone'),
  cooldownMs: (a, b, id) => `${WEAPONS[id].verb} ${pct(a / b - 1)} faster`,
  radius: (a, b, id) => `+${pct(b / a - 1)} ${id === 'arcSlash' ? 'reach' : id === 'orbitDrones' ? 'orbit size' : 'radius'}`,
  spinRadPerSec: (a, b) => `spins ${pct(b / a - 1)} faster`,
  backSlash: () => 'also slashes behind you',
};

/**
 * Card text for taking `id` from its current level to the next. Weapon numbers include the
 * passives you own (Power Core, Overclock), so "+7 damage" is what you'll actually get.
 */
export function describeUpgrade(id: UpgradeId, lv: Levels, bonus: MetaBonus = NO_BONUS) {
  const currentLevel = lv[id];
  const next = currentLevel + 1;
  const levelText = currentLevel === 0 ? 'NEW' : `Lv ${currentLevel} → ${next}`;
  if (isWeapon(id)) {
    const table = LEVEL_TABLES[id];
    let effect = WEAPONS[id].blurb;
    if (currentLevel > 0) {
      const a: Record<string, number> = scaled(table[currentLevel - 1], lv, bonus);
      const b: Record<string, number> = scaled(table[next - 1], lv, bonus);
      effect = Object.keys(b)
        .filter((k) => b[k] !== a[k])
        .map((k) => STAT_TEXT[k](a[k], b[k], id))
        .join(', ');
    }
    return { name: WEAPONS[id].name, kind: 'WEAPON', levelText, effect };
  }
  const p = PASSIVES[id];
  const sign = id === 'overclock' ? '−' : '+';
  return { name: p.name, kind: 'PASSIVE', levelText, effect: `${sign}${pct(p.perLevel)} ${p.text}` };
}
