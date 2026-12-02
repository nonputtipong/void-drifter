import { expect, test } from 'bun:test';
import { MAX_RANK, META_IDS, RANK_PRICES } from '../data/meta';
import { buyRank, metaBonus, nextPrice, noRanks } from './meta';
import { parseSave } from './save';
import { computeStats, describeUpgrade, startingLevels } from './upgrades';
import { PLAYER_SPEED } from '../config';

test('prices rise every rank, and a maxed stat has no price', () => {
  for (let i = 1; i < RANK_PRICES.length; i++) expect(RANK_PRICES[i]).toBeGreaterThan(RANK_PRICES[i - 1]);
  expect(nextPrice(0)).toBe(RANK_PRICES[0]);
  expect(nextPrice(MAX_RANK)).toBeNull();
});

test('buying spends coins and adds one rank; too poor or maxed buys nothing', () => {
  const r = noRanks();
  expect(buyRank(RANK_PRICES[0] - 1, r, 'damage')).toBeNull();
  const bought = buyRank(100, r, 'damage')!;
  expect(bought.coins).toBe(100 - RANK_PRICES[0]);
  expect(bought.ranks.damage).toBe(1);
  expect(r.damage).toBe(0); // original untouched
  expect(buyRank(1e6, { ...r, damage: MAX_RANK }, 'damage')).toBeNull();
});

test('a fresh or broken save starts at zero; stored values are clamped', () => {
  for (const raw of [null, '', 'not json', '42', 'null', '[]', '{"coins":"lots"}']) {
    expect(parseSave(raw)).toEqual({ coins: 0, ranks: noRanks(), muted: false });
  }
  const s = parseSave('{"coins":123.9,"ranks":{"damage":3,"maxHp":99,"xpGain":-2,"bogus":5},"muted":true}');
  expect(s.coins).toBe(123);
  expect(s.ranks).toEqual({ ...noRanks(), damage: 3, maxHp: MAX_RANK });
  expect(s.muted).toBe(true);
  expect(parseSave(JSON.stringify(s))).toEqual(s); // round-trips
});

test('shop bonuses stack with run passives in stats and card text', () => {
  const lv = startingLevels();
  const bonus = metaBonus({ ...noRanks(), damage: 2, moveSpeed: 5, pickupRadius: 1 });
  expect(bonus.damage).toBeCloseTo(0.1, 10);
  const base = computeStats(lv);
  const boosted = computeStats({ ...lv, thrusters: 1 }, bonus);
  expect(boosted.moveSpeed).toBeCloseTo(PLAYER_SPEED * (1 + 0.08 + 0.2), 10);
  expect(boosted.pickupRadius).toBeCloseTo(base.pickupRadius * 1.1, 10);
  expect(boosted.plasmaBolt!.damage).toBe(11); // 10 × 1.1
  // Plasma Bolt Lv 1 → 2 is 10 → 15 base; with +10% that's 11 → 17 (rounded), so the card says +6.
  expect(describeUpgrade('plasmaBolt', lv, bonus).effect).toBe('+6 damage');
  for (const id of META_IDS) expect(metaBonus(noRanks())[id]).toBe(0);
});
