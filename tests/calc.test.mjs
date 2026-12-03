// Calculator engine (the in-game calculator must never mislead a player).
import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluate, fmtCalc } from '../src/systems/calc.js';

const near = (a, b) => assert.ok(Math.abs(a - b) <= 1e-12 * Math.max(1, Math.abs(b)), `${a} vs ${b}`);
test('calculator: precedence, unary minus, powers', () => {
  near(evaluate('1+2*3'), 7);
  near(evaluate('(1+2)*3'), 9);
  near(evaluate('-2^2'), -4);
  near(evaluate('2^-1'), 0.5);
  near(evaluate('2^3^2'), 512);
  near(evaluate('10/4/5'), 0.5);
  near(evaluate('7 − 2 × 3 ÷ 4'), 5.5);
  near(evaluate('--3'), 3);
});
test('calculator: e-notation, constants, implicit multiplication, ans', () => {
  near(evaluate('3.2e4'), 32000);
  near(evaluate('6e-3*2'), 0.012);
  near(evaluate('2π'), 2 * Math.PI);
  near(evaluate('2e'), 2 * Math.E);
  near(evaluate('3(4+1)'), 15);
  near(evaluate('(2)(3)'), 6);
  near(evaluate('ans*2', 21), 42);
  near(evaluate('.5+.25'), 0.75);
});
test('calculator: functions (trig in degrees)', () => {
  near(evaluate('sqrt(16)'), 4);
  near(evaluate('√9+1'), 4);
  near(evaluate('sin(30)'), 0.5);
  near(evaluate('cos(60)'), 0.5);
  near(evaluate('atan(1)'), 45);
  near(evaluate('acos(0)'), 90);
  near(evaluate('log(1000)'), 3);
  near(evaluate('ln(e^2)'), 2);
  near(evaluate('2sqrt(9)'), 6);
  near(evaluate('sqrt(2*45/9.8)'), Math.sqrt(90 / 9.8));
});
test('calculator: errors and formatting', () => {
  for (const bad of ['', '1+', '(1', '2)', 'foo(2)', '3$']) assert.throws(() => evaluate(bad), bad);
  assert.equal(fmtCalc(1 / 3), '0.3333333333');
  assert.equal(fmtCalc(29.5735 * 1.5), '44.36025');
  assert.equal(fmtCalc(2.5e-9), '2.5e-9');
  assert.equal(fmtCalc(0.1 + 0.2), '0.3');
});
