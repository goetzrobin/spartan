/// <reference types="vitest" />

import analog from '@analogjs/platform';
import angular from '@analogjs/vite-plugin-angular';
import { nxViteTsPaths } from '@nx/vite/plugins/nx-tsconfig-paths.plugin';
import { nitro } from 'nitro/vite';
import { writeFileSync } from 'node:fs';
import * as path from 'node:path';
import { visualizer } from 'rollup-plugin-visualizer';
import { type Plugin, defineConfig } from 'vite';
import tsconfigPaths from 'vite-tsconfig-paths';
import { docsMarkdown } from './src/utils/docs-markdown/docs-markdown-plugin';
import { getHydrationTestRoutes } from './src/utils/hydration-test-routes';
import { parityTraces } from './src/utils/parity-traces/parity-traces-plugin';
import { getPrerenderedRoutes } from './src/utils/prerender-routes';

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
	// `VERIFY_BUILD=1` builds only what the browser tests need: the production browser bundle, served
	// as plain files, with the test pages the hydration specs visit prerendered by the server bundle.
	// The prerendered docs pages are for the public site; building them takes several times as long
	// and about 6 GB of memory.
	const isVerifyBuild = !!process.env['VERIFY_BUILD'];
	const withTestPages = isVerifyBuild || !!process.env['TEST_PAGES'];
	// `VERIFY_ZONELESS=1` builds the browser app without zone.js, so the test pages run zoneless.
	const zoneless = !!process.env['VERIFY_ZONELESS'];
	const workspaceRoot = path.resolve(__dirname, '../..');
	// Nitro deletes the browser document once it prerenders; the verify build serves it for every
	// page that is not prerendered, so it is written back when prerendering is done.
	let browserDocument = '';

	return {
		root: __dirname,
		publicDir: 'src/public',
		// Strip TypeScript from the Nitro server routes. The Angular plugin compiles the app's .ts files;
		// without this, Analog turns Vite's own TS transform off and Nitro gets raw TS from src/server.
		oxc: { include: [/\/src\/server\/.*\.ts$/] },
		optimizeDeps: {
			include: [
				'@angular/common',
				'@angular/forms',
				'isomorphic-fetch',
				'@trpc/**/*',
				'h3',
				'ufo',
				'marked',
				'marked-gfm-heading-id',
				'marked-highlight',
				'prismjs/**/*',
				'@ng-icons/remixicon',
				'luxon',
				'@angular/cdk/portal',
				'@angular/cdk/observers',
				'@angular/cdk/listbox',
				'@angular/cdk/collections',
				'embla-carousel',
				'embla-carousel-autoplay',
				'embla-carousel-angular',
				'@angular/cdk/clipboard',
				'@angular/cdk/coercion',
				'@angular/cdk/keycodes',
				'@angular/cdk/observers/private',
				'@angular/cdk/platform',
				'@angular/cdk/stepper',
				'@angular/cdk/text-field',
				'@angular/forms/signals',
				'@angular/router/testing',
				'@floating-ui/dom',
				'@stackblitz/sdk',
				'@tanstack/angular-charts',
				'@tanstack/angular-table',
				'@tanstack/angular-virtual',
				'@tanstack/charts',
				'@tanstack/charts/scales/band',
				'@tanstack/charts/scales/linear',
				'@tanstack/charts/scales/point',
				'@tanstack/charts/tooltip',
				'zod',
			],
		},
		ssr: {
			noExternal: ['@spartan-ng/**', '@angular/cdk/**', '@ng-icons/**', 'ngx-scrollbar/**', '@trpc/server'],
		},
		build: {
			outDir: '../../dist/apps/app/client',
			// Skip computing gzip sizes for every chunk - it is only an informational report.
			reportCompressedSize: false,
			commonjsOptions: { transformMixedEsModules: true },
			target: ['es2020'],
			// The CSS target defaults to `target`. For es2020 browsers Lightning CSS rewrites logical
			// properties (`inset-inline-end`, `margin-inline-start`, ...) as left/right rules chosen by
			// `:lang()`, so an element under `dir="rtl"` in an English page keeps its left-to-right sides.
			// These are the browsers Tailwind CSS 4 supports, which all have logical properties.
			cssTarget: ['chrome111', 'edge111', 'firefox128', 'safari16.4'],
		},
		resolve: {
			alias: [
				{ find: '~', replacement: path.resolve(__dirname, './src') },
				...(zoneless ? [{ find: /^zone\.js$/, replacement: path.resolve(__dirname, 'src/no-zone.ts') }] : []),
			],
		},
		plugins: [
			tsconfigPaths(),
			parityTraces(path.resolve(__dirname, '../..')),
			docsMarkdown({
				pagesDir: path.resolve(__dirname, 'src/app/pages'),
				dataDir: path.resolve(__dirname, 'src/public/data'),
				siteUrl: 'https://www.spartan.ng',
			}),
			{
				name: 'custom-url-and-date-replacer', // replaced @rollup/plugin-replace given compatibility issues with latest vite
				transform(code, id) {
					try {
						if (id.endsWith('.js') || id.endsWith('.html')) {
							const transformedCode = code
								.replace(/http:\/\/127\.0\.0\.1:4200/g, 'https://www.spartan.ng')
								.replace(/__LASTMOD__/g, JSON.stringify(new Date().toISOString()));
							return {
								code: transformedCode,
								map: null,
							};
						}
					} catch (error) {
						console.error('Error in custom-url-and-date-replacer:', error);
						// Optionally rethrow or handle the error further
						throw error;
					}
					return null; // No transformation applied
				},
			},
			{
				// index.html preloads the Geist files by their path in node_modules, which the dev server
				// serves. The build gives each font a hashed name, so point the preloads at those files.
				name: 'spartan-font-preload',
				apply: 'build',
				transformIndexHtml: {
					order: 'post',
					handler(html, context) {
						const files = Object.keys(context.bundle ?? {});
						return html.replace(/\/node_modules\/@fontsource\/[^"]*\/([^"/]+)\.woff2/g, (source, name) => {
							const built = files.find((file) => path.basename(file).startsWith(`${name}-`) && file.endsWith('.woff2'));
							if (!built) throw new Error(`index.html preloads ${source}, which the stylesheet does not use`);
							return `/${built}`;
						});
					},
				},
			},
			{
				// Dev only. For a component without an encapsulation id (ViewEncapsulation.None, e.g. the
				// docs `Code` component) Angular requests its externalized styles as `<hash>.css?ngcomp&e=2`.
				// @analogjs/vite-plugin-angular 3.0.x serves only ids that contain `ngcomp=`, so that
				// stylesheet 404s and the browser logs a MIME type error on every docs page. Add the `=`
				// before Vite's own middlewares see the request. Remove once Analog matches bare `ngcomp`.
				name: 'spartan-ngcomp-without-encapsulation-id',
				apply: 'serve',
				configureServer(server) {
					server.middlewares.use((req, _res, next) => {
						if (req.url?.includes('?ngcomp&')) {
							req.url = req.url.replace('?ngcomp&', '?ngcomp=&');
						}
						next();
					});
				},
			},
			analog({
				ssr: true,
				static: isVerifyBuild,
				additionalPagesDirs: withTestPages ? ['/apps/app/src/test-pages/pages'] : [],
				content: {
					highlighter: 'prism',
				},
				prerender: {
					routes: async () => {
						if (isVerifyBuild) return await getHydrationTestRoutes(workspaceRoot);
						const staticRoutes = [
							'/',
							'/colors',

							'/documentation/introduction',
							'/documentation/changelog',
							'/documentation/about',

							'/documentation/installation',
							'/documentation/components-json',
							'/documentation/theming',
							'/documentation/dark-mode',
							'/documentation/configuration',
							'/documentation/cli',
							'/documentation/typography',
							'/documentation/typeset',
							'/documentation/figma',
							'/documentation/version-support',
							'/documentation/health-checks',
							'/documentation/update-guide',
							'/documentation/migrating-to-2',
							'/documentation/mcp',
							'/documentation/skills',
							'/documentation/rtl',
							'/documentation/styles',
							'/documentation/scroll-fade',
							'/documentation/shimmer',

							'/blocks/sidebar',
							'/blocks/calendar',
							'/blocks/login',
							'/blocks/signup',
							'/blocks/stepper',

							'/forms',
							'/forms/reactive-forms',
							'/forms/signal-forms',

							'/stack/overview',
							'/stack/technologies',
							'/stack/installation',

							'/typeset',
						];

						return await getPrerenderedRoutes(staticRoutes);
					},
					sitemap: {
						host: 'https://www.spartan.ng',
					},
				},
			}),
			angular(),
			// Analog's own Nitro integration (inside analog()) adds src/server, the public dir, the page
			// data endpoints and the prerender setup to this Nitro instance.
			nitro({
				logLevel: 4,
				plugins: [path.resolve(__dirname, 'src/server/plugins/dev-public-assets.ts')],
				prerender: {
					concurrency: 1,
				},
				hooks: isVerifyBuild
					? {
							'prerender:done': ({ failedRoutes }) => {
								if (failedRoutes.length > 0) {
									const routes = failedRoutes.map((route) => route.route).join(', ');
									throw new Error(
										`The verify build could not prerender ${routes}. The hydration specs need its server HTML. ` +
											'Fix: `VERIFY_BUILD=1 pnpm nx build app` and read the render error above.',
									);
								}
								if (browserDocument === '') {
									throw new Error(
										'The verify build has no browser index.html to write back. Every page that is not ' +
											'prerendered needs it. Fix: `VERIFY_BUILD=1 pnpm nx build app` and check the client build.',
									);
								}
								writeFileSync(path.join(workspaceRoot, 'dist/apps/app/analog/public/index.html'), browserDocument);
							},
						}
					: {},
			}),
			{
				name: 'spartan-verify-browser-document',
				apply: () => isVerifyBuild,
				writeBundle(_options, bundle) {
					const document = bundle['index.html'];
					if (this.environment.name === 'client' && document?.type === 'asset') {
						const { source } = document;
						browserDocument = typeof source === 'string' ? source : new TextDecoder().decode(source);
					}
				},
			},
			nxViteTsPaths(),
			// Bundle analysis is opt-in (ANALYZE=1) so it does not traverse the whole bundle on
			// every production build.
			...(process.env.ANALYZE ? [visualizer() as Plugin] : []),
		],
		test: {
			reporters: ['default'],
			coverage: {
				reportsDirectory: '../../coverage/apps/app',
				provider: 'v8',
			},
			globals: true,
			environment: 'jsdom',
			setupFiles: ['src/test-setup.ts'],
			include: ['**/*.spec.ts'],
			// Run the suite in a single forked process. The AppComponent smoke test boots the full app
			// shell, and the Analog/vite-plugin-angular transform of that deep import graph is heavy;
			// spawning a worker per core multiplied that footprint and intermittently OOM-crashed a
			// vitest worker in CI (exit 1, no output) when several nx projects tested in parallel. One
			// memory-bounded fork keeps the docs app's footprint predictable. The suite is tiny, so the
			// loss of intra-suite parallelism is negligible.
			pool: 'forks',
			poolOptions: {
				forks: {
					minForks: 1,
					maxForks: 1,
				},
			},
			cache: {
				dir: '../../node_modules/.vitest',
			},
		},
		define: {
			'import.meta.vitest': mode !== 'production',
			'import.meta.env.VITE_ZONELESS': JSON.stringify(zoneless),
		},
		server: {
			fs: {
				allow: ['../..'],
			},
		},
	};
});
