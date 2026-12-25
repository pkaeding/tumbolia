/** All sound is made here, live. Nothing is made before the visitor has touched the page. */
export interface Note { midi: number; beats: number }
export const hertz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

export class Sound {
  private ctx: AudioContext | null = null;
  private out: GainNode | null = null;
  private wet: ConvolverNode | null = null;
  private _on = true;
  /** Called from a gesture. */
  wake() {
    if (!this.ctx) {
      const ctx = this.ctx = new AudioContext(), squash = ctx.createDynamicsCompressor();
      this.out = ctx.createGain(); this.out.gain.value = this._on ? 0.7 : 0;
      this.out.connect(squash).connect(ctx.destination);
      const n = ctx.sampleRate * 2.2, b = ctx.createBuffer(2, n, ctx.sampleRate);
      for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3.2; }
      this.wet = ctx.createConvolver(); this.wet.buffer = b;
      const g = ctx.createGain(); g.gain.value = 0.22; this.wet.connect(g).connect(this.out);
    }
    void this.ctx.resume();
  }
  get on() { return this._on; }
  set on(v: boolean) { this._on = v; if (this.ctx && this.out) this.out.gain.setTargetAtTime(v ? 0.7 : 0, this.ctx.currentTime, 0.05); }
  /** Seconds on the audio clock. Falls back to the page's clock while there is no sound. */
  get now() { return this.ctx?.state === 'running' ? this.ctx.currentTime : performance.now() / 1000; }
  get ready() { return this.ctx?.state === 'running'; }
  /** For chambers with an instrument of their own: connect to `to`. Null before the first gesture. */
  get desk(): { ctx: AudioContext; to: AudioNode; hall: AudioNode } | null { return this.ctx && this.out && this.wet ? { ctx: this.ctx, to: this.out, hall: this.wet } : null; }

  /** A plucked string, like a harpsichord. `when` is on the `now` clock. */
  pluck(midi: number, when = this.now, length = 0.9, level = 0.22, pan = 0) {
    const d = this.desk; if (!d || !this.ready || !this._on) return;
    const { ctx } = d, t = Math.max(when, ctx.currentTime), f = hertz(midi), g = ctx.createGain(), p = ctx.createStereoPanner(), cut = ctx.createBiquadFilter();
    p.pan.value = pan; cut.type = 'lowpass'; cut.frequency.setValueAtTime(Math.min(12000, f * 14), t); cut.frequency.exponentialRampToValueAtTime(Math.max(200, f * 2.2), t + length);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(level, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0008, t + length);
    for (const [kind, ratio, amount] of [['sawtooth', 1, 0.6], ['square', 2.002, 0.18], ['triangle', 1, 0.5]] as const) {
      const o = ctx.createOscillator(), a = ctx.createGain(); o.type = kind; o.frequency.value = f * ratio; a.gain.value = amount;
      o.connect(a).connect(cut); o.start(t); o.stop(t + length + 0.05);
    }
    cut.connect(g).connect(p); p.connect(d.to); p.connect(d.hall);
  }
  /** Sine tones together, each with its own level: organ stops, bells, Shepard tones. */
  blend(parts: { hertz: number; level: number }[], when = this.now, length = 0.5, level = 0.25) {
    const d = this.desk; if (!d || !this.ready || !this._on) return;
    const { ctx } = d, t = Math.max(when, ctx.currentTime), g = ctx.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(level, t + 0.02); g.gain.setValueAtTime(level, t + length * 0.6); g.gain.linearRampToValueAtTime(0, t + length);
    for (const p of parts) if (p.level > 0.001 && p.hertz < 16000) {
      const o = ctx.createOscillator(), a = ctx.createGain(); o.frequency.value = p.hertz; a.gain.value = p.level;
      o.connect(a).connect(g); o.start(t); o.stop(t + length + 0.05);
    }
    g.connect(d.to); g.connect(d.hall);
  }
  /** A small dry knock. */
  tick(level = 0.12, pitch = 1400) {
    const d = this.desk; if (!d || !this.ready || !this._on) return;
    const { ctx } = d, t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(pitch, t); o.frequency.exponentialRampToValueAtTime(pitch / 4, t + 0.04);
    g.gain.setValueAtTime(level, t); g.gain.exponentialRampToValueAtTime(0.0005, t + 0.07); o.connect(g).connect(d.to); o.start(t); o.stop(t + 0.08);
  }
}
