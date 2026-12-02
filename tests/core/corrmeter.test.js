import { describe, it, expect } from 'vitest';
import { createCorrMeter } from '../../src/core/corrmeter.js';

const DT = 40;
const run = (m, target, ms) => { let s; for (let t = 0; t < ms; t += DT) s = m.step(target, DT); return s; };

describe('correlation meter', () => {
  it('starts at the center', () => {
    expect(createCorrMeter().state()).toEqual({ bar: 0, featherLo: 0, featherHi: 0, capLo: 0, capHi: 0 });
  });

  it('in phase (+1) then out of phase (-1): bar, feather and caps follow, the caps hold', () => {
    const m = createCorrMeter();
    let s = run(m, 1, 500);
    expect(s.bar).toBeGreaterThan(0.95);
    expect(s.capHi).toBeGreaterThan(0.95);
    expect(s.featherHi).toBeGreaterThan(0.95);
    expect(s.capLo).toBeGreaterThanOrEqual(0);   // no new low was reached, so it glides up from 0 toward the bar (0.8/s)
    expect(s.capLo).toBeLessThanOrEqual(s.bar);
    s = run(m, -1, 500);
    expect(s.bar).toBeLessThan(-0.95);
    expect(s.capLo).toBeLessThan(-0.95);
    expect(s.capHi).toBeGreaterThan(0.95);   // still held (0.5 s < 1.5 s hold)
  });

  it('the high cap glides back to the bar after the hold', () => {
    const m = createCorrMeter();
    run(m, 1, 500);
    run(m, -1, 500);
    const s = run(m, -1, 4000);   // the cap starts falling after the 1.5 s hold and needs about 2.5 s more to reach the bar
    expect(Math.abs(s.capHi - s.bar)).toBeLessThan(0.05);
  });

  it('silence (target 0): bar, feather and caps return to the center', () => {
    const m = createCorrMeter();
    run(m, 1, 500);
    run(m, -1, 3500);
    const s = run(m, 0, 5000);
    for (const k of ['bar', 'featherLo', 'featherHi', 'capLo', 'capHi']) expect(Math.abs(s[k])).toBeLessThan(0.02);
  });

  it('NaN target is treated as 0', () => {
    const m = createCorrMeter();
    run(m, 1, 500);
    const s = run(m, NaN, 5000);
    expect(Math.abs(s.bar)).toBeLessThan(0.02);
  });

  it('values stay in [-1, 1] and the invariants hold on every step (seeded random targets)', () => {
    const m = createCorrMeter();
    let seed = 7;
    const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    for (let i = 0; i < 2000; i++) {
      const target = rnd() * 3 - 1.5;   // deliberately outside [-1, 1] sometimes
      const dt = rnd() < 0.1 ? 300 : 40;
      const s = m.step(target, dt);
      for (const k of Object.keys(s)) expect(Math.abs(s[k])).toBeLessThanOrEqual(1);
      expect(s.capLo).toBeLessThanOrEqual(s.featherLo);
      expect(s.featherLo).toBeLessThanOrEqual(s.bar);
      expect(s.bar).toBeLessThanOrEqual(s.featherHi);
      expect(s.featherHi).toBeLessThanOrEqual(s.capHi);
    }
  });

  it('reset() returns everything to 0', () => {
    const m = createCorrMeter();
    run(m, 1, 500);
    m.reset();
    expect(m.state()).toEqual({ bar: 0, featherLo: 0, featherHi: 0, capLo: 0, capHi: 0 });
  });
});
