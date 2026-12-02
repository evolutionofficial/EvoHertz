// Phase between two input channels (L = channel 1, R = channel 2), per frequency.
// One complex FFT carries both channels (L in the real part, R in the imaginary part). The cross spectrum Sxy = X·conj(Y) and the two power spectra
// are averaged over time (about `tau` seconds); from them:
//   phase     = angle of Sxy, in degrees = phase of L minus phase of R (0 = in phase, ±180 = opposite polarity; positive = R arrives later)
//   coherence = |Sxy|² / (Sxx·Syy), 0..1: how much of R is a steady copy of L at that frequency (the phase can be trusted where it is high)
// Also: the broadband correlation (−1..+1) and the delay of R behind L (GCC-PHAT, in ms).
import { fft } from './fft.js';

export function createPhase(opts = {}) {
  const N = opts.win || 8192, half = N / 2, rows = opts.rows || 256, lo = opts.lo || 20, hi = opts.hi || 20000, tau = opts.tau || 1;
  const win = new Float64Array(N);
  for (let i = 0; i < N; i++) win[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (N - 1));
  const re = new Float64Array(N), im = new Float64Array(N);
  const sxx = new Float64Array(half + 1), syy = new Float64Array(half + 1), sxr = new Float64Array(half + 1), sxi = new Float64Array(half + 1);
  const phase = new Float64Array(rows), coh = new Float64Array(rows);
  let cll = 0, crr = 0, clr = 0, seeded = false, delay = NaN, pushes = 0, sr0 = 0, edges = null;

  const reset = () => {
    sxx.fill(0); syy.fill(0); sxr.fill(0); sxi.fill(0); phase.fill(0); coh.fill(0);
    cll = crr = clr = 0; seeded = false; delay = NaN; pushes = 0;
  };
  const makeEdges = (sr) => {                               // FFT bins covered by each log-spaced row
    const e = [], k = (f) => f * N / sr;
    for (let i = 0; i < rows; i++) {
      const f0 = lo * Math.pow(hi / lo, i / rows), f1 = lo * Math.pow(hi / lo, (i + 1) / rows);
      let a = Math.floor(k(f0) + 0.5), b = Math.ceil(k(f1) - 0.5);
      if (b < a) b = a;
      a = Math.max(1, Math.min(half - 1, a)); b = Math.max(a, Math.min(half - 1, b));
      e.push([a, b]);
    }
    return e;
  };

  function push(l, r, sr, dt = 40) {
    if (sr !== sr0) { sr0 = sr; edges = makeEdges(sr); reset(); }
    const off = Math.min(l.length, r.length) - N;
    if (off < 0) return null;
    let ll = 0, rr = 0, lr = 0;
    for (let i = 0; i < N; i++) {
      const a = l[off + i], b = r[off + i];
      ll += a * a; rr += b * b; lr += a * b;
      re[i] = a * win[i]; im[i] = b * win[i];
    }
    const al = seeded ? 1 - Math.exp(-dt / 1000 / tau) : 1;
    seeded = true;
    cll += (ll - cll) * al; crr += (rr - crr) * al; clr += (lr - clr) * al;
    fft(re, im, false);
    for (let k = 0; k <= half; k++) {
      const k2 = (N - k) % N, zr = re[k], zi = im[k], wr = re[k2], wi = im[k2];
      const xr = (zr + wr) / 2, xi = (zi - wi) / 2, yr = (zi + wi) / 2, yi = -(zr - wr) / 2;
      sxx[k] += (xr * xr + xi * xi - sxx[k]) * al;
      syy[k] += (yr * yr + yi * yi - syy[k]) * al;
      sxr[k] += ((xr * yr + xi * yi) - sxr[k]) * al;
      sxi[k] += ((xi * yr - xr * yi) - sxi[k]) * al;
    }
    for (let i = 0; i < rows; i++) {
      const [a, b] = edges[i];
      let pr = 0, pi = 0, cs = 0, ws = 0;
      for (let k = a; k <= b; k++) {
        const pw = sxx[k] * syy[k], m2 = sxr[k] * sxr[k] + sxi[k] * sxi[k], w = sxx[k] + syy[k];
        pr += sxr[k]; pi += sxi[k];
        cs += (pw > 1e-24 ? Math.min(1, m2 / pw) : 0) * w; ws += w;
      }
      phase[i] = ws > 1e-14 ? Math.atan2(pi, pr) * 180 / Math.PI : 0;
      coh[i] = ws > 1e-14 ? cs / ws : 0;
    }
    const corr = cll > 1e-14 && crr > 1e-14 ? clr / Math.sqrt(cll * crr) : 0;
    if (++pushes % 4 === 0) delay = estimateDelay(sr, corr);
    // this block only (no averaging): both channels above about -80 dBFS mean power; correlation 0 when either is silent
    const live = ll / N >= 1e-8 && rr / N >= 1e-8;
    const corrNow = live ? Math.max(-1, Math.min(1, lr / Math.sqrt(ll * rr))) : 0;
    return {
      phase, coh, corr: Math.max(-1, Math.min(1, corr)), corrNow, live, delayMs: delay,
      lDb: cll > 1e-14 ? 10 * Math.log10(cll / N) : -200, rDb: crr > 1e-14 ? 10 * Math.log10(crr / N) : -200,
    };
  }

  // time delay of R behind L: the peak of the phase-transform cross-correlation (looks only at the phase, so loud bass does not decide), 50 Hz to 8 kHz
  function estimateDelay(sr, corr) {
    const k0 = Math.max(1, Math.round(50 * N / sr)), k1 = Math.min(half - 1, Math.round(8000 * N / sr));
    re.fill(0); im.fill(0);
    let tot = 0;
    for (let k = k0; k <= k1; k++) {
      const m = Math.hypot(sxr[k], sxi[k]);
      if (m < 1e-18) continue;
      const cr = sxr[k] / m, ci = sxi[k] / m;
      re[k] = cr; im[k] = ci; re[N - k] = cr; im[N - k] = -ci; tot++;
    }
    if (tot < 8) return NaN;
    fft(re, im, true);
    const maxLag = Math.min(Math.floor(0.02 * sr), half - 2);   // ±20 ms
    let best = 0, bi = 0;
    for (let n = -maxLag; n <= maxLag; n++) { const v = re[(n + N) % N]; if (v > best) { best = v; bi = n; } }
    if (best < 0.12 * tot) return NaN;                          // no clear peak: the channels are not copies of each other
    const y0 = re[(bi - 1 + N) % N], y1 = re[(bi + N) % N], y2 = re[(bi + 1 + N) % N], den = y0 - 2 * y1 + y2;
    const frac = Math.abs(den) > 1e-12 ? 0.5 * (y0 - y2) / den : 0;
    return -(bi + Math.max(-0.5, Math.min(0.5, frac))) / sr * 1000;   // the peak of IFFT(X·conj(Y)) sits at minus the delay
  }

  return { push, reset, rows, size: N };
}
