// Center-zero correlation meter: a fast bar that follows the value, a soft feather over the range the bar recently swept,
// and two peak-hold caps (the most negative and the most positive value reached; each holds, then glides back to the bar).
// step(target, dtMs) moves everything toward target (−1..+1); reset() puts everything back at the center.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function createCorrMeter(opts = {}) {
  const attack = opts.attack ?? 0.06, feather = opts.feather ?? 1.2, hold = opts.hold ?? 1.5, fall = opts.fall ?? 0.8;   // seconds, seconds, seconds, units/s
  let bar = 0, fLo = 0, fHi = 0, cLo = 0, cHi = 0, tLo = 0, tHi = 0;

  const state = () => ({ bar, featherLo: fLo, featherHi: fHi, capLo: cLo, capHi: cHi });
  const reset = () => { bar = fLo = fHi = cLo = cHi = tLo = tHi = 0; };

  function step(target, dtMs) {
    const t = Number.isNaN(+target) ? 0 : clamp(+target, -1, 1);
    const dt = Math.min(0.25, Math.max(0, Number(dtMs) || 0) / 1000);
    bar += (t - bar) * (1 - Math.exp(-dt / attack));
    const kf = 1 - Math.exp(-dt / feather);
    fHi = Math.max(bar, fHi + (bar - fHi) * kf);
    fLo = Math.min(bar, fLo + (bar - fLo) * kf);
    if (bar >= cHi) { cHi = bar; tHi = hold; } else if (tHi > 0) tHi -= dt; else cHi = Math.max(bar, cHi - fall * dt);
    if (bar <= cLo) { cLo = bar; tLo = hold; } else if (tLo > 0) tLo -= dt; else cLo = Math.min(bar, cLo + fall * dt);
    cHi = Math.max(cHi, fHi); cLo = Math.min(cLo, fLo);   // caps never sit inside the feather
    return state();
  }

  return { step, reset, state };
}
