import { expect, test } from 'bun:test';
import { moveVector, seekVector } from './movement';

test('no keys or opposite keys means no movement', () => {
  expect(moveVector(false, false, false, false)).toEqual({ x: 0, y: 0 });
  expect(moveVector(true, true, true, true)).toEqual({ x: 0, y: 0 });
});

test('cardinal directions are unit length', () => {
  expect(moveVector(false, true, false, false)).toEqual({ x: 1, y: 0 });
  expect(moveVector(true, false, false, false)).toEqual({ x: -1, y: 0 });
  expect(moveVector(false, false, true, false)).toEqual({ x: 0, y: -1 });
  expect(moveVector(false, false, false, true)).toEqual({ x: 0, y: 1 });
});

test('diagonals are unit length, not faster', () => {
  const v = moveVector(true, false, true, false);
  expect(Math.hypot(v.x, v.y)).toBeCloseTo(1, 10);
  expect(v.x).toBeLessThan(0);
  expect(v.y).toBeLessThan(0);
});

test('seek points at the target with unit length', () => {
  const v = seekVector(0, 0, 300, -400, 3.3);
  expect(v.arrived).toBe(false);
  expect(Math.hypot(v.x, v.y)).toBeCloseTo(1, 10);
  expect(v.x).toBeCloseTo(0.6, 10);
  expect(v.y).toBeCloseTo(-0.8, 10);
});

test('seek arrives within one step (caller snaps, no overshoot)', () => {
  expect(seekVector(0, 0, 3, 0, 3.3)).toEqual({ x: 0, y: 0, arrived: true });
  expect(seekVector(5, 5, 5, 5, 3.3).arrived).toBe(true);
  expect(seekVector(0, 0, 3.4, 0, 3.3).arrived).toBe(false);
});

test('stepping toward a target converges without passing it', () => {
  const step = 200 / 60; // 200 px/s at 60 fps
  let x = 0;
  let y = 0;
  for (let i = 0; i < 1000; i++) {
    const v = seekVector(x, y, 137.5, 91.2, step);
    if (v.arrived) {
      x = 137.5;
      y = 91.2;
      break;
    }
    x += v.x * step;
    y += v.y * step;
    expect(x).toBeLessThanOrEqual(137.5);
    expect(y).toBeLessThanOrEqual(91.2);
  }
  expect([x, y]).toEqual([137.5, 91.2]);
});
