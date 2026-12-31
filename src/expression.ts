// A small calculator for custom fields. It understands the parts of JavaScript
// people use in them, but can only read `row`: there is no way to reach the page.

type Value = unknown;
type Node = (row: object) => Value;

const TOKEN = /\s*(?:(\d+\.?\d*|\.\d+)|('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*")|([A-Za-z_$][\w$]*)|(===|!==|==|!=|<=|>=|&&|\|\||\?\?|[-+*/%<>!?:.,()[\]]))/y;

type Token = { kind: 'number' | 'string' | 'name' | 'op'; text: string };

function tokenize(source: string): Token[] {
  const tokens: Token[] = [];
  const text = source.trim().replace(/;$/, '').trimEnd();
  TOKEN.lastIndex = 0;
  while (TOKEN.lastIndex < text.length) {
    const at = TOKEN.lastIndex;
    const m = TOKEN.exec(text);
    if (!m) throw new Error(`Can't read “${text.slice(at).trim().slice(0, 12)}”`);
    const kind = m[1] !== undefined ? 'number' : m[2] !== undefined ? 'string' : m[3] !== undefined ? 'name' : 'op';
    tokens.push({ kind, text: m[1] ?? m[2] ?? m[3] ?? m[4] });
  }
  return tokens;
}

const METHODS: Record<string, (self: Value, args: Value[]) => Value> = {
  includes: (s, [x]) => typeof s === 'string' ? s.includes(String(x)) : Array.isArray(s) && s.includes(x),
  startsWith: (s, [x]) => String(s).startsWith(String(x)),
  endsWith: (s, [x]) => String(s).endsWith(String(x)),
  toLowerCase: s => String(s).toLowerCase(),
  toUpperCase: s => String(s).toUpperCase(),
  slice: (s, [a, b]) => typeof s === 'string' || Array.isArray(s) ? s.slice(a as number, b as number) : undefined,
};

const MATH: Record<string, (...n: number[]) => number> = {
  abs: Math.abs, ceil: Math.ceil, floor: Math.floor, max: Math.max, min: Math.min, round: Math.round,
};

const own = <T>(table: Record<string, T>, key: string): T | undefined => (Object.hasOwn(table, key) ? table[key] : undefined);

type Binary = (a: Value, b: Value) => Value;
const num = (f: (a: number, b: number) => Value): Binary => (a, b) => f(Number(a), Number(b));
const compare = (f: (a: string | number, b: string | number) => boolean): Binary =>
  (a, b) => typeof a === 'string' && typeof b === 'string' ? f(a, b) : f(Number(a), Number(b));
const LEVELS: Record<string, Binary>[] = [
  // eslint-disable-next-line eqeqeq
  { '===': (a, b) => a === b, '!==': (a, b) => a !== b, '==': (a, b) => a == b, '!=': (a, b) => a != b },
  { '<': compare((a, b) => a < b), '<=': compare((a, b) => a <= b), '>': compare((a, b) => a > b), '>=': compare((a, b) => a >= b) },
  { '+': (a, b) => typeof a === 'string' || typeof b === 'string' ? `${a}${b}` : Number(a) + Number(b), '-': num((a, b) => a - b) },
  { '*': num((a, b) => a * b), '/': num((a, b) => a / b), '%': num((a, b) => a % b) },
];

/** Turn an expression into a function of a row. Throws an Error that says what it can't read. */
export function parseExpression(source: string): (row: object) => Value {
  const tokens = tokenize(source);
  let at = 0;
  const peek = (): string | undefined => (tokens[at]?.kind === 'op' ? tokens[at].text : undefined);
  const accept = (text: string): boolean => (peek() === text ? (at++, true) : false);
  const fail = (): never => { throw new Error(tokens[at] ? `Unexpected “${tokens[at].text}”` : 'The expression is not complete'); };
  const expect = (text: string): void => { if (!accept(text)) fail(); };

  function conditional(): Node {
    const test = logical(0);
    if (!accept('?')) return test;
    const yes = conditional();
    expect(':');
    const no = conditional();
    return row => (test(row) ? yes(row) : no(row));
  }

  const LOGIC = ['??', '||', '&&'];
  function logical(level: number): Node {
    if (level === LOGIC.length) return binary(0);
    let left = logical(level + 1);
    while (accept(LOGIC[level])) {
      const [a, b] = [left, logical(level + 1)];
      left = level === 0 ? row => a(row) ?? b(row) : level === 1 ? row => a(row) || b(row) : row => a(row) && b(row);
    }
    return left;
  }

  function binary(level: number): Node {
    if (level === LEVELS.length) return unary();
    let left = binary(level + 1);
    for (;;) {
      const op = peek();
      const apply = op === undefined ? undefined : own(LEVELS[level], op);
      if (!apply) return left;
      at++;
      const [a, b] = [left, binary(level + 1)];
      left = row => apply(a(row), b(row));
    }
  }

  function unary(): Node {
    if (accept('!')) { const v = unary(); return row => !v(row); }
    if (accept('-')) { const v = unary(); return row => -Number(v(row)); }
    if (accept('+')) { const v = unary(); return row => Number(v(row)); }
    return member();
  }

  function name(): string {
    const token = tokens[at];
    if (token?.kind !== 'name') return fail();
    at++;
    return token.text;
  }

  function list(end: string): Node[] {
    const items: Node[] = [];
    while (!accept(end)) {
      items.push(conditional());
      if (peek() !== end) expect(',');
    }
    return items;
  }

  function member(): Node {
    let value = primary();
    while (accept('.')) {
      const key = name();
      const self = value;
      if (accept('(')) {
        const method = own(METHODS, key);
        if (!method) throw new Error(`“${key}” is not available`);
        const args = list(')');
        value = row => method(self(row), args.map(a => a(row)));
      } else if (key === 'length') {
        value = row => { const v = self(row); return typeof v === 'string' || Array.isArray(v) ? v.length : undefined; };
      } else {
        throw new Error(`“${key}” is not available`);
      }
    }
    return value;
  }

  function primary(): Node {
    const token = tokens[at];
    if (!token) return fail();
    at++;
    if (token.kind === 'number') { const n = Number(token.text); return () => n; }
    if (token.kind === 'string') { const s = token.text.slice(1, -1).replace(/\\(.)/g, '$1'); return () => s; }
    if (token.kind === 'op') {
      if (token.text === '(') { const v = conditional(); expect(')'); return v; }
      if (token.text === '[') { const items = list(']'); return row => items.map(i => i(row)); }
      at--;
      return fail();
    }
    switch (token.text) {
      case 'true': return () => true;
      case 'false': return () => false;
      case 'null': return () => null;
      case 'undefined': return () => undefined;
      case 'row': {
        expect('.');
        const key = name();
        return row => own(row as Record<string, Value>, key);
      }
      case 'Math': {
        expect('.');
        const key = name();
        const fn = own(MATH, key);
        if (!fn) throw new Error(`“Math.${key}” is not available`);
        expect('(');
        const args = list(')');
        return row => fn(...args.map(a => Number(a(row))));
      }
      default: throw new Error(`“${token.text}” is not available. Use row, as in row.playerCount`);
    }
  }

  const result = conditional();
  if (at < tokens.length) fail();
  return result;
}
