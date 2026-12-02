import { describe, it, expect } from 'vitest';
import { createPhase } from '../../src/core/phase.js';

const SR = 48000;
const noise = (n, seed = 1) => { let s = seed; const o = new Float32Array(n); for (let i = 0; i < n; i++) { s = (s * 1664525 + 1013904223) >>> 0; o[i] = (s / 4294967296 - 0.5) * 0.6; } return o; };
const run = (l, r, o = {}) => {
  const p = createPhase(o), N = p.size; let out = null;
  for (let end = N; end <= l.length; end += 1024) out = p.push(l.subarray(end - N, end), r.subarray(end - N, end), SR, 21);
  return out;
};
const rowOf = (f) => Math.round(256 * Math.log(f / 20) / Math.log(1000));

describe('phase between two channels', () => {
  const len = 8192 + 1024 * 80;
  const l = noise(len);

  it('identical channels: 0 degrees, full coherence, correlation 1, no delay', () => {
    const o = run(l, l);
    for (const f of [100, 1000, 5000]) { const i = rowOf(f); expect(Math.abs(o.phase[i])).toBeLessThan(3); expect(o.coh[i]).toBeGreaterThan(0.9); }
    expect(o.corr).toBeGreaterThan(0.99);
    expect(Math.abs(o.delayMs)).toBeLessThan(0.02);
  });

  it('inverted polarity: 180 degrees, correlation -1', () => {
    const r = l.map((v) => -v), o = run(l, r);
    for (const f of [200, 1000, 4000]) { const i = rowOf(f); expect(Math.abs(Math.abs(o.phase[i]) - 180)).toBeLessThan(4); expect(o.coh[i]).toBeGreaterThan(0.9); }
    expect(o.corr).toBeLessThan(-0.99);
  });

  it('R delayed by 5 samples: phase grows with frequency and the delay is found', () => {
    const d = 5, r = new Float32Array(len); for (let i = d; i < len; i++) r[i] = l[i - d];
    const o = run(l, r);
    for (const f of [300, 1000]) { const i = rowOf(f), want = 360 * f * d / SR; expect(Math.abs(o.phase[i] - want)).toBeLessThan(6); }
    expect(o.delayMs).toBeCloseTo(d / SR * 1000, 2);
  });

  it('R earlier than L gives a negative delay', () => {
    const d = 12, r = new Float32Array(len); for (let i = 0; i < len - d; i++) r[i] = l[i + d];
    expect(run(l, r).delayMs).toBeCloseTo(-d / SR * 1000, 2);
  });

  it('unrelated channels: low coherence, no clear delay', () => {
    const o = run(l, noise(len, 99));
    let m = 0; for (let i = 20; i < 230; i++) m += o.coh[i]; m /= 210;
    expect(m).toBeLessThan(0.4);
    expect(Math.abs(o.corr)).toBeLessThan(0.1);
  });
});

describe('instantaneous correlation (the current block only)', () => {
  const len = 8192 + 1024 * 80;
  const l = noise(len);

  it('identical channels: corrNow > 0.99, live', () => {
    const o = run(l, l);
    expect(o.corrNow).toBeGreaterThan(0.99);
    expect(o.live).toBe(true);
  });

  it('inverted channels: corrNow < -0.99', () => {
    expect(run(l, l.map((v) => -v)).corrNow).toBeLessThan(-0.99);
  });

  it('one channel silent: not live, corrNow exactly 0', () => {
    const o = run(l, new Float32Array(len));
    expect(o.live).toBe(false);
    expect(o.corrNow).toBe(0);
  });
});
