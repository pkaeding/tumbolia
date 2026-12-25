import { describe, expect, it } from 'vitest';
import { parse, run } from '../src/core/bloop';
import { contrary, coral, finish, flight, last, PATIENCE, READY, runnable, spots, sprout, TESTERS, undo, type Growth } from '../src/core/halting';
const g: Growth = { rise: 0.5, stride: 0.4, fade: 0.99, even: 0.15, odd: 0.3, heading: 0 };

describe('flights', () => {
  it('27 climbs to 9232 and takes 111 steps', () => expect(flight(27)).toMatchObject({ steps: 111, peak: 9232, arrived: true }));
  it('26 is home in 10', () => expect(flight(26).steps).toBe(10));
  it('knows the longest under 10,000', () => {
    const all = Array.from({ length: 9999 }, (_, i) => flight(i + 1)); expect(all.every((f) => f.arrived)).toBe(true);
    expect(all.reduce((a, b) => (b.steps > a.steps ? b : a))).toMatchObject({ start: 6171, steps: 261 });
  });
  it('hangs each number at the depth of its logarithm, and ends at the bell', () => {
    const f = flight(27), s = spots(f.path, g); expect(s).toHaveLength(112); expect(s[111]).toMatchObject({ x: 0, y: 0, z: 0 });
    s.forEach((p, i) => expect(p.z).toBeCloseTo(Math.log2(f.path[i]!) * 0.5)); expect(sprout(27, s[1]!, g)).toEqual(s[0]);
  });
  it('gives a number one spot, whichever flight reached it', () => {
    const c = coral(60, g); for (let n = 2; n <= 60; n++) { const p = flight(n).path, s = spots(p, g); p.slice(0, -1).forEach((m, i) => { expect(c.get(m)!.from).toEqual(s[i]); expect(c.get(m)!.next).toBe(p[i + 1]); }); }
    expect(c.get(2)!.flow).toBe(59);
  });
});
describe('ready programs', () => {
  const go = (id: string, inputs?: number[], budget = 400_000) => { const r = READY.find((x) => x.id === id)!, p = parse(r.source); return run(p, last(p).name, (inputs ?? r.inputs).map(BigInt), budget); };
  it('answer rightly', () => {
    expect(go('minus')).toMatchObject({ status: 'stopped', answer: 42n }); expect(go('prime')).toMatchObject({ answer: true }); expect(go('prime', [91])).toMatchObject({ answer: false });
    expect(go('wondrous')).toMatchObject({ status: 'stopped', answer: true });
  });
  it('keep going when they should', () => { expect(go('wondrous', [0])).toMatchObject({ status: 'still-running' }); expect(go('round')).toMatchObject({ status: 'still-running' }); expect(go('goldbach')).toMatchObject({ status: 'still-running' }); });
  it('the lonely number search does stop when shown one: 11 is not two primes', () => expect(run(parse(READY[3]!.source), 'PAIR?', [11n])).toMatchObject({ answer: false }));
  it('bounded ones are BlooP', () => expect(READY.filter((r) => parse(r.source).bounded).map((r) => r.id)).toEqual(['minus', 'prime']));
});
describe('the tester', () => {
  it('every tester is wrong about its own contrary program', () => { for (const t of TESTERS) { const u = undo(t); expect(u.said, t.id).not.toBe(u.did); } });
  it('the watcher gives up after its patience, though it is watching itself watch itself', () => expect(undo(TESTERS[0]!)).toEqual({ said: 'never', did: 'stops', steps: PATIENCE + 1 }));
  it('is sometimes right about ordinary programs', () => {
    const ask = (t: string, r: string) => finish(TESTERS.find((x) => x.id === t)!.ask(runnable(READY.find((x) => x.id === r)!)));
    expect(ask('patient', 'minus')).toBe('stops'); expect(ask('patient', 'round')).toBe('never'); expect(ask('patient', 'wondrous')).toBe('never'); expect(ask('reader', 'round')).toBe('never'); expect(ask('reader', 'wondrous')).toBe('never');
  });
  it('contrary does the opposite of any made-up tester', () => { const c = contrary({ id: 'x', label: '', about: '', * ask() { return 'never'; } }).start(); c.next(); expect(c.next().done).toBe(true); });
});
