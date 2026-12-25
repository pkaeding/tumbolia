import { describe, expect, it } from 'vitest';
import * as C from '../src/core/crab';
describe('the crab canon', () => {
  it('names pitches', () => { expect(C.midi('C4')).toBe(60); expect(C.midi('Bb3')).toBe(58); expect(C.midi('F#4')).toBe(66); expect(C.hertz(69)).toBe(440); expect(() => C.midi('H4')).toThrow(); });
  it('fills eighteen bars, one note at a time, with one rest', () => {
    C.FORWARD.forEach((n, i) => { const next = C.FORWARD[i + 1]; if (next) expect(next.at).toBeGreaterThanOrEqual(n.at + n.long); });
    const end = C.FORWARD.at(-1)!; expect(end.at + end.long).toBe(C.LENGTH);
    expect(C.FORWARD.reduce((a, n) => a + n.long, 0)).toBe(C.LENGTH - 2);
    expect(C.sounding(C.FORWARD, 20)).toBeNull();
  });
  it('opens with the royal theme', () => expect(C.FORWARD.slice(0, 5).map(n => n.name)).toEqual(['C4', 'Eb4', 'G4', 'Ab4', 'B3']));
  it('the second voice is the first, backwards', () => {
    expect(C.BACKWARD.map(n => n.pitch)).toEqual(C.FORWARD.map(n => n.pitch).reverse());
    expect(C.reversed(C.BACKWARD)).toEqual(C.FORWARD);
    for (let t = 0.25; t < C.LENGTH; t += 0.5) expect(C.sounding(C.BACKWARD, t)?.pitch).toBe(C.sounding(C.FORWARD, C.LENGTH - t)?.pitch);
  });
  it('begins and ends in agreement', () => { expect(C.BACKWARD[0]!.name).toBe('C4'); expect(C.FORWARD.at(-1)!.name).toBe('C4'); });
  it('mostly agrees on the strong beats', () => {
    const sweet = new Set([0, 3, 4, 5, 7, 8, 9]); let good = 0;
    for (let bar = 0; bar < C.BARS; bar++) { const a = C.sounding(C.FORWARD, bar * 8), b = C.sounding(C.BACKWARD, bar * 8); if (a && b && sweet.has(Math.abs(a.pitch - b.pitch) % 12)) good++; }
    expect(good).toBeGreaterThanOrEqual(14);
  });
});
