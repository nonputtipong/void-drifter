import { expect, test } from 'bun:test';
import { ENEMIES } from '../data/enemies';
import { EVENTS, WAVES } from '../data/waves';
import { eventsBetween, hpScaleAt, phaseAt, pickKind } from './waves';

test('the timeline follows the design: drifters, then swarmers, brutes, spitters, then thinned out', () => {
  expect(Object.keys(phaseAt(0).mix)).toEqual(['drifter']);
  expect(phaseAt(44.9).at).toBe(0);
  expect(phaseAt(45).mix.swarmer).toBeGreaterThan(0);
  expect(phaseAt(100).mix.brute).toBeGreaterThan(0);
  expect(phaseAt(200).mix.spitter).toBeGreaterThan(0);
  expect(phaseAt(280).intervalMs).toBeGreaterThan(phaseAt(200).intervalMs); // fewer spawns during the final boss
  expect(phaseAt(9999)).toBe(WAVES[WAVES.length - 1]);
});

test('spawns speed up until the final-boss phase', () => {
  for (let i = 1; i < WAVES.length - 1; i++) expect(WAVES[i].intervalMs).toBeLessThan(WAVES[i - 1].intervalMs);
});

test('events fire once each, in order, at 2:30, 3:30 and 4:30', () => {
  expect(EVENTS.map((e) => [e.at, e.kind])).toEqual([
    [150, 'warden'],
    [210, 'swarm'],
    [270, 'voidHeart'],
  ]);
  // Walk the clock in uneven frame steps and collect what fires.
  const fired: string[] = [];
  let t = 0;
  for (const step of [0.016, 0.05, 0.3]) {
    for (; t < 400; t += step) fired.push(...eventsBetween(t, t + step).map((e) => e.kind));
    t = 0;
    expect(fired).toEqual(['warden', 'swarm', 'voidHeart']);
    fired.length = 0;
  }
});

test('enemy HP grows 60% over 5 minutes, then holds', () => {
  expect(hpScaleAt(0)).toBe(1);
  expect(hpScaleAt(150)).toBeCloseTo(1.3, 10);
  expect(hpScaleAt(300)).toBeCloseTo(1.6, 10);
  expect(hpScaleAt(600)).toBeCloseTo(1.6, 10);
});

test('pickKind follows the weights and can return every kind in the mix', () => {
  let s = 1;
  const rand = () => ((s = (s * 48271) % 2147483647) / 2147483647);
  const counts: Record<string, number> = {};
  for (let i = 0; i < 6000; i++) {
    const k = pickKind({ drifter: 3, swarmer: 2, brute: 1 }, rand);
    counts[k] = (counts[k] ?? 0) + 1;
  }
  expect(counts.drifter / 6000).toBeCloseTo(0.5, 1);
  expect(counts.swarmer / 6000).toBeCloseTo(1 / 3, 1);
  expect(counts.brute / 6000).toBeCloseTo(1 / 6, 1);
});

test('only bosses are knockback-immune and boss-flagged', () => {
  for (const [kind, e] of Object.entries(ENEMIES)) {
    expect(e.boss).toBe(kind === 'warden' || kind === 'voidHeart');
    if (!e.boss) expect(e.knockback).toBeGreaterThan(0);
  }
});
