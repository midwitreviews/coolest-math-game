// The TeX-subset → MathML / plain converter used for problem text.
import test from 'node:test';
import assert from 'node:assert/strict';
import { texToMathML, texToPlain, toHTML, plain, unitsIn, splitMath } from '../src/tex.js';

test('tex: MathML structure', () => {
  assert.equal(texToMathML('x^2'), '<math><mrow><msup><mi>x</mi><mn>2</mn></msup></mrow></math>');
  assert.match(texToMathML('\\frac{a}{b}'), /<mfrac><mrow><mi>a<\/mi><\/mrow><mrow><mi>b<\/mi><\/mrow><\/mfrac>/);
  assert.match(texToMathML('\\sqrt{2h/g}'), /<msqrt>/);
  assert.match(texToMathML('v_0^2'), /<msubsup><mi>v<\/mi><mn>0<\/mn><mn>2<\/mn><\/msubsup>/);
  assert.match(texToMathML('1.5\\,\\unit{fl oz}'), /<mn>1.5<\/mn><mspace width="0.17em"><\/mspace><mtext class="u">fl oz<\/mtext>/);
  assert.match(texToMathML('\\rho \\times 3'), /<mi>ρ<\/mi><mo>×<\/mo><mn>3<\/mn>/);
  assert.match(texToMathML('a<b'), /&lt;/);
  assert.throws(() => texToMathML('\\frac{a}'));
  assert.throws(() => texToMathML('\\nosuch'));
  assert.throws(() => texToMathML('x^'));
});
test('tex: plain text fallback', () => {
  assert.equal(texToPlain('x^2 + v_0'), 'x² + v₀');
  assert.equal(texToPlain('\\frac{d}{v}'), 'd/v');
  assert.equal(texToPlain('\\sqrt{\\frac{2h}{g}}'), '√(2h/g)');
  assert.equal(texToPlain('9.8\\,\\unit{m/s^2}'), '9.8 m/s²');
  assert.equal(plain('Convert \\(1.5\\,\\unit{cup}\\) to \\(\\unit{mL}\\).'), 'Convert 1.5 cup to mL.');
});
test('tex: mixed text and unit discovery', () => {
  assert.deepEqual(splitMath('a \\(x\\) b'), [{ text: 'a ' }, { math: 'x', display: false }, { text: ' b' }]);
  assert.match(toHTML('<b> \\(x\\)'), /^&lt;b&gt; <math>/);
  assert.deepEqual(unitsIn('\\(3\\,\\unit{fl oz}\\) and \\(\\unit{mL}\\)'), ['fl oz', 'mL']);
});
test('tex: signs, functions and manual formulas', async () => {
  assert.equal(texToPlain('(18.5, -142.7)'), '(18.5, −142.7)');
  assert.equal(texToPlain('a - b'), 'a − b');
  assert.match(texToMathML('-3'), /<mo form="prefix">−<\/mo><mn>3<\/mn>/);
  assert.match(texToMathML('\\sin\\theta'), /<mi mathvariant="normal">sin<\/mi><mspace/);
  assert.doesNotMatch(texToMathML('\\cos(30°)'), /mspace/);
  const { MANUALS, CALCULUS } = await import('../src/content/manuals.js');
  for (const [k, m] of Object.entries({ ...MANUALS, ...CALCULUS })) {
    for (const f of [].concat(m.formula)) {
      if (!Array.isArray(m.formula)) continue;
      assert.doesNotThrow(() => texToMathML(f, true), `manual ${k}: ${f}`);
      assert.doesNotMatch(texToPlain(f), /\\[a-zA-Z]/, `manual ${k}`);
    }
  }
});
