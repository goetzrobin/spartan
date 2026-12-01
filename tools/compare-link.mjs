import { createRequire } from 'node:module';
import fs from 'node:fs'; import path from 'node:path';
const require = createRequire('/home/claude/spartan/package.json');
const babel = require('/home/claude/spartan/node_modules/.pnpm/@babel+core@7.29.13/node_modules/@babel/core');
const { createEs2015LinkerPlugin } = await import('/home/claude/spartan/node_modules/@angular/compiler-cli/bundles/linker/babel/index.js');
const dir = process.argv[2]; let n = 0;
for (const f of fs.readdirSync(dir).filter(f => (f.endsWith('.js') || f.endsWith('.mjs')))) {
  const file = path.join(dir, f); const code = fs.readFileSync(file, 'utf8');
  if (!code.includes('ɵɵngDeclare')) continue;
  const out = babel.transformSync(code, { filename: file, babelrc: false, configFile: false, compact: false, sourceMaps: false,
    plugins: [createEs2015LinkerPlugin({ linkerJitMode: false, fileSystem: { resolve: path.resolve, exists: fs.existsSync, dirname: path.dirname, relative: path.relative, readFile: fs.readFileSync } })] });
  fs.writeFileSync(file, out.code); n++;
}
console.log('linked', n);
