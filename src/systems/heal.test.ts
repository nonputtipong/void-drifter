import { expect, test } from 'bun:test';
import { ENEMIES } from '../data/enemies';
import { MED_HEAL_FRACTION, healedHp } from './heal';

test('a medkit heals a share of max HP and never past max', () => {
  expect(healedHp(40, 100)).toBe(40 + 100 * MED_HEAL_FRACTION);
  expect(healedHp(90, 100)).toBe(100);
  expect(healedHp(100, 100)).toBe(100);
  expect(healedHp(10, 100, 2)).toBe(10 + 2 * 100 * MED_HEAL_FRACTION);
});

test('Hull Plating (a bigger max HP) makes each medkit heal more', () => {
  expect(healedHp(0, 150) - healedHp(0, 100)).toBeGreaterThan(0);
  expect(healedHp(0, 150)).toBe(Math.round(150 * MED_HEAL_FRACTION));
});

test('tougher enemies drop meds more often; the Warden always does', () => {
  const c = (k: keyof typeof ENEMIES) => ENEMIES[k].medChance;
  expect(c('brute')).toBeGreaterThan(c('spitter'));
  expect(c('spitter')).toBeGreaterThan(c('drifter'));
  expect(c('drifter')).toBeGreaterThan(c('swarmer'));
  expect(c('warden')).toBe(1);
});
