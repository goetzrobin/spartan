import { chromium, firefox, webkit, type FullConfig } from '@playwright/test';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

type TestPage = { id: string; route: string };

const E2E_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

// The story the explorer spec (`_pages/explorer.spec.ts`) opens in its preview iframe, as the iframe requests it.
const EXPLORER_STORY_ROUTE = '/test/popover-next/default?explorer=1';

// The dev server compiles a route's modules on its first request, which makes the first test of a
// cold run slow. Before the tests start, open one story page of each component the run selects, so
// that work is done here. The built app (`VERIFY_TARGET=build`) has nothing to compile and skips it.
function routesToWarm(): string[] {
	const pages: TestPage[] = JSON.parse(readFileSync(path.join(E2E_ROOT, 'test-pages.json'), 'utf8')).pages;
	const fromTitles = process.env['VERIFY_TITLES']?.split(',').filter(Boolean) ?? [];
	const fromArgs = process.argv
		.map((arg) => /(?:^|[\\/])src[\\/]([a-z0-9-]+)(?:[\\/]|$)/.exec(arg)?.[1])
		.filter((dir): dir is string => dir !== undefined);
	const titles = [...new Set([...fromTitles, ...fromArgs])];
	return titles
		.map((title) => pages.find((page) => page.id.split('--')[0] === title)?.route)
		.filter((route): route is string => route !== undefined);
}

export default async function globalSetup(config: FullConfig): Promise<void> {
	const project = config.projects[0];
	const baseURL = project.use.baseURL ?? 'http://localhost:4200';
	const browserType = { chromium, firefox, webkit }[project.use.defaultBrowserType ?? 'chromium'];
	const browser = await browserType.launch({ channel: project.use.channel });
	try {
		const page = await browser.newPage();
		await page.goto(`${baseURL}/test`, { timeout: 240_000 });
		await page.locator('#test-root[data-test-ready]').waitFor({ timeout: 240_000 });
		if (process.env['VERIFY_TARGET'] !== 'build') {
			for (const route of [...routesToWarm(), EXPLORER_STORY_ROUTE]) {
				await page.goto(`${baseURL}${route}`, { timeout: 240_000 });
				await page.locator('#test-root[data-test-ready]').waitFor({ timeout: 240_000 });
			}
		}
	} finally {
		await browser.close();
	}
}
