import angular from '@analogjs/vite-plugin-angular';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import { forkPlugin } from './fork-patch.mjs';
const here = path.dirname(fileURLToPath(import.meta.url));
process.env.NODE_ENV = 'production';
const entry = process.env.ENTRY ?? 'cases';
for (const v of process.argv.slice(2).length ? process.argv.slice(2) : ['plain', 'current', 'lean', 'tnode', 'core'])
	await build({
		root: here,
		configFile: false,
		mode: 'production',
		logLevel: 'warn',
		resolve: { alias: { '@variant': path.join(here, `src/variants/${v}.ts`) } },
		plugins: [
			...(v === 'core' ? [forkPlugin()] : []),
			...angular({ tsconfig: path.join(here, 'tsconfig.json'), jit: false }),
		],
		define: { ngDevMode: 'false', ngServerMode: 'false', ngJitMode: 'false' },
		build: {
			outDir: `dist/${entry}-${v}`,
			emptyOutDir: true,
			target: 'es2022',
			rollupOptions: { input: path.join(here, `src/${entry}.ts`), output: { entryFileNames: 'main.mjs' } },
		},
	});
