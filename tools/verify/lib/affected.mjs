import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';

const E2E_SRC = 'apps/ui-e2e/src';
const PAGES = 'apps/app/src/test-pages/pages/test';

const GLOBAL = [
	/^apps\/ui-e2e\/src\/support\//,
	/^apps\/ui-e2e\/playwright\.config\.ts$/,
	/^apps\/app\/src\/app\/app\.ts$/,
	/^apps\/app\/src\/(app\.config(\.server)?|main(\.server)?)\.ts$/,
	/^apps\/app\/src\/utils\/hydration-test-routes\.ts$/,
	/^apps\/app\/src\/app\/shared\/test\//,
	/^apps\/app\/src\/styles\.css$/,
	/^apps\/app\/(vite|nitro)\.config\.ts$/,
	/^apps\/app\/index\.html$/,
	/^libs\/registry\/src\/styles\//,
	/^tools\/verify\//,
	/^tsconfig\.base\.json$/,
	/^package\.json$/,
	/^pnpm-lock\.yaml$/,
	/^\.github\/workflows\/verify\.yml$/,
];

const IMPORT =
	/(?:import|export)\s[^'"]*?from\s*['"]([^'"]+)['"]|import\s*['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)/g;

export function listComponents(root) {
	const directory = path.join(root, E2E_SRC);
	if (!existsSync(directory)) return [];
	return readdirSync(directory, { withFileTypes: true })
		.filter((entry) => entry.isDirectory() && entry.name !== 'support' && !entry.name.startsWith('_'))
		.map((entry) => entry.name)
		.sort();
}

function walk(root, directory) {
	const absolute = path.join(root, directory);
	if (!existsSync(absolute)) return [];
	return readdirSync(absolute, { withFileTypes: true }).flatMap((entry) => {
		const relative = `${directory}/${entry.name}`;
		return entry.isDirectory() ? walk(root, relative) : [relative];
	});
}

function createResolver(root) {
	const config = JSON.parse(readFileSync(path.join(root, 'tsconfig.base.json'), 'utf8'));
	const paths = config.compilerOptions?.paths ?? {};
	const candidates = (base) => [base, `${base}.ts`, `${base}/index.ts`];

	return (specifier, fromFile) => {
		if (specifier.startsWith('.')) {
			const base = path.posix.join(path.posix.dirname(fromFile), specifier);
			return candidates(base).find((file) => {
				const absolute = path.join(root, file);
				return existsSync(absolute) && statSync(absolute).isFile();
			});
		}
		const target = paths[specifier]?.[0];
		return target && existsSync(path.join(root, target)) ? target : undefined;
	};
}

export function storyTitlesOf(root, component) {
	const titles = new Set();
	for (const file of walk(root, `${E2E_SRC}/${component}`)) {
		const text = readFileSync(path.join(root, file), 'utf8');
		for (const match of text.matchAll(/gotoStory\(\s*page\s*,\s*['"`]([a-z0-9-]+?)--/g)) titles.add(match[1]);
	}
	return [...titles].sort();
}

function reach(root, entryFiles, resolve) {
	const seen = new Set();
	const queue = entryFiles.filter((file) => /\.(ts|mts|js|mjs)$/.test(file));
	while (queue.length > 0) {
		const file = queue.pop();
		if (seen.has(file)) continue;
		seen.add(file);
		const text = readFileSync(path.join(root, file), 'utf8');
		for (const match of text.matchAll(IMPORT)) {
			const resolved = resolve(match[1] ?? match[2] ?? match[3], file);
			if (resolved && !seen.has(resolved)) queue.push(resolved);
		}
	}
	return seen;
}

export function closureOf(root, component, resolve = createResolver(root)) {
	const pageFolders = new Set([component, ...storyTitlesOf(root, component)]);
	return reach(
		root,
		[
			...[...pageFolders].flatMap((folder) => walk(root, `${PAGES}/${folder}`)),
			...walk(root, `${E2E_SRC}/${component}`),
		],
		resolve,
	);
}

export function listPageOnlyTitles(root) {
	const directory = path.join(root, PAGES);
	if (!existsSync(directory)) return [];
	const claimed = new Set(listComponents(root).flatMap((component) => [component, ...storyTitlesOf(root, component)]));
	return readdirSync(directory, { withFileTypes: true })
		.filter((entry) => entry.isDirectory() && !claimed.has(entry.name))
		.map((entry) => entry.name)
		.sort();
}

function hitsIn(closure, changedFiles) {
	const directories = new Set([...closure].map((file) => path.posix.dirname(file)));
	return changedFiles.filter(
		(file) => closure.has(file) || (!/\.(ts|mts|js|mjs)$/.test(file) && directories.has(path.posix.dirname(file))),
	);
}

export function affectedComponents(root, changedFiles) {
	const components = listComponents(root);
	const pageOnly = listPageOnlyTitles(root);
	const globalHits = changedFiles.filter((file) => GLOBAL.some((pattern) => pattern.test(file)));
	if (globalHits.length > 0) return { all: true, components, pages: pageOnly, reasons: { '*': globalHits } };

	const resolve = createResolver(root);
	const reasons = {};
	for (const component of components) {
		const hits = hitsIn(closureOf(root, component, resolve), changedFiles);
		if (hits.length > 0) reasons[component] = hits;
	}
	const pages = [];
	for (const title of pageOnly) {
		const hits = hitsIn(reach(root, walk(root, `${PAGES}/${title}`), resolve), changedFiles);
		if (hits.length > 0) {
			pages.push(title);
			reasons[`page:${title}`] = hits;
		}
	}
	return {
		all: false,
		components: Object.keys(reasons)
			.filter((key) => !key.startsWith('page:'))
			.sort(),
		pages,
		reasons,
	};
}

export function parseStatus(output) {
	return output
		.split('\n')
		.filter((line) => line.length > 3)
		.map((line) =>
			line
				.slice(3)
				.replace(/^.* -> /, '')
				.replace(/^"|"$/g, ''),
		);
}
