import { expect, test } from 'bun:test';
import { nearest } from './targeting';
import { spawnPoint } from './spawner';
import { angleDiff, inSector } from './geometry';

test('nearest picks the closest active target in range', () => {
  const items = [
    { id: 'far', x: 300, y: 0, active: true },
    { id: 'close-inactive', x: 10, y: 0, active: false },
    { id: 'close', x: 0, y: -50, active: true },
  ];
  expect(nearest(0, 0, items, 1000)?.id).toBe('close');
});

test('nearest returns null when nothing is in range', () => {
  expect(nearest(0, 0, [{ x: 500, y: 0, active: true }], 460)).toBeNull();
  expect(nearest(0, 0, [], 460)).toBeNull();
});

test('spawn points are always outside the camera view', () => {
  const W = 1280;
  const H = 720;
  for (let i = 0; i < 360; i++) {
    const p = spawnPoint(1000, -500, W, H, (i * Math.PI) / 180, 40);
    const inside = Math.abs(p.x - 1000) < W / 2 && Math.abs(p.y + 500) < H / 2;
    expect(inside).toBe(false);
  }
});

test('Arc Slash sector: hits in front, misses behind, respects reach', () => {
  const arc = (140 * Math.PI) / 180;
  expect(inSector(0, 0, 0, arc, 100, 80, 0, 11)).toBe(true); // straight ahead
  expect(inSector(0, 0, 0, arc, 100, -80, 0, 11)).toBe(false); // behind
  expect(inSector(0, 0, 0, arc, 100, 0, 80, 11)).toBe(false); // 90° off, outside the 70° half-arc
  expect(inSector(0, 0, 0, arc, 100, 110, 0, 11)).toBe(true); // just past reach, but its body overlaps
  expect(inSector(0, 0, 0, arc, 100, 115, 0, 11)).toBe(false); // out of reach
  expect(inSector(0, 0, 0, arc, 100, 5, -5, 11)).toBe(true); // on top of the player
  expect(inSector(0, 0, Math.PI, arc, 100, -80, 0, 11)).toBe(true); // facing left
  expect(inSector(0, 0, -Math.PI / 2, arc, 100, 0, -80, 11)).toBe(true); // facing up
});

test('angleDiff wraps across ±PI', () => {
  expect(angleDiff(Math.PI - 0.1, -Math.PI + 0.1)).toBeCloseTo(-0.2, 10);
  expect(angleDiff(0.1, -0.1)).toBeCloseTo(0.2, 10);
});
