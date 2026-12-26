import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { CHAMBERS } from '../src/content/order';

/** Rough count of the beats in a word: groups of vowels, less a silent e. */
const beats = (w: string) => Math.max(1, (w.toLowerCase().replace(/[^a-z]/g, '').replace(/(?:[^laeiouy]es|[^laeiouytd]ed|[^laeiouy]e)$/, (m) => m[0]!).match(/[aeiouy]+/g) ?? []).length);
const sentences = (t: string) => t.split(/(?<=[.?!][”’)]?)\s+/).filter((s) => /[a-z]/i.test(s));
const words = (t: string) => t.match(/[A-Za-z’']+/g) ?? [];
/** Flesch and Kincaid's estimate of the years of school that a text asks for. */
export const grade = (t: string) => { const w = words(t); return 0.39 * (w.length / sentences(t).length) + 11.8 * (w.reduce((s, x) => s + beats(x), 0) / w.length) - 15.59; };

describe.each(CHAMBERS.map((c) => [c.id, c] as const))('%s in plain words', (id, c) => {
  const front = [c.wonder, c.idea!, ...c.play, ...c.why].join(' ');
  it('can be read by a ten-year-old', () => { expect(grade(front)).toBeLessThan(5); for (const s of sentences(front)) expect(words(s).length, s).toBeLessThanOrEqual(34); });
  it('leaves the technical terms for Dig', () => expect(front).not.toMatch(/\b(axioms?|theorems?|formal system|derivations?|recursively|enumerable|decidable|composite|consistent|consistency|semitones?|BlooP|FlooP|hertz|enzymes?|quavers?|strings of)\b/i));
  it('explains itself under Dig too', () => {
    const heads = c.dig.filter((d) => d.startsWith('# ')), body = c.dig.filter((d) => !/^[>#] /.test(d)).join(' ');
    expect(heads.length).toBeGreaterThanOrEqual(4); expect(c.dig[0]).toMatch(/^# /); expect(grade(body)).toBeLessThan(7);
    for (const s of sentences(body)) expect(words(s).length, s).toBeLessThanOrEqual(34);
  });
  it('has one idea and three things to try', () => { expect(c.idea!.length).toBeLessThan(170); expect(sentences(c.idea!).length).toBeLessThanOrEqual(2); expect(c.play).toHaveLength(3); });
  it('calls its controls by the names that are on them', () => {
    const code = readdirSync(`src/chambers/${id}`).map((f) => readFileSync(`src/chambers/${id}/${f}`, 'utf8')).join('\n');
    const names = c.play.flatMap((s) => [...s.matchAll(/“([^”]+)”/g)].map((m) => m[1]!)); expect(names.length).toBeGreaterThan(0); for (const n of names) expect(code, n).toContain(n);
  });
});
