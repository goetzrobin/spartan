import { readFileSync } from 'node:fs';
import { glob } from 'tinyglobby';

const SPECS = 'apps/ui-e2e/src/**/*.hydration.spec.ts';
const ROUTE = /'(\/test\/[\w-]+\/[\w-]+)'/g;

/**
 * The test pages the hydration specs visit. The verify build prerenders them, so the browser
 * hydrates real server HTML there; every other test page stays a client-rendered page.
 */
export async function getHydrationTestRoutes(workspaceRoot: string): Promise<string[]> {
	const specs = await glob(SPECS, { cwd: workspaceRoot });
	const routes = new Set<string>();
	for (const spec of specs.sort()) {
		const found = [...readFileSync(`${workspaceRoot}/${spec}`, 'utf8').matchAll(ROUTE)].map((match) => match[1]);
		if (found.length === 0) {
			throw new Error(
				`${spec} names no test page. The verify build prerenders only the pages a hydration spec names, ` +
					"so this spec would get no server HTML to hydrate. Fix: `const ROUTE = '/test/<component>/<story>';`",
			);
		}
		for (const route of found) routes.add(route);
	}
	return [...routes];
}
