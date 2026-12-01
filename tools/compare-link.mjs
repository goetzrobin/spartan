import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

const root = createRequire(path.join(process.cwd(), 'package.json'));
const cli = createRequire(root.resolve('@angular/compiler-cli/package.json'));
const babel = cli('@babel/core');
const { createEs2015LinkerPlugin } = await import(root.resolve('@angular/compiler-cli/linker/babel'));
const fileSystem = {
	resolve: path.resolve,
	exists: fs.existsSync,
	dirname: path.dirname,
	relative: path.relative,
	readFile: fs.readFileSync,
};

for (const dir of process.argv.slice(2)) {
	let linked = 0;
	for (const name of fs.readdirSync(dir).filter((f) => f.endsWith('.js') || f.endsWith('.mjs'))) {
		const file = path.join(dir, name);
		const code = fs.readFileSync(file, 'utf8');
		if (!code.includes('ɵɵngDeclare')) continue;
		const out = babel.transformSync(code, {
			filename: file,
			babelrc: false,
			configFile: false,
			plugins: [createEs2015LinkerPlugin({ linkerJitMode: false, fileSystem })],
		});
		fs.writeFileSync(file, out.code);
		linked++;
	}
	console.log(`${dir}: linked ${linked}`);
}
