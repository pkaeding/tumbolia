/**
 * Players, and the records that break them.
 *
 * A player is a few parts, each a driven, damped oscillator:  x'' + (w/Q) x' + w² x = w² u(t),
 * where u is the groove, w = 2πf its own note, and Q how long it rings. Driven at its own note by a
 * groove of depth 1, a part comes to swing Q times as far as the groove. Past `limit` it breaks.
 * Simplified: the parts do not shake one another, and every number below is a round one.
 */
export type PartName = 'horn' | 'plate' | 'spring' | 'box' | 'arm';
export interface Design {
  /** Horn length in metres. */ horn: number;
  /** Thickness of the glass plate in millimetres. */ plate: number;
  /** Stiffness of the spring in newtons per millimetre. */ spring: number;
  /** Air in the box, in litres. */ box: number;
  /** 0 to 1. How much felt soaks up the tones the player shakes to, so that it does not really play them. */ felt: number;
}
export interface Player extends Design { /** It has a part that rebuilds the others. */ arm?: boolean }
export interface Part { name: PartName; hz: number; q: number; limit: number }
export const RANGE: Record<keyof Design, readonly [number, number]> = { horn: [0.4, 2.4], plate: [1, 6], spring: [2, 60], box: [10, 80], felt: [0, 1] };
export const SOUND = 343;
/** The note of the part that does the rebuilding. It is the same whatever is built. */
export const ARM_HZ = 392;

export function parts(p: Player): Part[] {
  const list: Part[] = [
    // A pipe closed at the narrow end: a quarter of a wave fits in it.
    { name: 'horn', hz: SOUND / (4 * p.horn), q: 16, limit: 9 },
    // A square of window glass, 30 cm across, held at its edges: E = 70 GPa, density 2500, Poisson 0.22.
    { name: 'plate', hz: (Math.PI * Math.sqrt(70e9 / (12 * 2500 * (1 - 0.22 ** 2))) * p.plate * 1e-3) / 0.3 ** 2, q: 40, limit: 15 },
    // 100 grams on a spring.
    { name: 'spring', hz: Math.sqrt((p.spring * 1000) / 0.1) / (2 * Math.PI), q: 20, limit: 9 },
    // A Helmholtz bottle: a hole of 50 square cm with a neck of 5 cm.
    { name: 'box', hz: (SOUND / (2 * Math.PI)) * Math.sqrt(0.005 / ((p.box / 1000) * 0.05)), q: 14, limit: 8 },
  ];
  if (p.arm) list.push({ name: 'arm', hz: ARM_HZ, q: 30, limit: 10 });
  return list;
}
/** How many times the groove's own swing a part ends up with. */
export const gain = (a: Part, hz: number) => { const r = hz / a.hz; return 1 / Math.hypot(1 - r * r, r / a.q); };
/** The share of a tone that gets past the felt: 1 is true playing. */
export const truth = (p: Player, hz: number) => 1 - p.felt * Math.max(...parts(p).map((a) => 1 / (1 + ((hz / a.hz - 1) / 0.15) ** 2)));
/** How near a tone at full depth brings the player to breaking. 1 and over breaks it. */
export const strain = (p: Player, hz: number) => truth(p, hz) * Math.max(...parts(p).map((a) => gain(a, hz) / a.limit));

export const LOW = 18, HIGH = 520;
/** Tones from LOW to HIGH, evenly spaced to the ear. */
export const sweep = (n: number) => Array.from({ length: n }, (_, i) => LOW * (HIGH / LOW) ** (i / (n - 1)));
/** The share of all records that a player plays truly, near enough: 9 parts in 10. */
export const repertoire = (p: Player) => { const s = sweep(600); return s.filter((hz) => truth(p, hz) >= 0.9).length / s.length; };

/** Whatever takes a record and becomes the player that will play it. An ordinary player takes no notice. */
export type Machine = (hz: number) => Player;
export const steady = (p: Player): Machine => () => p;
/** The escape artist: reads the record first, and turns into the design that minds it least. The arm that does this comes along. */
export function escapist(p: Design): Machine {
  const own: Player = { ...p, arm: true }, pick = (k: keyof Design, i: number) => RANGE[k][0] + (RANGE[k][1] - RANGE[k][0]) * i;
  const shapes: Player[] = [own];
  for (let i = 0; i < 81; i++) shapes.push({ ...own, horn: pick('horn', (i % 3) / 2), plate: pick('plate', (Math.floor(i / 3) % 3) / 2), spring: pick('spring', (Math.floor(i / 9) % 3) / 2), box: pick('box', (Math.floor(i / 27) % 3) / 2) });
  return (hz) => (strain(own, hz) < 0.6 ? own : shapes.reduce((a, b) => (strain(b, hz) < strain(a, hz) ? b : a)));
}

export interface Disc { hz: number; /** The part that minds it most. */ aim: PartName; /** 1 and over: it breaks what it was cut for. */ strain: number }
export const discFor = (p: Player, hz: number): Disc => ({ hz, strain: strain(p, hz), aim: parts(p).map((a) => [gain(a, hz) / a.limit, a.name] as const).sort((a, b) => b[0] - a[0])[0]![1] });
/** The Cutter. It is told nothing about parts: it tries tones on the machine and closes in on the one it minds most. */
export function cut(m: Machine, tries = 900): Disc {
  const s = sweep(tries), f = (hz: number) => strain(m(hz), hz), best = s.reduce((a, b) => (f(b) > f(a) ? b : a)), step = (HIGH / LOW) ** (1 / (tries - 1));
  let a = best / step, b = best * step;
  for (let i = 0; i < 40; i++) { const x = a + (b - a) * 0.382, y = a + (b - a) * 0.618; if (f(x) > f(y)) b = y; else a = x; }
  const hz = (a + b) / 2, sure = f(hz) >= f(best) ? hz : best; return discFor(m(sure), sure);
}
export const breaks = (m: Machine, d: { hz: number }) => strain(m(d.hz), d.hz) >= 1;

/** Seconds for a record's groove to deepen from nothing to 1. */
export const SWELL = 10;
export interface Playing {
  /** For each part, its swing over its limit, 60 times a second. */ frames: Record<string, number[]>;
  /** What broke, and when, if anything did. */ broke: { name: PartName; at: number } | null; seconds: number;
}
/** Plays a record for real: steps every part through time as the groove deepens. */
export function run(p: Player, hz: number, seconds = SWELL + 1.5): Playing {
  const list = parts(p), h = 1 / (Math.max(hz, ...list.map((a) => a.hz)) * 40), share = truth(p, hz), frames: Record<string, number[]> = {};
  let broke: Playing['broke'] = null;
  for (const a of list) {
    const w = 2 * Math.PI * a.hz, out: number[] = (frames[a.name] = []); let x = 0, v = 0, top = 0;
    const fade = Math.exp(-(h * w) / (2 * a.q));
    for (let t = 0, mark = 1; t < seconds; t += h) {
      const u = share * Math.min(1, t / SWELL) * Math.sin(2 * Math.PI * hz * t);
      v += h * (w * w * (u - x) - (w / a.q) * v); x += h * v; top = Math.max(top * fade, Math.abs(x));
      if (top >= a.limit && (!broke || t < broke.at)) broke = { name: a.name, at: t };
      if (t * 60 >= mark) { out.push(top / a.limit); mark++; }
      if (broke && t > broke.at + 0.05) break;
    }
  }
  return { frames, broke, seconds: broke ? broke.at : seconds };
}

/** Player n of an endless list of players: designs that never settle into a pattern. */
export function listed(n: number): Design {
  const f = (g: number, [a, b]: readonly [number, number]) => a + (b - a) * ((g * (n + 1)) % 1);
  return { horn: f(0.618034, RANGE.horn), plate: f(0.754878, RANGE.plate), spring: f(0.569840, RANGE.spring), box: f(0.819173, RANGE.box), felt: 0 };
}
/** Players down, records across. Record n is the one cut for player n. True where the player breaks. */
export function table(players: readonly Player[]): boolean[][] {
  const discs = players.map((p) => cut(steady(p), 400)); return players.map((p) => discs.map((d) => breaks(steady(p), d)));
}
/** The Cutter has a head on a spring too, and must shake at a tone to cut it. */
export const CUTTER: Player = { horn: 0.9, plate: 4.4, spring: 31, box: 24, felt: 0 };
