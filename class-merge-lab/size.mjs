import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
for (const v of process.argv.length > 2 ? process.argv.slice(2) : ['plain', 'current', 'lean', 'tnode', 'core']) {
	const b = readFileSync(`dist/${v}/main.mjs`);
	console.log(v, b.length, 'gzip', gzipSync(b).length);
}
