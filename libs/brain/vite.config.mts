/// <reference types="vitest" />

import angular from '@analogjs/vite-plugin-angular';
import { nxViteTsPaths } from '@nx/vite/plugins/nx-tsconfig-paths.plugin';
import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vite';
import type { BrowserCommand } from 'vitest/node';

const BROWSERS = ['chromium', 'firefox', 'webkit'] as const;
const requestedBrowser = process.env['BRN_TEST_BROWSER'] ?? 'chromium';
const testBrowser = BROWSERS.find((browser) => browser === requestedBrowser);
if (!testBrowser) {
	throw new Error(`BRN_TEST_BROWSER must be one of ${BROWSERS.join(', ')}, not "${requestedBrowser}".`);
}

/**
 * Real mouse input at a point of the top-level page, through Playwright's mouse, so a spec can press, move and
 * release the same way in Chromium, Firefox and WebKit. A press and a release first move the mouse to the point.
 */
const brnMouse: BrowserCommand<[type: 'move' | 'down' | 'up', x: number, y: number]> = async (context, type, x, y) => {
	if (context.provider.name !== 'playwright') {
		throw new Error(`brnMouse needs the playwright provider, not ${context.provider.name}.`);
	}
	await context.page.mouse.move(x, y);
	if (type === 'down') await context.page.mouse.down();
	if (type === 'up') await context.page.mouse.up();
};

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
	// Pin the Vite root to this project so the @nx/vitest executor (which runs from the workspace
	// root) still resolves project-relative paths and the browser server serves from here.
	root: __dirname,
	// `nxViteTsPaths` resolves the `@spartan-ng/*` workspace aliases (tsconfig.base paths) to source.
	plugins: [angular(), nxViteTsPaths()],
	// Browser mode serves modules over HTTP; allow reaching the workspace-root pnpm store.
	server: {
		fs: {
			allow: ['../..'],
		},
	},
	test: {
		globals: true,
		// nx prints only the start of this suite's output in CI, so a failure there cannot be read from the
		// job log. The JUnit file carries every failure; the unit job prints and uploads it.
		reporters: process.env['CI'] ? ['default', ['junit', { outputFile: 'test-results/junit.xml' }]] : ['default'],
		projects: [
			{
				extends: true,
				test: {
					name: 'browser',
					setupFiles: ['src/test-setup.ts'],
					include: ['**/*.spec.ts'],
					exclude: ['**/node_modules/**', '**/*.server.spec.ts'],
					// A few sonner specs assert real-timer toast lifetimes (durations of seconds). Running test
					// files in parallel browser contexts starves those timers of CPU and skews the windows, so
					// serialize file execution; the timing specs dominate runtime regardless of parallelism.
					fileParallelism: false,
					// Real-browser testing via Playwright/Chromium - jsdom cannot faithfully exercise layout,
					// focus, pointer events or computed styles that these primitive specs rely on.
					browser: {
						enabled: true,
						headless: true,
						provider: playwright(
							testBrowser === 'firefox'
								? { launchOptions: { firefoxUserPrefs: { 'dom.w3c_touch_events.enabled': 1 } } }
								: {},
						),
						isolate: true,
						commands: { brnMouse },
						instances: [{ browser: testBrowser }],
					},
				},
			},
			{
				extends: true,
				test: {
					// Server rendering runs in Node with Angular's own server platform, the way SSR runs in an app.
					name: 'server',
					environment: 'node',
					setupFiles: ['src/test-setup.server.ts'],
					include: ['**/*.server.spec.ts'],
				},
			},
		],
	},
	define: {
		'import.meta.vitest': mode !== 'production',
	},
	cacheDir: '../../node_modules/.vitest/brain',
}));
