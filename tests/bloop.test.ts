import { describe, expect, it } from 'vitest';
import * as B from '../src/core/bloop';
const MINUS = `DEFINE PROCEDURE "MINUS" [M, N]:
BLOCK 0: BEGIN
  IF M < N, THEN: QUIT BLOCK 0;
  LOOP AT MOST M + 1 TIMES:
  BLOCK 1: BEGIN
    IF OUTPUT + N = M, THEN: ABORT LOOP 1;
    OUTPUT <= OUTPUT + 1;
  BLOCK 1: END;
BLOCK 0: END.
`;
const PRIME = `${MINUS}
DEFINE PROCEDURE "REMAINDER" [N, D]:
BLOCK 0: BEGIN
  CELL(0) <= N;
  LOOP AT MOST N TIMES:
  BLOCK 1: BEGIN
    IF CELL(0) < D, THEN: ABORT LOOP 1;
    CELL(0) <= MINUS[CELL(0), D];
  BLOCK 1: END;
  OUTPUT <= CELL(0);
BLOCK 0: END.
DEFINE PROCEDURE "PRIME?" [N]:
BLOCK 0: BEGIN
  IF N < 2, THEN: QUIT BLOCK 0;
  CELL(0) <= 2;
  LOOP AT MOST N TIMES:
  BLOCK 1: BEGIN
    IF CELL(0) = N, THEN: ABORT LOOP 1;
    IF REMAINDER[N, CELL(0)] = 0, THEN: QUIT BLOCK 0;
    CELL(0) <= CELL(0) + 1;
  BLOCK 1: END;
  OUTPUT <= YES;
BLOCK 0: END.`;
const WONDROUS = `DEFINE PROCEDURE "WONDROUS?" [N]:
BLOCK 0: BEGIN
  CELL(0) <= N;
  MU-LOOP:
  BLOCK 1: BEGIN
    IF CELL(0) = 1, THEN: ABORT LOOP 1;
    CELL(1) <= 0;
    MU-LOOP:
    BLOCK 2: BEGIN
      IF 2 * CELL(1) = CELL(0) OR 2 * CELL(1) + 1 = CELL(0), THEN: ABORT LOOP 2;
      CELL(1) <= CELL(1) + 1;
    BLOCK 2: END;
    IF NOT 2 * CELL(1) = CELL(0), THEN:
    BLOCK 3: BEGIN
      CELL(0) <= 3 * CELL(0) + 1;
      QUIT BLOCK 1;
    BLOCK 3: END;
    CELL(0) <= CELL(1);
  BLOCK 1: END;
  OUTPUT <= YES;
BLOCK 0: END.`;
const wrap = (body: string, name = 'X', inputs = 'N') => `DEFINE PROCEDURE "${name}" [${inputs}]:\nBLOCK 0: BEGIN\n${body}\nBLOCK 0: END.`;
const answer = (src: string, name: string, ...n: number[]) => { const r = B.run(B.parse(src), name, n.map(BigInt), 1e6); if (r.status !== 'stopped') throw new Error(JSON.stringify(r.status === 'broken' ? r.why : r.status)); return r.answer; };

describe('BlooP', () => {
  it('subtracts, or says 0', () => { expect(answer(MINUS, 'MINUS', 9, 4)).toBe(5n); expect(answer(MINUS, 'MINUS', 4, 4)).toBe(0n); expect(answer(MINUS, 'MINUS', 3, 7)).toBe(0n); });
  it('finds primes with procedures that call procedures', () => {
    expect(Array.from({ length: 30 }, (_, i) => i).filter(n => answer(PRIME, 'PRIME?', n))).toEqual([2, 3, 5, 7, 11, 13, 17, 19, 23, 29]);
  });
  it('is bounded, and the wondrous test is not', () => { expect(B.parse(PRIME).bounded).toBe(true); expect(B.parse(WONDROUS).bounded).toBe(false); });
  it('sets a loop\'s limit once, before it starts', () => expect(answer(wrap('CELL(0) <= N;\nLOOP CELL(0) TIMES:\nBLOCK 1: BEGIN\nCELL(0) <= CELL(0) + 1;\nOUTPUT <= CELL(0);\nBLOCK 1: END;'), 'X', 5)).toBe(10n));
  it('QUIT goes round again and ABORT leaves', () => {
    const body = (j: string) => wrap(`LOOP N TIMES:\nBLOCK 1: BEGIN\nCELL(0) <= CELL(0) + 1;\nIF CELL(0) = 3, THEN: ${j} 1;\nOUTPUT <= OUTPUT + 1;\nBLOCK 1: END;`);
    expect(answer(body('QUIT BLOCK'), 'X', 5)).toBe(4n); expect(answer(body('ABORT LOOP'), 'X', 5)).toBe(2n);
  });
  it('multiplies before adding', () => expect(answer(wrap('OUTPUT <= 1 + 2 * N + (1 + 1) * 3;'), 'X', 4)).toBe(15n));
  it('cells begin at 0, and each call has its own', () => expect(answer(wrap('CELL(0) <= CELL(0) + 1; OUTPUT <= CELL(0);', 'A') + wrap('CELL(0) <= 7; OUTPUT <= A[N] + A[N] + CELL(0);', 'B'), 'B', 0)).toBe(9n));
});

describe('FlooP', () => {
  it('27 is wondrous', () => expect(answer(WONDROUS, 'WONDROUS?', 27)).toBe(true));
  it('stops waiting for 0, which never arrives, without claiming to know', () => expect(B.run(B.parse(WONDROUS), 'WONDROUS?', [0n], 5000)).toEqual({ status: 'still-running', steps: 5000 }));
  it('even an empty endless loop can be stopped', () => expect(B.run(B.parse(wrap('MU-LOOP:\nBLOCK 1: BEGIN\nBLOCK 1: END;')), 'X', [1n], 1000).status).toBe('still-running'));
  it('shows each step', () => {
    const t = B.trace(B.parse(MINUS), 'MINUS', [2n, 1n]), lines = [];
    for (let r = t.next(); ; r = t.next()) { if (r.done) { expect(r.value).toBe(1n); break; } lines.push(r.value.line); }
    expect(lines).toEqual([3, 4, 6, 7, 4, 6, 6]);
  });
});

describe('what it refuses', () => {
  const refuses = (src: string, why: RegExp, line?: number) => { try { B.parse(src); } catch (e) { expect(e).toBeInstanceOf(B.SourceError); expect((e as Error).message).toMatch(why); if (line) expect((e as B.SourceError).line).toBe(line); return; } throw new Error('accepted'); };
  it('bad programs, with the line', () => {
    refuses('', /no procedure/); refuses(wrap('OUTPUT <= Z;'), /Z is not an input/, 3); refuses(wrap('OUTPUT <= X[N];'), /not defined above/, 3);
    refuses(wrap('ABORT LOOP 0;'), /not a loop/); refuses(wrap('QUIT BLOCK 4;'), /not around/); refuses(wrap('OUTPUT <= 1'), /expected ;/);
    refuses(wrap('OUTPUT <= 1;') + wrap('OUTPUT <= 1;'), /taken/); refuses(MINUS + wrap('OUTPUT <= MINUS[N];'), /takes 2/); refuses(wrap('OUTPUT <= N % 2;'), /cannot read/); refuses('DEFINE', /expected PROCEDURE/); refuses(wrap('OUTPUT <= N').slice(0, 40), /expected/);
  });
  it('mixing numbers with YES and NO, at run time', () => {
    for (const s of ['OUTPUT <= YES;', 'OUTPUT <= YES + 1;', 'IF N, THEN: OUTPUT <= 1;', 'IF N = YES, THEN: OUTPUT <= 1;']) expect(B.run(B.parse(wrap(s)), 'X', [1n]).status).toBe('broken');
  });
  it('numbers that would eat the machine', () => expect(B.run(B.parse(wrap('OUTPUT <= 9;\nLOOP N TIMES:\nBLOCK 1: BEGIN\nOUTPUT <= OUTPUT * OUTPUT;\nBLOCK 1: END;')), 'X', [100n])).toMatchObject({ status: 'broken', why: expect.stringContaining('too large') }));
});
