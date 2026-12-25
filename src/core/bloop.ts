/**
 * BlooP and FlooP. BlooP has only loops whose limit is known before they start, so every BlooP
 * program stops. FlooP adds MU-LOOP, which has no limit, and then nobody can tell in general.
 *
 * Nothing here can hang the page: a run is a generator that pauses after every statement.
 * A procedure may only call procedures defined above it, so there is no hidden looping by recursion.
 *
 *   DEFINE PROCEDURE "MINUS" [M, N]:
 *   BLOCK 0: BEGIN
 *     IF M < N, THEN: QUIT BLOCK 0;
 *     LOOP AT MOST M + 1 TIMES:
 *     BLOCK 1: BEGIN
 *       IF OUTPUT + N = M, THEN: ABORT LOOP 1;
 *       OUTPUT <= OUTPUT + 1;
 *     BLOCK 1: END;
 *   BLOCK 0: END.
 */
export type Value = bigint | boolean;
export type Expr =
  | { readonly op: 'value'; readonly value: Value }
  | { readonly op: 'name'; readonly name: string }
  | { readonly op: 'cell'; readonly n: number }
  | { readonly op: 'output' }
  | { readonly op: 'call'; readonly name: string; readonly args: readonly Expr[] }
  | { readonly op: 'not'; readonly of: Expr }
  | { readonly op: '+' | '*' | '=' | '<' | '>' | 'and' | 'or'; readonly left: Expr; readonly right: Expr };
export type Statement = { readonly line: number } & (
  | { readonly do: 'set'; readonly cell: number | 'output'; readonly to: Expr }
  | { readonly do: 'if'; readonly when: Expr; readonly then: Statement }
  | { readonly do: 'loop'; readonly most: Expr | null; readonly body: Block }
  | { readonly do: 'quit' | 'abort'; readonly block: number }
  | Block);
export type Block = { readonly do: 'block'; readonly id: number; readonly body: readonly Statement[]; readonly line: number };
export interface Procedure { readonly name: string; readonly inputs: readonly string[]; readonly body: Block; readonly line: number }
export interface Program { readonly procedures: readonly Procedure[]; /** No MU-LOOP anywhere, so it is sure to stop. */ readonly bounded: boolean }

export class SourceError extends Error { constructor(readonly line: number, message: string) { super(`Line ${line}: ${message}`); } }

interface Token { readonly t: 'word' | 'number' | 'string' | 'sign' | 'end'; readonly v: string; readonly line: number }
function tokens(source: string): Token[] {
  const found: Token[] = [];
  let line = 1;
  const re = /\n|[^\S\n]+|"([^"\n]*)"|(\d+)|([A-Za-z](?:[A-Za-z0-9]|-(?=[A-Za-z0-9]))*\??)|(<=|⇐|[-<>=+*×()[\]{}:;,.])/gy;
  let at = 0;
  while (at < source.length) {
    re.lastIndex = at;
    const m = re.exec(source);
    if (!m) throw new SourceError(line, `I cannot read "${source[at]}".`);
    at = re.lastIndex;
    if (m[0] === '\n') { line++; continue; }
    if (m[1] !== undefined) found.push({ t: 'string', v: m[1].toUpperCase(), line });
    else if (m[2]) found.push({ t: 'number', v: m[2], line });
    else if (m[3]) found.push({ t: 'word', v: m[3].toUpperCase(), line });
    else if (m[4]) found.push({ t: 'sign', v: m[4] === '⇐' ? '<=' : m[4] === '×' ? '*' : m[4], line });
  }
  found.push({ t: 'end', v: 'the end', line });
  return found;
}
const RESERVED = new Set(['DEFINE', 'PROCEDURE', 'BLOCK', 'BEGIN', 'END', 'CELL', 'OUTPUT', 'IF', 'THEN', 'LOOP', 'MU-LOOP', 'AT', 'MOST', 'TIMES', 'QUIT', 'ABORT', 'AND', 'OR', 'NOT', 'YES', 'NO']);

export function parse(source: string): Program {
  const ts = tokens(source);
  let i = 0, bounded = true;
  const procedures: Procedure[] = [];
  const peek = () => ts[i]!;
  const is = (v: string) => peek().t !== 'string' && peek().v === v;
  const fail = (message: string): never => { throw new SourceError(peek().line, message); };
  const take = (v: string) => { if (!is(v)) fail(`expected ${v} but found ${peek().v}.`); i++; };
  const maybe = (v: string) => (is(v) ? (i++, true) : false);
  const count = () => { if (peek().t !== 'number') fail(`expected a number but found ${peek().v}.`); return Number(ts[i++]!.v); };

  let inputs: readonly string[] = [], blocks: { id: number; loop: boolean }[] = [];

  const chain = (next: () => Expr, signs: Record<string, 'and' | 'or' | '+' | '*' | '=' | '<' | '>'>, once = false) => (): Expr => {
    let left = next();
    while (peek().t !== 'string' && Object.hasOwn(signs, peek().v)) {
      const op = signs[ts[i++]!.v]!;
      left = { op, left, right: next() };
      if (once) break;
    }
    return left;
  };
  const atom = (): Expr => {
    const t = peek();
    if (t.t === 'number') { i++; return { op: 'value', value: BigInt(t.v) }; }
    if (maybe('YES')) return { op: 'value', value: true };
    if (maybe('NO')) return { op: 'value', value: false };
    if (maybe('OUTPUT')) return { op: 'output' };
    if (maybe('CELL')) { take('('); const n = count(); take(')'); return { op: 'cell', n }; }
    for (const [a, b] of [['(', ')'], ['{', '}']] as const) if (maybe(a)) { const e = expression(); take(b); return e; }
    if (t.t !== 'word' || RESERVED.has(t.v)) return fail(`expected a value but found ${t.v}.`);
    i++;
    if (!maybe('[')) return inputs.includes(t.v) ? { op: 'name', name: t.v } : (i--, fail(`${t.v} is not an input of this procedure.`));
    const args: Expr[] = [];
    if (!is(']')) do args.push(expression()); while (maybe(','));
    take(']');
    const p = procedures.find(x => x.name === t.v);
    if (!p) throw new SourceError(t.line, `${t.v} is not defined above this point.`);
    if (p.inputs.length !== args.length) throw new SourceError(t.line, `${t.v} takes ${p.inputs.length} inputs, not ${args.length}.`);
    return { op: 'call', name: t.v, args };
  };
  const not = (): Expr => (maybe('NOT') ? { op: 'not', of: not() } : compare());
  const compare = chain(chain(chain(atom, { '*': '*' }), { '+': '+' }), { '=': '=', '<': '<', '>': '>' }, true);
  const expression = chain(chain(not, { AND: 'and' }), { OR: 'or' });

  const block = (loop: boolean): Block => {
    const line = peek().line;
    take('BLOCK'); const id = count();
    if (blocks.some(b => b.id === id)) fail(`BLOCK ${id} is already open.`);
    take(':'); take('BEGIN'); maybe(':'); maybe(';');
    blocks.push({ id, loop });
    const body: Statement[] = [];
    while (!(is('BLOCK') && ts[i + 3]?.v === 'END')) body.push(statement());
    take('BLOCK'); if (count() !== id) fail(`expected BLOCK ${id} to end first.`);
    take(':'); take('END');
    blocks.pop();
    return { do: 'block', id, body, line };
  };
  const statement = (): Statement => {
    const line = peek().line;
    if (is('BLOCK')) { const b = block(false); take(';'); return b; }
    if (maybe('IF')) {
      const when = expression(); maybe(','); take('THEN'); maybe(':');
      return { do: 'if', when, then: statement(), line };
    }
    if (is('MU-LOOP') || is('LOOP')) {
      let most: Expr | null = null;
      if (maybe('MU-LOOP')) bounded = false;
      else { i++; if (maybe('AT')) take('MOST'); most = expression(); take('TIMES'); }
      take(':');
      const body = block(true); take(';');
      return { do: 'loop', most, body, line };
    }
    if (is('QUIT') || is('ABORT')) {
      const quit = ts[i++]!.v === 'QUIT'; take(quit ? 'BLOCK' : 'LOOP');
      const id = count(), b = blocks.find(x => x.id === id);
      if (!b) fail(`BLOCK ${id} is not around this line.`);
      if (!quit && !b!.loop) fail(`BLOCK ${id} is not a loop.`);
      take(';');
      return { do: quit ? 'quit' : 'abort', block: id, line };
    }
    let cell: number | 'output' = 'output';
    if (maybe('CELL')) { take('('); cell = count(); take(')'); }
    else if (!maybe('OUTPUT')) fail(`expected a statement but found ${peek().v}.`);
    take('<=');
    const to = expression(); take(';');
    return { do: 'set', cell, to, line };
  };

  while (peek().t !== 'end') {
    const line = peek().line;
    take('DEFINE'); take('PROCEDURE');
    const name = ts[i++]!;
    if (name.t !== 'string' || !/^[A-Z](?:[A-Z0-9]|-(?=[A-Z0-9]))*\??$/.test(name.v)) throw new SourceError(name.line, 'a procedure needs a name in "quotes".');
    if (RESERVED.has(name.v) || procedures.some(p => p.name === name.v)) throw new SourceError(name.line, `the name ${name.v} is taken.`);
    take('[');
    const names: string[] = [];
    if (!is(']')) do {
      const t = ts[i++]!;
      if (t.t !== 'word' || RESERVED.has(t.v) || names.includes(t.v)) throw new SourceError(t.line, `${t.v} cannot name an input.`);
      names.push(t.v);
    } while (maybe(','));
    take(']'); take(':');
    inputs = names; blocks = [];
    const body = block(false); take('.');
    procedures.push({ name: name.v, inputs: names, body, line });
  }
  if (!procedures.length) throw new SourceError(1, 'there is no procedure here.');
  return { procedures, bounded };
}

/** What the machine looks like after one statement. `cells` is live: copy it to keep it. */
export interface Tick { readonly procedure: string; readonly line: number; readonly level: number; readonly cells: ReadonlyMap<number, Value>; readonly output: Value }
export class RunError extends Error { constructor(readonly line: number, message: string) { super(`Line ${line}: ${message}`); } }
/** Numbers past this size stop the run: about 1200 digits. */
const LIMIT = 1n << 4096n;

/** Runs a procedure one statement at a time. The generator returns the answer, if there ever is one. */
export function* trace(program: Program, name: string, args: readonly Value[], level = 0): Generator<Tick, Value> {
  const p = program.procedures.find(x => x.name === name);
  if (!p) throw new RunError(0, `there is no procedure ${name}.`);
  if (p.inputs.length !== args.length) throw new RunError(p.line, `${name} takes ${p.inputs.length} inputs, not ${args.length}.`);
  const inputs = new Map(p.inputs.map((n, i) => [n, args[i]!])), cells = new Map<number, Value>();
  let output: Value = name.endsWith('?') ? false : 0n;
  let line = p.line;
  const number = (v: Value) => { if (typeof v !== 'bigint') throw new RunError(line, 'this needs a number, not YES or NO.'); return v; };
  const truth = (v: Value) => { if (typeof v !== 'boolean') throw new RunError(line, 'this needs YES or NO, not a number.'); return v; };

  function* evaluate(e: Expr): Generator<Tick, Value> {
    switch (e.op) {
      case 'value': return e.value;
      case 'name': return inputs.get(e.name)!;
      case 'cell': return cells.get(e.n) ?? 0n;
      case 'output': return output;
      case 'not': return !truth(yield* evaluate(e.of));
      case 'call': {
        const given: Value[] = [];
        for (const a of e.args) given.push(yield* evaluate(a));
        return yield* trace(program, e.name, given, level + 1);
      }
      case 'and': return truth(yield* evaluate(e.left)) && truth(yield* evaluate(e.right));
      case 'or': return truth(yield* evaluate(e.left)) || truth(yield* evaluate(e.right));
      default: {
        const a = yield* evaluate(e.left), b = yield* evaluate(e.right);
        if (e.op === '=') { if (typeof a !== typeof b) throw new RunError(line, 'a number cannot be compared with YES or NO.'); return a === b; }
        const x = number(a), y = number(b);
        if (e.op === '<') return x < y;
        if (e.op === '>') return x > y;
        const r = e.op === '+' ? x + y : x * y;
        if (r > LIMIT) throw new RunError(line, 'the number has grown too large to hold.');
        return r;
      }
    }
  }
  type Jump = { readonly quit: number } | { readonly abort: number } | null;
  function* perform(s: Statement): Generator<Tick, Jump> {
    line = s.line;
    if (s.do === 'block') {
      for (const inner of s.body) {
        const j: Jump = yield* perform(inner);
        if (j) return 'quit' in j && j.quit === s.id ? null : j;
      }
      return null;
    }
    if (s.do === 'loop') {
      const most = s.most && number(yield* evaluate(s.most));
      for (let n = 0n; most === null || n < most; n++) {
        yield { procedure: name, line: s.line, level, cells, output };
        const j: Jump = yield* perform(s.body);
        if (j) return 'abort' in j && j.abort === s.body.id ? null : j;
      }
      return null;
    }
    if (s.do === 'if') {
      const yes = truth(yield* evaluate(s.when));
      yield { procedure: name, line: s.line, level, cells, output };
      return yes ? yield* perform(s.then) : null;
    }
    if (s.do === 'set') {
      const v = yield* evaluate(s.to);
      if (s.cell === 'output') { if (typeof v !== typeof output) throw new RunError(s.line, name.endsWith('?') ? 'a name with ? must answer YES or NO.' : 'the answer must be a number; end the name with ? to answer YES or NO.'); output = v; }
      else cells.set(s.cell, v);
    }
    yield { procedure: name, line: s.line, level, cells, output };
    return s.do === 'quit' ? { quit: s.block } : s.do === 'abort' ? { abort: s.block } : null;
  }
  yield* perform(p.body);
  return output;
}

export type Outcome =
  | { readonly status: 'stopped'; readonly answer: Value; readonly steps: number }
  | { readonly status: 'still-running'; readonly steps: number }
  | { readonly status: 'broken'; readonly why: string; readonly steps: number };
/** Runs for at most `budget` statements. "still-running" never means "for ever": nobody can promise that. */
export function run(program: Program, name: string, args: readonly Value[], budget = 100_000): Outcome {
  const t = trace(program, name, args);
  let steps = 0;
  try {
    for (;;) {
      const r = t.next();
      if (r.done) return { status: 'stopped', answer: r.value, steps };
      if (++steps >= budget) return { status: 'still-running', steps };
    }
  } catch (e) {
    if (e instanceof RunError) return { status: 'broken', why: e.message, steps };
    throw e;
  }
}
