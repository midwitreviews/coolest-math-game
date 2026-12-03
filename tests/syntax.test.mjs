// Every source file parses as an ES module (UI files aren't imported by the other tests).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'src');
const files = [];
(function walk(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else if (f.endsWith('.js')) files.push(p); } })(ROOT);

test('every src/*.js file parses as an ES module', () => {
  const bad = [];
  for (const f of files) {
    const r = spawnSync(process.execPath, ['--experimental-default-type=module', '--check', f], { encoding: 'utf8' });
    if (r.status !== 0) bad.push(`${path.relative(ROOT, f)}: ${(r.stderr.split('\n').find(l => l.includes('Error')) ?? r.stderr).trim()}`);
  }
  assert.deepEqual(bad, []);
});
