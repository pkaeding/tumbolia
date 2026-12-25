import { describe, expect, it } from 'vitest';
import { CASTES, Colony, DEEP, HILL, mask, NX, NZ, SIGN_NAMES, WIDE } from '../src/core/colony';
import ants from '../src/content/chambers/ants';

const run = (n: number, sign: Parameters<Colony['ask']>[0], steps = 300, seed = 3) => new Colony(n, seed, sign, true).run(steps);

describe('the colony as a simulation', () => {
  it('is the same every time for one seed, and different for another', () => {
    const a = run(400, 'eye'), b = run(400, 'eye'), c = run(400, 'eye', 300, 4);
    expect(a.x).toEqual(b.x); expect(a.heading).toEqual(b.heading); expect(a.trail).toEqual(b.trail); expect(a.x).not.toEqual(c.x);
  });
  it('has castes in about the right shares, adding up to everybody', () => {
    expect(CASTES.reduce((s, c) => s + c.share, 0)).toBeCloseTo(1);
    const c = new Colony(4000, 1); CASTES.forEach((k, i) => expect(c.caste.filter((x) => x === i).length / 4000).toBeCloseTo(k.share, 1));
  });
  it('keeps every ant on the sand and out of the mouth of the hill, whatever happens', () => {
    const c = run(1500, 'WHOLE', 100); c.rain(); c.run(200); c.scatter(3, 1, 4); c.scramble(true); c.run(200); c.scramble(false); c.ask('face'); c.run(200);
    for (let i = 0; i < c.count; i++) { expect(Math.abs(c.x[i]!)).toBeLessThan(WIDE / 2); expect(Math.abs(c.z[i]!)).toBeLessThan(DEEP / 2); expect(Math.hypot(c.x[i]!, c.z[i]!)).toBeGreaterThan(HILL - 1e-3); }
  });
  it('steers by local rules: far from an ant, nothing can matter to it at once', () => {
    const a = new Colony(1, 5, 'eye'), b = new Colony(1, 5, 'eye'); a.x[0] = b.x[0] = -20; a.z[0] = b.z[0] = 10;
    a.run(50); b.run(50); for (let i = 0; i < b.signal.length; i++) if (i % NX > NX / 2) b.signal[i] = 1; // the far half of the sand is drenched
    const before = a.x[0]; a.step(); b.step(); expect(a.x[0]).toBe(b.x[0]); expect(a.heading[0]).toBe(b.heading[0]); expect(a.x[0]).not.toBe(before);
  });
});

describe('the sign', () => {
  it('has seven, all inside the sand', () => { for (const s of SIGN_NAMES) { const m = mask(s); let edge = 0, n = 0; for (let c = 0; c < m.length; c++) { n += m[c]!; if (c % NX < 8 || c % NX >= NX - 8 || c < NX * 8 || c >= NX * (NZ - 8)) edge += m[c]!; } expect(n).toBeGreaterThan(300); expect(edge).toBe(0); } });
  it.each(SIGN_NAMES)('%s can be read, and stays readable', (s) => { const c = run(2500, s, 600); expect(c.read().sign).toBe(s); expect(c.likeness(s)).toBeGreaterThan(0.9); });
  it('comes out of no order at all', () => {
    const c = new Colony(2500, 8, 'WHOLE'); expect(c.read().sign).toBeNull(); expect(c.likeness('WHOLE')).toBeLessThan(0.2);
    c.run(900); expect(c.read().sign).toBe('WHOLE');
  });
  it('changes when the colony is asked something else', () => { const c = run(2500, 'eye'); c.ask('NOW'); c.run(700); expect(c.read().sign).toBe('NOW'); });
  it('survives losing a third of the ants', () => { const c = run(2400, 'YOU'), was = c.likeness('YOU'); c.remove(800); expect(c.living).toBe(1600); c.run(300); expect(c.read().sign).toBe('YOU'); expect(c.likeness('YOU')).toBeGreaterThan(was - 0.05); });
  it('is still there with 80 ants and not with 10', () => { expect(run(80, 'eye').read().sign).toBe('eye'); expect(run(10, 'eye').read().sign).toBeNull(); });
  it('is lost when the smells are shuffled, though every ant lives, and comes back after', () => {
    const c = run(2400, 'eye'); c.scramble(true); c.run(500); expect(c.living).toBe(2400); expect(c.read().sign).toBeNull(); expect(c.likeness('eye')).toBeLessThan(0.45);
    c.scramble(false); c.run(700); expect(c.read().sign).toBe('eye');
  });
  it('heals after rain and after a finger', () => {
    const c = run(2400, 'WHOLE'); c.rain(); c.run(45); expect(c.likeness('WHOLE')).toBeLessThan(0.75); c.run(600); expect(c.read().sign).toBe('WHOLE');
    const was = c.likeness('WHOLE'); expect(c.scatter(-6, 0, 4)).toBeGreaterThan(100); c.run(20); expect(c.likeness('WHOLE')).toBeLessThan(was - 0.05); c.run(500); expect(c.likeness('WHOLE')).toBeGreaterThan(was - 0.04);
  });
  it('is only in the crowd: no ant stays put in it', () => {
    const c = run(1000, 'eye'), x = c.x.slice(), z = c.z.slice(); c.run(900);
    let far = 0; for (let i = 0; i < c.count; i++) if (Math.hypot(c.x[i]! - x[i]!, c.z[i]! - z[i]!) > 2) far++;
    expect(far / c.count).toBeGreaterThan(0.6); expect(c.read().sign).toBe('eye');
  });
  it('falls into separate shapes that can be found from the ants alone', () => { const s = run(2500, 'NOW').shapes(); expect(s.count).toBe(3); });
});

it('the dialogue: read down the first words of the ants', () => {
  const first = ants.dialogue.lines.filter((l) => /ant$/i.test(l.who)).map((l) => l.says.split(/[^A-Za-z]/)[0]!.toLowerCase()).join(' ');
  expect(first).toBe('we are one nobody is in charge you are talking to me');
});
