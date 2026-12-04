// Calculator engine: a small, safe expression evaluator (no eval). Trig works in degrees,
// matching the game's angle convention.
//   numbers: 12, 3.5, .5, 3.2e4, 6e-3      operators: + - * / ^ × ÷ − ·  and unary minus
//   constants: pi π e ans                  functions: sqrt √ sin cos tan asin acos atan log ln abs exp
//   implicit multiplication: 2π, 3(4+1), (2)(3), 2sqrt(9)
const FN = {
  sqrt: Math.sqrt, '√': Math.sqrt, abs: Math.abs, ln: Math.log, log: Math.log10, exp: Math.exp,
  sin: d => Math.sin(d * Math.PI / 180), cos: d => Math.cos(d * Math.PI / 180), tan: d => Math.tan(d * Math.PI / 180),
  asin: x => Math.asin(x) * 180 / Math.PI, acos: x => Math.acos(x) * 180 / Math.PI, atan: x => Math.atan(x) * 180 / Math.PI,
};
const CONST = { pi: Math.PI, 'π': Math.PI, e: Math.E };

export function tokenize(src) {
  const s = String(src).replace(/[×·]/g, '*').replace(/÷/g, '/').replace(/[−–]/g, '-').replace(/\s+/g, '').toLowerCase();
  const out = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    const num = /^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/.exec(s.slice(i));
    if (num) { out.push({ t: 'num', v: parseFloat(num[0]) }); i += num[0].length; continue; }
    const word = /^([a-z]+|π|√)/.exec(s.slice(i));
    if (word) {
      let w = word[0];
      // split runs like "pie" or "2pi" sensibly: longest known name first
      const names = [...Object.keys(FN), ...Object.keys(CONST), 'ans'].sort((a, b) => b.length - a.length);
      const hit = names.find(n => w.startsWith(n));
      if (!hit) throw new Error(`Unknown name "${w}"`);
      w = hit; i += w.length;
      if (w === 'ans') out.push({ t: 'ans' });
      else if (FN[w]) out.push({ t: 'fn', v: w });
      else out.push({ t: 'num', v: CONST[w] });
      continue;
    }
    if ('+-*/^()'.includes(c)) { out.push({ t: c }); i++; continue; }
    throw new Error(`Unexpected "${c}"`);
  }
  return out;
}

// Recursive descent: expr = term (('+'|'-') term)*; term = unary (('*'|'/'|implicit) unary)*;
// unary = '-' unary | power; power = atom ('^' unary)?; atom = num | ans | fn atom | '(' expr ')'.
export function evaluate(src, ans = 0) {
  const toks = tokenize(src);
  if (!toks.length) throw new Error('Empty');
  let i = 0;
  const peek = () => toks[i], take = () => toks[i++];
  const startsAtom = t => t && (t.t === 'num' || t.t === 'ans' || t.t === 'fn' || t.t === '(');
  function expr() {
    let v = term();
    while (peek() && (peek().t === '+' || peek().t === '-')) { const op = take().t; const r = term(); v = op === '+' ? v + r : v - r; }
    return v;
  }
  function term() {
    let v = unary();
    for (;;) {
      const t = peek();
      if (t && (t.t === '*' || t.t === '/')) { take(); const r = unary(); v = t.t === '*' ? v * r : v / r; }
      else if (startsAtom(t)) v *= unary(); // implicit multiplication
      else return v;
    }
  }
  function unary() {
    if (peek()?.t === '-') { take(); return -unary(); }
    if (peek()?.t === '+') { take(); return unary(); }
    return power();
  }
  function power() {
    const b = atom();
    if (peek()?.t === '^') { take(); return Math.pow(b, unary()); }
    return b;
  }
  function atom() {
    const t = take();
    if (!t) throw new Error('Unfinished expression');
    if (t.t === 'num') return t.v;
    if (t.t === 'ans') return ans;
    if (t.t === 'fn') { const a = peek()?.t === '(' ? atom() : power(); return FN[t.v](a); }
    if (t.t === '(') { const v = expr(); if (take()?.t !== ')') throw new Error('Missing )'); return v; }
    throw new Error(`Unexpected "${t.t}"`);
  }
  const v = expr();
  if (i < toks.length) throw new Error(`Unexpected "${toks[i].t === 'num' ? toks[i].v : toks[i].t}"`);
  return v;
}

// Result as the calculator shows it (and what "→ Answer" sends): 10 significant figures.
export function fmtCalc(x) {
  if (!isFinite(x)) return String(x);
  if (x === 0) return '0';
  const ax = Math.abs(x);
  if (ax >= 1e12 || ax < 1e-6) return x.toExponential(9).replace(/\.?0+e/, 'e');
  return String(parseFloat(x.toPrecision(10)));
}
