import { gzipSync } from 'node:zlib'; import { readFileSync } from 'node:fs';
for (const v of (process.argv.length > 2 ? process.argv.slice(2) : ['plain','current','lean','tnode','core'])) { const b = readFileSync(`dist/${v}/main.mjs`); console.log(v, b.length, 'gzip', gzipSync(b).length); }
