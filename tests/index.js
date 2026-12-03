// Lets `node --test tests/` work on Node versions that resolve a directory argument as a
// module: imports every *.test.mjs file in this folder.
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
for (const f of fs.readdirSync(__dirname).filter(f => f.endsWith('.test.mjs')).sort()) {
  import(pathToFileURL(path.join(__dirname, f)).href);
}
