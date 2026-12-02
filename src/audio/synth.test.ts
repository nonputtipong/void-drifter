import { expect, test } from 'bun:test';
import { SFX, renderSfx } from './synth';

for (const key of Object.values(SFX)) {
  test(`${key} renders a clean, bounded, click-free buffer`, () => {
    const sr = 48000;
    const data = renderSfx(key, sr);
    expect(data.length).toBeGreaterThan(sr * 0.02);
    expect(data.length).toBeLessThan(sr * 1.2); // catches accidentally huge buffers

    let peak = 0;
    for (const s of data) {
      expect(Number.isFinite(s)).toBe(true);
      peak = Math.max(peak, Math.abs(s));
    }
    expect(peak).toBeGreaterThan(0.2); // audible
    expect(peak).toBeLessThanOrEqual(1); // no clipping
    expect(Math.abs(data[0])).toBeLessThan(0.01); // fades in
    expect(Math.abs(data[data.length - 1])).toBeLessThan(0.01); // fades out
  });
}

test('rendering is deterministic', () => {
  expect(renderSfx(SFX.death, 44100)).toEqual(renderSfx(SFX.death, 44100));
});
