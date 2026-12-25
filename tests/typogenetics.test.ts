import { describe, expect, it } from 'vitest';
import * as T from '../src/core/typogenetics';
const say = (e: T.Enzyme) => e.join('-');

describe('from strand to enzyme', () => {
  it('has sixteen pairs for fifteen acids and a full stop', () => {
    expect(Object.keys(T.CODE)).toHaveLength(16); expect(Object.values(T.CODE).filter(x => !x)).toHaveLength(1);
    expect(new Set(Object.values(T.CODE).flatMap(x => (x ? [x[0]] : [])))).toEqual(new Set(T.ACIDS));
  });
  it('translates the book\'s examples', () => {
    expect(T.translate('TAGATCCAGTCCACATCGA').map(say)).toEqual(['rpy-ina-rpu-mvr-int-mvl-cut-swi-cop']);
    expect(T.translate('CGGATACTAAACCGA').map(say)).toEqual(['cop-ina-rpy-off', 'cut-cop']);
    expect(T.translate('CAAG').map(say)).toEqual(['mvr-del']);
    expect(T.translate('AAAA')).toEqual([]);
  });
  it('folds to find what it likes', () => {
    expect(T.likes(T.translate('TAGATCCAGTCCACATCGA')[0]!)).toBe('C');
    expect(T.likes(['del', 'mvr', 'int'])).toBe('A');
    // GEB lets this one bind to G before it gives the folding rule; by the rule and its own table it is T.
    expect(T.likes(['rpu', 'inc', 'cop', 'mvr', 'mvl', 'swi', 'lpu', 'int'])).toBe('T');
    expect(T.likes(['cop'])).toBe('A');
  });
});

describe('enzymes at work, on the book\'s examples', () => {
  it('makes a CAT', () => { expect(T.act(['del', 'mvr', 'int'], 'ACA', 0)).toEqual(['CAT']); expect(T.act(['del', 'mvr', 'int'], 'ACA', 2)).toEqual(['AC']); });
  it('copies and cuts', () => expect(T.act(['rpy', 'cop', 'rpu', 'cut'], 'CAAAGAGAATCCTCTTTGAT', 2).sort()).toEqual(['AT', 'CAAAGAGAATCCTCTTTG', 'CAAAGAGGA']));
  it('switches strands', () => expect(T.act(['rpu', 'inc', 'cop', 'mvr', 'mvl', 'swi', 'lpu', 'int'], 'TAGATCCAGTCCATCGA', 8).sort()).toEqual(['ATG', 'TAGATCCAGTCCACATCGA']));
});

describe('the fine print', () => {
  it('switching with nothing opposite ends the work', () => expect(T.act(['swi', 'del'], 'GAT', 1)).toEqual(['GAT']));
  it('copying off leaves the partner strand alone', () => expect(T.act(['cop', 'off', 'mvr'], 'GAT', 0)).toEqual(['GAT', 'C']));
  it('an insertion without copying breaks the partner', () => expect(T.act(['cop', 'mvr', 'mvl', 'off', 'inc'], 'GA', 0)).toEqual(['GCA', 'T', 'C']));
  it('opposite twice is no change', () => { expect(T.opposite('CAAAG')).toBe('CTTTG'); expect(T.opposite(T.opposite('GATTACA'))).toBe('GATTACA'); });
  it('without insertions or deletions, copying a whole strand gives its opposite', () => { const s = 'GATTACA', all: T.Acid[] = ['cop', ...Array<T.Acid>(6).fill('mvr')]; expect(T.act(all, s, 0)).toEqual([s, T.opposite(s)]); });
  it('never makes anything but strands, whatever the soup', () => {
    let seed = 7; const rnd = (n: number) => { seed = (seed * 48271) % 2147483647; return seed % n; };
    for (let k = 0; k < 4000; k++) {
      const s = Array.from({ length: 2 + rnd(24) }, () => 'ACGT'[rnd(4)]).join('');
      for (const child of T.generation(s, l => l[rnd(l.length)]!)) expect(T.isStrand(child)).toBe(true);
    }
  });
  it('reports each step', () => { const f: T.Frame[] = []; T.act(['cop', 'mvr'], 'GA', 0, x => f.push(x)); expect(f.map(x => [x.acid, x.at, x.other.join('')])).toEqual([[null, 0, ''], ['cop', 0, 'C'], ['mvr', 1, 'CT']]); });
});

describe('strands that copy themselves', () => {
  it.each(T.SELF_COPIERS)('$strand makes a twin, and the twins make more', ({ strand, land }) => {
    expect(T.opposite(strand)).toBe(strand);
    let pot = [strand as string];
    for (let g = 1; g <= 4; g++) { pot = pot.flatMap(s => T.generation(s, T.LAND[land])); expect(pot).toEqual(Array(2 ** g).fill(strand)); }
  });
  it('one changed letter is enough to lose it', () => { const s = 'CGTCTCTCTATAGAGAGACT'; expect(T.generation(s, T.LAND.first).filter(x => x === s).length).toBeLessThan(2); });
});
