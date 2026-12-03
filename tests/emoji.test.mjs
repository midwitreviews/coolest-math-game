// Windows 10 (Segoe UI Emoji) shows Emoji 11.0 and older reliably. Newer emoji and most
// ZWJ sequences render as boxes or split glyphs there, so keep them out of the game.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

// Code point ranges added in Emoji 12.0 or later (approximate but covers the common blocks).
const BANNED = [
  [0x1FA70, 0x1FAFF], [0x1F7E0, 0x1F7EB], [0x1F90C, 0x1F90F], [0x1F93F, 0x1F93F], [0x1F971, 0x1F972],
  [0x1F977, 0x1F978], [0x1F97B, 0x1F97B], [0x1F9A3, 0x1F9AF], [0x1F9BA, 0x1F9BF], [0x1F9C3, 0x1F9CF],
  [0x1F6D5, 0x1F6D7], [0x1F6DC, 0x1F6DF], [0x1F6FA, 0x1F6FC], [0x1F7F0, 0x1F7F0], [0x1F979, 0x1F979],
];
const ZWJ_OK = new Set(['👨‍🚀']);

function files(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(d =>
    d.isDirectory() ? files(path.join(dir, d.name)) : /\.(js|html|css)$/.test(d.name) ? [path.join(dir, d.name)] : []);
}

test('no emoji newer than Windows 10 supports', () => {
  const root = path.join(path.dirname(new URL(import.meta.url).pathname), '..');
  const bad = [];
  for (const f of [...files(path.join(root, 'src')), path.join(root, 'index.html'), path.join(root, 'css', 'style.css')]) {
    const s = fs.readFileSync(f, 'utf8');
    for (const ch of s) {
      const cp = ch.codePointAt(0);
      if (BANNED.some(([a, b]) => cp >= a && cp <= b)) bad.push(`${path.relative(root, f)}: ${ch} U+${cp.toString(16)}`);
    }
    for (const m of s.matchAll(/\p{Extended_Pictographic}️?(?:‍\p{Extended_Pictographic}️?)+/gu))
      if (!ZWJ_OK.has(m[0])) bad.push(`${path.relative(root, f)}: ZWJ sequence ${m[0]}`);
  }
  assert.deepEqual(bad, []);
});
