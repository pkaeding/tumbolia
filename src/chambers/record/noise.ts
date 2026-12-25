import type { Sound } from '../../audio/sound';
/** The record's one tone, with overtones so that small speakers can carry it. Its level never passes 0.12. */
export function drone(sound: Sound, hz: number) {
  const d = sound.desk; if (!d || !sound.ready || !sound.on) return null;
  const { ctx } = d, out = ctx.createGain(), cut = ctx.createBiquadFilter(); out.gain.value = 0; cut.type = 'lowpass'; cut.frequency.value = 500;
  const oscs = ([[1, 0.6], [2, 0.4], [3, 0.25], [4, 0.2], [6, 0.1]] as const).map(([k, a]) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.value = hz * k * (1 + k * 0.0006); g.gain.value = a; o.connect(g).connect(cut); o.start(); return o; });
  const wob = ctx.createOscillator(), deep = ctx.createGain(); wob.frequency.value = 7; deep.gain.value = 0; wob.connect(deep).connect(out.gain); wob.start(); oscs.push(wob);
  cut.connect(out); out.connect(d.to); out.connect(d.hall);
  return {
    level(x: number) { const v = 0.015 + 0.075 * Math.min(1, x); out.gain.setTargetAtTime(v, ctx.currentTime, 0.08); deep.gain.setTargetAtTime(v * 0.45 * Math.min(1, x), ctx.currentTime, 0.08); cut.frequency.setTargetAtTime(400 + 2600 * Math.min(1, x), ctx.currentTime, 0.1); },
    stop(after = 0.05) { out.gain.cancelScheduledValues(ctx.currentTime); deep.gain.setTargetAtTime(0, ctx.currentTime, 0.02); out.gain.setTargetAtTime(0, ctx.currentTime, after); for (const o of oscs) o.stop(ctx.currentTime + after * 8 + 0.1); },
  };
}
/** Wood, then a great deal of glass. */
export function crash(sound: Sound) {
  const d = sound.desk; if (!d || !sound.ready || !sound.on) return; const { ctx } = d, t0 = ctx.currentTime;
  const n = ctx.sampleRate, b = ctx.createBuffer(1, n, n), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 4;
  for (const [f, q, l] of [[190, 0.8, 0.34], [2600, 0.5, 0.16]] as const) { const s = ctx.createBufferSource(), c = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = b; c.type = 'bandpass'; c.frequency.value = f; c.Q.value = q; g.gain.value = l; s.connect(c).connect(g); g.connect(d.to); g.connect(d.hall); s.start(t0); }
  for (let i = 0; i < 34; i++) {
    const t = t0 + 0.01 + Math.random() ** 2 * 1.9, f = 1900 + Math.random() * 5200, o = ctx.createOscillator(), g = ctx.createGain(), p = ctx.createStereoPanner(), long = 0.12 + Math.random() * 0.5; o.frequency.value = f; p.pan.value = Math.random() * 1.8 - 0.9;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.028, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0004, t + long); o.connect(g).connect(p); p.connect(d.to); p.connect(d.hall); o.start(t); o.stop(t + long + 0.02);
  }
}
