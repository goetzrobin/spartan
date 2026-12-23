import angular from '@analogjs/vite-plugin-angular';
import path from 'node:path';
import { build } from 'vite';
const here = import.meta.dirname;
process.env.NODE_ENV = 'production';
for (const v of process.argv[2]?.split(',') ?? ['classes', 'keep', 'host', 'hostfix'])
	for (const ssr of [false, true])
		await build({
			root: here,
			configFile: false,
			mode: 'production',
			logLevel: 'error',
			resolve: { alias: { '@dirs': path.join(here, `src/brk/${v}.ts`) } },
			plugins: angular({ tsconfig: path.join(here, 'tsconfig.json'), jit: false }),
			define: { ngDevMode: 'false', ngServerMode: String(ssr), ngJitMode: 'false' },
			ssr: { noExternal: true, target: 'node' },
			build: {
				ssr: ssr ? 'src/brk/server.ts' : false,
				outDir: `dist/brk-${v}${ssr ? '-ssr' : ''}`,
				emptyOutDir: true,
				target: 'es2022',
				minify: false,
				rollupOptions: {
					input: path.join(here, ssr ? 'src/brk/server.ts' : 'src/brk/main.ts'),
					output: { entryFileNames: 'main.mjs' },
				},
			},
		});
