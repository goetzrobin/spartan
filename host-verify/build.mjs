import angular from '@analogjs/vite-plugin-angular';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import { forkPlugin } from './fork-patch.mjs';
const here = path.dirname(fileURLToPath(import.meta.url));
process.env.NODE_ENV = 'production';
const only = process.argv.slice(2);
const variants = only.length ? only : ['plain', 'current', 'lean', 'tnode', 'core'];
for (const v of variants) {
	for (const ssr of [false, true]) {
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
			define: ssr
				? { ngServerMode: 'true', ngDevMode: 'false' }
				: { ngDevMode: 'false', ngServerMode: 'false', ngJitMode: 'false' },
			ssr: { noExternal: true, target: 'node' },
			build: {
				ssr: ssr ? 'src/server.ts' : false,
				outDir: `dist/${v}${ssr ? '-ssr' : ''}`,
				emptyOutDir: true,
				minify: !ssr,
				target: 'es2022',
				reportCompressedSize: false,
				rollupOptions: {
					input: path.join(here, ssr ? 'src/server.ts' : 'src/main.ts'),
					output: { entryFileNames: 'main.mjs' },
				},
			},
		});
	}
	console.log('built', v);
}
execFileSync(
	'node',
	['../node_modules/@tailwindcss/cli/dist/index.mjs', '-i', 'css/bench.css', '-o', 'dist/bench.css', '--minify'],
	{ cwd: here, stdio: 'inherit' },
);
