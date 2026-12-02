import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const TOK = /\s*(?:(\d+(?:\.\d+)?)|("(?:[^"]|"")*")|(\$?[A-Z]\$?[1-9]\d{0,2}(?::\$?[A-Z]\$?[1-9]\d{0,2})?)(?![A-Za-z0-9_.(])|([A-Za-z_][A-Za-z0-9_.]*)|(<>|<=|>=|[-+*/^&=<>%(),]))/y;
const NUM = /^\s*([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?)\s*(%?)\s*$/;
const X = (e: string): never => { throw [e]; };
const E = (v: any) => (typeof v === 'object' ? X(v[0]) : v);
const fin = (x: number) => (Number.isFinite(x) ? x : X('#NUM!'));
const toNum = (v: any): number => {
  if (typeof v === 'number') return v;
  if (v === void 0) return 0;
  if (typeof v === 'object') throw v;
  if (typeof v === 'boolean') return +v;
  const m = NUM.exec(v);
  return m ? (m[2] ? +m[1] / 100 : +m[1]) : X('#VALUE!');
};
const toText = (v: any): string =>
  typeof v === 'string' ? v
  : v === void 0 ? ''
  : typeof v === 'object' ? X(v[0])
  : typeof v === 'boolean' ? (v ? 'TRUE' : 'FALSE')
  : v ? String(Number(v.toPrecision(15))) : '0';
const toBool = (v: any): boolean => {
  if (typeof v === 'boolean') return v;
  if (typeof v === 'object') throw v;
  if (v === void 0) return false;
  if (typeof v === 'number') return !!v;
  const u = v.toUpperCase();
  return u === 'TRUE' ? true : u === 'FALSE' ? false : X('#VALUE!');
};
const order = (a: any, b: any): number => {
  if (a === void 0 && b === void 0) return 0;
  if (a === void 0) a = typeof b === 'number' ? 0 : typeof b === 'string' ? '' : false;
  else if (b === void 0) b = typeof a === 'number' ? 0 : typeof a === 'string' ? '' : false;
  const r = (v: any) => (typeof v === 'number' ? 0 : typeof v === 'string' ? 1 : 2);
  const ra = r(a), rb = r(b);
  if (ra !== rb) return ra < rb ? -1 : 1;
  if (ra === 1) {
    const la = a.toLowerCase(), lb = b.toLowerCase();
    return la < lb ? -1 : la > lb ? 1 : 0;
  }
  return +a < +b ? -1 : +a > +b ? 1 : 0;
};
const B = (op: string, a: any, b: any): any => {
  if (op === '&') return toText(a) + toText(b);
  if ('=<>'.includes(op[0])) {
    const o = order(E(a), E(b));
    return op === '=' ? !o : op === '<>' ? !!o : op === '<' ? o < 0 : op === '>' ? o > 0 : op === '<=' ? o <= 0 : o >= 0;
  }
  const x = toNum(a), y = toNum(b);
  if (op === '+') return fin(x + y);
  if (op === '-') return fin(x - y);
  if (op === '*') return fin(x * y);
  if (op === '/') return y ? fin(x / y) : X('#DIV/0!');
  if (!x && !y) return X('#NUM!');
  if (!x && y < 0) return X('#DIV/0!');
  return fin(x ** y);
};
const N = (v: any) => { const x = toNum(v); return x ? -x : 0; };
const P = (v: any) => toNum(v) / 100;
const cell = (s: string) => [s.charCodeAt(0) - 64, +s.slice(1)];

function solve(text: string): string {
  const V: Record<number, any> = {};
  const F: Record<number, () => any> = {};
  const D: Record<number, number[][]> = {};
  const orderRefs: [string, number][] = [];

  const G = (id: number): any => {
    if (id in V) return V[id];
    if (!F[id]) return void 0;
    try {
      const v = F[id]();
      V[id] = v === void 0 ? 0 : v;
    } catch (e) {
      V[id] = e;
    }
    return V[id];
  };
  const Z = (a: any) =>
    typeof a === 'function' ? a()
    : a.length < 5 && a[0] === a[2] && a[1] === a[3] ? E(G(a[1] * 32 + a[0]))
    : X('#VALUE!');
  const cellsOf = (q: number[]) => {
    const out: any[] = [];
    for (let r = q[1]; r <= q[3]; r++) for (let c = q[0]; c <= q[2]; c++) out.push(G(r * 32 + c));
    return out;
  };
  const nums = (args: any[]) => {
    const out: number[] = [];
    for (const a of args) {
      if (typeof a === 'function') out.push(toNum(a()));
      else for (const v of cellsOf(a)) { E(v); if (typeof v === 'number') out.push(v); }
    }
    return out;
  };
  const lookup = (v: any, list: any[], t: number) => {
    let f = -1;
    for (let k = 0; k < list.length; k++) {
      const x = list[k];
      if (typeof x !== typeof v) continue;
      const o = order(x, v);
      if (!t) { if (!o) return k; }
      else if (t > 0 ? o <= 0 : o >= 0) f = k;
      else break;
    }
    return f;
  };
  const side = (args: any[], left: number) => {
    if (args.length < 1 || args.length > 2) X('#VALUE!');
    const s = toText(Z(args[0]));
    const n = args.length === 2 ? Math.trunc(toNum(Z(args[1]))) : 1;
    if (n < 0) X('#VALUE!');
    return left ? s.slice(0, n) : n ? s.slice(-n) : '';
  };
  const part = (args: any[], k: number) => {
    if (args.length !== 1) X('#VALUE!');
    const n = Math.floor(toNum(Z(args[0])));
    if (!(n >= 61 && n <= 2958465)) X('#NUM!');
    const d = new Date((n - 25569) * 864e5);
    return k === 0 ? d.getUTCFullYear() : k === 1 ? d.getUTCMonth() + 1 : d.getUTCDate();
  };

  const FN: Record<string, (...args: any[]) => any> = {
    SUM: (...a) => fin(nums(a).reduce((s, x) => s + x, 0)),
    AVERAGE: (...a) => { const xs = nums(a); return xs.length ? fin(xs.reduce((s, x) => s + x, 0) / xs.length) : X('#DIV/0!'); },
    MIN: (...a) => { const xs = nums(a); let m = xs[0] ?? 0; for (const x of xs) if (x < m) m = x; return m; },
    MAX: (...a) => { const xs = nums(a); let m = xs[0] ?? 0; for (const x of xs) if (x > m) m = x; return m; },
    COUNT: (...a) => {
      let n = 0;
      for (const x of a) {
        if (typeof x === 'function') {
          try {
            const v = x();
            if (typeof v === 'number' || typeof v === 'boolean' || (typeof v === 'string' && NUM.test(v))) n++;
          } catch {}
        } else for (const v of cellsOf(x)) if (typeof v === 'number') n++;
      }
      return n;
    },
    IF: (...a) => {
      if (a.length < 2 || a.length > 3) X('#VALUE!');
      return toBool(Z(a[0])) ? Z(a[1]) : a.length === 3 ? Z(a[2]) : false;
    },
    VLOOKUP: (...a) => {
      if (a.length < 3 || a.length > 4) X('#VALUE!');
      const v = Z(a[0]);
      if (v === void 0) X('#N/A');
      const q = a[1];
      if (typeof q === 'function') X('#VALUE!');
      const col = Math.trunc(toNum(Z(a[2])));
      const approx = a.length === 4 ? toBool(Z(a[3])) : true;
      if (col < 1) X('#VALUE!');
      if (col > q[2] - q[0] + 1) X('#REF!');
      const k = lookup(v, cellsOf([q[0], q[1], q[0], q[3]]), approx ? 1 : 0);
      return k < 0 ? X('#N/A') : E(G((q[1] + k) * 32 + q[0] + col - 1));
    },
    INDEX: (...a) => {
      if (a.length < 2 || a.length > 3) X('#VALUE!');
      const q = a[0];
      if (typeof q === 'function') X('#VALUE!');
      let row = Math.trunc(toNum(Z(a[1]))), col = 1;
      if (a.length === 3) col = Math.trunc(toNum(Z(a[2])));
      else if (q[1] === q[3] && q[2] > q[0]) (col = row), (row = 1);
      if (row < 1 || col < 1) X('#VALUE!');
      if (row > q[3] - q[1] + 1 || col > q[2] - q[0] + 1) X('#REF!');
      return E(G((q[1] + row - 1) * 32 + q[0] + col - 1));
    },
    MATCH: (...a) => {
      if (a.length < 2 || a.length > 3) X('#VALUE!');
      const v = Z(a[0]);
      if (v === void 0) X('#N/A');
      const q = a[1];
      if (typeof q === 'function') X('#VALUE!');
      const t = a.length === 3 ? Math.sign(Math.trunc(toNum(Z(a[2])))) : 1;
      if (q[1] !== q[3] && q[0] !== q[2]) X('#N/A');
      const k = lookup(v, cellsOf(q), t);
      return k < 0 ? X('#N/A') : k + 1;
    },
    CONCAT: (...a) => {
      let s = '';
      for (const x of a) {
        if (typeof x === 'function') s += toText(x());
        else for (const v of cellsOf(x)) s += toText(E(v));
      }
      return s;
    },
    LEFT: (...a) => side(a, 1),
    RIGHT: (...a) => side(a, 0),
    LEN: (...a) => (a.length === 1 ? toText(Z(a[0])).length : X('#VALUE!')),
    DATE: (...a) => {
      if (a.length !== 3) X('#VALUE!');
      const [y, m, d] = a.map((x) => Math.trunc(toNum(Z(x))));
      if (y < 1900 || y > 9999) X('#NUM!');
      const s = Date.UTC(y, m - 1, d) / 864e5 + 25569;
      return s >= 61 && s <= 2958465 ? s : X('#NUM!');
    },
    YEAR: (...a) => part(a, 0),
    MONTH: (...a) => part(a, 1),
    DAY: (...a) => part(a, 2),
  };

  function compile(src: string, deps: number[][]): () => any {
    const ts: [number, any][] = [];
    let i = 0, m: RegExpExecArray | null;
    TOK.lastIndex = 0;
    while (TOK.lastIndex < src.length && (m = TOK.exec(src))) {
      if (m[1]) ts.push([0, +m[1]]);
      else if (m[2]) ts.push([0, m[2].slice(1, -1).replaceAll('""', '"')]);
      else if (m[3]) ts.push([1, m[3].replaceAll('$', '')]);
      else if (m[4]) ts.push([2, m[4].toUpperCase()]);
      else ts.push([3, m[5]]);
    }
    const op = (v: string) => ts[i]?.[0] === 3 && ts[i][1] === v;
    const prim = (): { s: string; q?: number[] } => {
      const t = ts[i++];
      if (t[0] === 0) return { s: JSON.stringify(t[1]) };
      if (t[0] === 1) {
        const [p, q] = t[1].split(':');
        const a = cell(p);
        if (!q) {
          const rect = [a[0], a[1], a[0], a[1]];
          deps.push(rect);
          return { s: `E(G(${a[1] * 32 + a[0]}))`, q: rect };
        }
        const b = cell(q);
        const rect = [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1]), 1];
        deps.push(rect);
        return { s: `X('#VALUE!')`, q: rect };
      }
      if (t[0] === 2) {
        const w = t[1];
        if (!op('(')) return { s: w === 'TRUE' ? 'true' : w === 'FALSE' ? 'false' : `X('#NAME?')` };
        i++;
        const args: { s: string; q?: number[] }[] = [];
        if (!op(')')) {
          args.push(cmp());
          while (op(',')) i++, args.push(cmp());
        }
        i++;
        if (!Object.hasOwn(FN, w)) return { s: `X('#NAME?')` };
        return { s: `FN.${w}(${args.map((a) => (a.q ? `[${a.q}]` : `()=>${a.s}`)).join(',')})` };
      }
      const e = cmp();
      i++;
      return e;
    };
    const un = (): { s: string; q?: number[] } => {
      if (op('-') || op('+')) {
        const s = ts[i++][1], e = un();
        return { s: s === '+' ? e.s : `N(${e.s})` };
      }
      return prim();
    };
    const pct = (): { s: string; q?: number[] } => {
      let e = un();
      while (op('%')) i++, (e = { s: `P(${e.s})` });
      return e;
    };
    const bin = (next: () => { s: string; q?: number[] }, ops: string[]) => () => {
      let e = next();
      while (ts[i]?.[0] === 3 && ops.includes(ts[i][1])) {
        const o = ts[i++][1], r = next();
        e = { s: `B('${o}',${e.s},${r.s})` };
      }
      return e;
    };
    const cmp = bin(bin(bin(bin(bin(pct, ['^']), ['*', '/']), ['+', '-']), ['&']), ['=', '<>', '<', '>', '<=', '>=']);
    return new Function('G', 'E', 'X', 'B', 'N', 'P', 'FN', `return ()=>${cmp().s}`)(G, E, X, B, N, P, FN);
  }

  for (const line of text.split('\n')) {
    if (!line) continue;
    const t = line.indexOf('\t');
    const ref = line.slice(0, t), s = line.slice(t + 1);
    const [c, r] = cell(ref), id = r * 32 + c;
    if (s[0] === '=') orderRefs.push([ref, id]), (D[id] = []), (F[id] = compile(s.slice(1), D[id]));
    else V[id] = s[0] === "'" ? s.slice(1) : s === 'TRUE' ? true : s === 'FALSE' ? false : /^-?\d+(\.\d+)?$/.test(s) ? +s : s;
  }

  // Build adjacency list and mark circular cells
  const adj: Record<number, number[]> = {};
  for (const [, id] of orderRefs) {
    const out: number[] = [];
    for (const q of D[id]) {
      for (let r = q[1]; r <= q[3]; r++) {
        for (let c = q[0]; c <= q[2]; c++) {
          const j = r * 32 + c;
          if (F[j]) out.push(j);
        }
      }
    }
    adj[id] = out;
  }
  for (const [, id] of orderRefs) {
    const seen = new Set<number>();
    const st = [...adj[id]];
    while (st.length) {
      const u = st.pop()!;
      if (u === id) { V[id] = ['#CIRC!']; break; }
      if (!seen.has(u)) { seen.add(u); st.push(...adj[u]); }
    }
  }

  const fmt = (v: any) =>
    typeof v === 'object' ? v[0]
    : typeof v === 'boolean' ? (v ? 'TRUE' : 'FALSE')
    : typeof v === 'string' ? JSON.stringify(v)
    : String(v || 0);

  return orderRefs.map(([ref, id]) => `${ref}\t${fmt(G(id))}\n`).join('');
}

for (const id of readdirSync(I).sort()) {
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'values.txt'), solve(readFileSync(join(I, id, 'workbook.txt'), 'utf8')));
}
