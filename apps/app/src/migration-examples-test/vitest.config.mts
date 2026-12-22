import angular from '@analogjs/vite-plugin-angular';
import { nxViteTsPaths } from '@nx/vite/plugins/nx-tsconfig-paths.plugin';
import { playwright } from '@vitest/browser-playwright';
import { join } from 'node:path';
import { defineConfig } from 'vite';

/** The examples of the migration guide in a real browser, on the 2.0 libraries. The unit tests of the app run in jsdom. */
export default defineConfig({
	root: __dirname,
	plugins: [angular({ tsconfig: join(__dirname, 'tsconfig.browser.json') }), nxViteTsPaths()],
	server: { fs: { allow: ['../../../..'] } },
	test: {
		globals: true,
		setupFiles: ['../test-setup.ts'],
		include: ['*.browser.test.ts'],
		reporters: ['default'],
		browser: {
			enabled: true,
			headless: true,
			screenshotFailures: false,
			provider: playwright(),
			instances: [{ browser: 'chromium' }],
		},
	},
	cacheDir: '../../../../node_modules/.vitest/migration-examples',
});
