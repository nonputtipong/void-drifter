import { expect, test } from 'bun:test';
import { ARC_SLASH_LEVELS, NOVA_PULSE_LEVELS, ORBIT_DRONES_LEVELS, PLASMA_BOLT_LEVELS } from '../data/weapons';
import { MAX_LEVEL, UPGRADE_IDS, computeStats, describeUpgrade, rollChoices, startingLevels } from './upgrades';
import { xpToNext } from './xp';

/** Seeded mulberry32: well mixed from the first draw, unlike a plain Lehmer generator with small seeds. */
const seq = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

test('rollChoices offers 3 distinct items that can still level up', () => {
  const lv = startingLevels();
  lv.thrusters = MAX_LEVEL;
  lv.arcSlash = MAX_LEVEL;
  for (let s = 1; s < 50; s++) {
    const c = rollChoices(lv, seq(s));
    expect(c.length).toBe(3);
    expect(new Set(c).size).toBe(3);
    expect(c).not.toContain('thrusters');
    expect(c).not.toContain('arcSlash');
  }
});

test('rollChoices can offer every item, including the new weapons', () => {
  const seen = new Set<string>();
  for (let s = 1; s < 200; s++) rollChoices(startingLevels(), seq(s)).forEach((id) => seen.add(id));
  expect([...seen].sort()).toEqual([...UPGRADE_IDS].sort());
});

test('rollChoices offers fewer when fewer remain, none when all are maxed', () => {
  const lv = startingLevels();
  for (const id of UPGRADE_IDS) lv[id] = MAX_LEVEL;
  lv.overclock = 4;
  expect(rollChoices(lv, Math.random)).toEqual(['overclock']);
  lv.overclock = 5;
  expect(rollChoices(lv, Math.random)).toEqual([]);
});

test('a new run owns only a level-1 Plasma Bolt', () => {
  const s = computeStats(startingLevels());
  expect(s.plasmaBolt).toEqual({ damage: 10, cooldownMs: 800, projectiles: 1 });
  expect(s.arcSlash).toBeNull();
  expect(s.orbitDrones).toBeNull();
  expect(s.novaPulse).toBeNull();
  expect(s.moveSpeed).toBe(200);
  expect(s.pickupRadius).toBe(70);
});

test('each weapon level uses its table row', () => {
  for (let l = 1; l <= MAX_LEVEL; l++) {
    const lv = { ...startingLevels(), plasmaBolt: l, arcSlash: l, orbitDrones: l, novaPulse: l };
    const s = computeStats(lv);
    expect(s.plasmaBolt).toEqual({ ...PLASMA_BOLT_LEVELS[l - 1] });
    expect(s.arcSlash).toEqual({ ...ARC_SLASH_LEVELS[l - 1] });
    expect(s.orbitDrones).toEqual({ ...ORBIT_DRONES_LEVELS[l - 1] });
    expect(s.novaPulse).toEqual({ ...NOVA_PULSE_LEVELS[l - 1] });
  }
});

test('Power Core scales every weapon; Overclock shortens every cooldown', () => {
  const lv = { ...startingLevels(), plasmaBolt: 5, arcSlash: 1, orbitDrones: 1, novaPulse: 1, powerCore: 2, overclock: 5 };
  const s = computeStats(lv);
  expect(s.plasmaBolt).toEqual({ damage: 24, cooldownMs: 360, projectiles: 3 });
  expect(s.arcSlash?.damage).toBe(17); // 14 * 1.2 = 16.8
  expect(s.arcSlash?.cooldownMs).toBe(780); // 1300 * 0.6
  expect(s.orbitDrones).toEqual({ damage: 10, count: 2, radius: 70, spinRadPerSec: 3.2 }); // no cooldown to shorten
  expect(s.novaPulse?.cooldownMs).toBe(1800);
});

test('passives change movement and pickup', () => {
  const s = computeStats({ ...startingLevels(), thrusters: 1, tractorField: 2 });
  expect(s.moveSpeed).toBeCloseTo(216, 6);
  expect(s.pickupRadius).toBeCloseTo(112, 6);
});

/** Levels with `id` at `level` (everything else as a new run, plus `extra`). */
const at = (id: keyof ReturnType<typeof startingLevels>, level: number, extra = {}) => ({ ...startingLevels(), [id]: level, ...extra });

test('card text describes the next level', () => {
  expect(describeUpgrade('plasmaBolt', at('plasmaBolt', 1)).effect).toBe('+5 damage');
  expect(describeUpgrade('plasmaBolt', at('plasmaBolt', 2)).effect).toBe('+1 bolt');
  expect(describeUpgrade('plasmaBolt', at('plasmaBolt', 3)).effect).toBe('fires 33% faster');
  expect(describeUpgrade('plasmaBolt', at('plasmaBolt', 4)).effect).toBe('+5 damage, +1 bolt');
  expect(describeUpgrade('powerCore', at('powerCore', 0))).toMatchObject({ levelText: 'NEW', effect: '+10% damage', kind: 'PASSIVE' });
  expect(describeUpgrade('overclock', at('overclock', 2))).toMatchObject({ levelText: 'Lv 2 → 3', effect: '−8% weapon cooldown' });
});

test('new weapons show a blurb, then what each level adds', () => {
  expect(describeUpgrade('arcSlash', at('arcSlash', 0))).toMatchObject({ kind: 'WEAPON', levelText: 'NEW', name: 'Arc Slash' });
  expect(describeUpgrade('arcSlash', at('arcSlash', 0)).effect).toContain('blade arc');
  expect(describeUpgrade('arcSlash', at('arcSlash', 2)).effect).toBe('+26% reach');
  expect(describeUpgrade('arcSlash', at('arcSlash', 3)).effect).toBe('also slashes behind you');
  expect(describeUpgrade('arcSlash', at('arcSlash', 4)).effect).toBe('+8 damage, swings 30% faster');
  expect(describeUpgrade('orbitDrones', at('orbitDrones', 1)).effect).toBe('+1 drone');
  expect(describeUpgrade('orbitDrones', at('orbitDrones', 2)).effect).toBe('+4 damage, +23% orbit size');
  expect(describeUpgrade('orbitDrones', at('orbitDrones', 4)).effect).toBe('+4 damage, spins 31% faster');
  expect(describeUpgrade('novaPulse', at('novaPulse', 1)).effect).toBe('+23% radius');
  expect(describeUpgrade('novaPulse', at('novaPulse', 3)).effect).toBe('pulses 30% faster');
});

test('card numbers include owned passives', () => {
  // Arc Slash 1 -> 2 is +6 base damage; with Power Core 1 it's 15 -> 22, so the card says +7.
  expect(describeUpgrade('arcSlash', at('arcSlash', 1, { powerCore: 1 })).effect).toBe('+7 damage');
  expect(describeUpgrade('novaPulse', at('novaPulse', 4, { powerCore: 3 })).effect).toBe('+11 damage, +25% radius') // 18·1.3=23.4→23, 26·1.3=33.8→34;
});

test('every level of every weapon has card text', () => {
  for (const id of ['plasmaBolt', 'arcSlash', 'orbitDrones', 'novaPulse'] as const) {
    for (let l = 0; l < MAX_LEVEL; l++) expect(describeUpgrade(id, at(id, l)).effect.length).toBeGreaterThan(3);
  }
});

test('XP curve rises and puts level 16-20 within one run of XP', () => {
  let total = 0;
  const totalTo: number[] = [];
  for (let l = 1; l < 20; l++) {
    expect(xpToNext(l + 1)).toBeGreaterThan(xpToNext(l));
    total += xpToNext(l);
    totalTo[l + 1] = total;
  }
  // Measured: a bot run that walked to every gem collected ~650 XP by 5:00. That should land in 16-20.
  expect(totalTo[16]).toBeLessThan(650);
  expect(totalTo[20]).toBeGreaterThan(650);
});

test('early levels are cheaper; from level 7 the curve is the original 4 per level', () => {
  expect(xpToNext(1)).toBe(2);
  let total = 0;
  for (let l = 1; l < 5; l++) total += xpToNext(l);
  expect(total).toBeLessThanOrEqual(24); // level 5 costs what level 4 used to (24 XP)
  for (let l = 7; l < 30; l++) expect(xpToNext(l)).toBe(4 + 4 * (l - 1));
  for (let l = 1; l < 7; l++) expect(xpToNext(l)).toBeLessThan(4 * l);
});
