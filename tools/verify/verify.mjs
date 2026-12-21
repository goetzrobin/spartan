#!/usr/bin/env node

import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { affectedComponents, listComponents, listPageOnlyTitles, parseStatus, storyTitlesOf } from './lib/affected.mjs';
import { groupUnits, joinResults } from './lib/groups.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const node = process.execPath;

function git(...args) {
	return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' }).trim();
}

function changedFiles(base) {
	const mergeBase = git('merge-base', base, 'HEAD');
	const committed = git('diff', '--name-only', mergeBase, 'HEAD');
	// `git status --porcelain` lines can start with a space, so this output must not be trimmed.
	const status = execFileSync('git', ['status', '--porcelain', '--untracked-files=all'], {
		cwd: ROOT,
		encoding: 'utf8',
	});
	const working = parseStatus(status);
	return [...new Set([...committed.split('\n').filter(Boolean), ...working])].sort();
}

function run(label, command, args, options = {}) {
	console.log(`\n▸ ${label}`);
	const started = Date.now();
	const result = spawnSync(command, args, { cwd: ROOT, stdio: 'inherit', ...options });
	console.log(`  ${result.status === 0 ? 'ok' : 'FAILED'} in ${((Date.now() - started) / 1000).toFixed(1)}s`);
	return result.status === 0;
}

const argv = process.argv.slice(2);
const split = argv.indexOf('--');
const own = split > -1 ? argv.slice(0, split) : argv;
const passthrough = split > -1 ? argv.slice(split + 1) : [];
const flag = (name) => own.includes(name);
const value = (name) => (own.includes(name) ? own[own.indexOf(name) + 1] : undefined);
const named = own.filter((arg, index) => !arg.startsWith('--') && !['--base', '--pages'].includes(own[index - 1]));

const known = listComponents(ROOT);
let components;
let pageOnly = [];
let note = '';

if (flag('--all')) {
	components = known;
	pageOnly = listPageOnlyTitles(ROOT);
} else if (flag('--affected')) {
	const base = value('--base') ?? 'origin/main';
	const result = affectedComponents(ROOT, changedFiles(base));
	components = result.components;
	pageOnly = result.pages;
	note = result.all ? `everything, because of ${result.reasons['*'].join(', ')}` : '';
	if (flag('--list')) {
		const selected = new Set([
			...result.components.flatMap((component) => [component, ...storyTitlesOf(ROOT, component)]),
			...result.pages,
		]);
		const pageCount = testPages().filter((page) => selected.has(page.id.split('--')[0])).length;
		await printed(JSON.stringify({ ...result, pageCount }, null, 2));
		process.exit(0);
	}
} else {
	components = named;
	pageOnly = (value('--pages') ?? '').split(',').filter(Boolean);
	const unknown = components.filter((component) => !known.includes(component));
	if ((components.length === 0 && pageOnly.length === 0) || unknown.length > 0) {
		if (unknown.length > 0) console.error(`No tests for: ${unknown.join(', ')}`);
		console.error(
			`Usage: pnpm verify <component> [...] | --affected [--base <ref>] | --all\nComponents: ${known.join(', ')}`,
		);
		process.exit(2);
	}
}

if (flag('--list')) {
	await printed(JSON.stringify({ components, pages: pageOnly }, null, 2));
	process.exit(0);
}
if (components.length === 0 && pageOnly.length === 0) {
	console.log('No component is affected by the current changes. Nothing to verify.');
	process.exit(0);
}
console.log(
	`Verifying: ${[...components, ...pageOnly.map((title) => `${title} (page only)`)].join(', ')}${note ? ` (${note})` : ''}`,
);

const manifest = testPages();
const titles = new Set([
	...components.flatMap((component) => [component, ...storyTitlesOf(ROOT, component)]),
	...pageOnly,
]);
const stories = [
	...new Set(
		manifest
			.filter((page) => titles.has(page.id.split('--')[0]))
			.map((page) => path.basename(page.source, '.stories.ts')),
	),
].sort();
let ok = true;
if (stories.length > 0) {
	ok = run('Test pages match the stories', node, ['tools/verify/story-to-test-pages.mjs', ...stories, '--check']) && ok;
}
if (!ok) {
	console.error(
		'\nGenerated files are out of date. Re-run tools/verify/story-to-test-pages.mjs (see tools/verify/README.md) and commit the result.',
	);
	process.exit(1);
}

const pagesOf = (unitTitles) => manifest.filter((page) => unitTitles.includes(page.id.split('--')[0])).length;
const units = components.map((component) => {
	const unitTitles = [...new Set([component, ...storyTitlesOf(ROOT, component)])];
	return { dirs: [`src/${component}/`], titles: unitTitles, pages: pagesOf(unitTitles) };
});
for (const title of pageOnly) units.push({ dirs: [], titles: [title], pages: pagesOf([title]) });
const prebuilt = flag('--prebuilt');
if (flag('--zoneless')) process.env['VERIFY_ZONELESS'] = '1';
const useBuild = flag('--build') || prebuilt;
if (useBuild && !prebuilt) {
	const built = run('Production build of the test pages', 'pnpm', ['nx', 'build', 'app', '--skip-nx-cache'], {
		env: { ...process.env, VERIFY_BUILD: '1' },
	});
	if (!built) process.exit(1);
}
const groups = groupUnits(units, useBuild ? Infinity : Number(process.env['VERIFY_MAX_PAGES'] ?? 60));

const outDir = path.join(ROOT, 'dist/.playwright/ui-e2e');
const resultFiles = [];
if (existsSync(outDir)) {
	for (const name of readdirSync(outDir)) {
		if (/^(results|output|report)-\d+(\.json)?$/.test(name)) rmSync(path.join(outDir, name), { recursive: true });
	}
}
let testsPassed = true;
groups.forEach((group, index) => {
	const many = groups.length > 1;
	const label = many ? `Playwright tests, group ${index + 1} of ${groups.length}` : 'Playwright tests';
	const env = { ...process.env, VERIFY_TITLES: [...new Set(group.flatMap((unit) => unit.titles))].join(',') };
	if (useBuild) env['VERIFY_TARGET'] = 'build';
	const extra = [];
	if (many) {
		const results = path.join(outDir, `results-${index + 1}.json`);
		resultFiles.push(results);
		env['PLAYWRIGHT_JSON_OUTPUT_FILE'] = results;
		env['PLAYWRIGHT_HTML_OUTPUT_DIR'] = path.join(outDir, `report-${index + 1}`);
		extra.push('--output', path.join(outDir, `output-${index + 1}`));
	}
	const attempt = (attemptLabel) =>
		run(
			attemptLabel,
			node,
			[
				'node_modules/@playwright/test/cli.js',
				'test',
				'--config',
				'apps/ui-e2e/playwright.config.ts',
				...group.flatMap((unit) => unit.dirs),
				'src/_pages/',
				...extra,
				...passthrough,
			],
			{ env },
		);
	let passed = attempt(label);
	const resultsFile = env['PLAYWRIGHT_JSON_OUTPUT_FILE'] ?? path.join(outDir, 'results.json');
	if (!passed && existsSync(resultsFile) && readFileSync(resultsFile, 'utf8').includes('ERR_CONNECTION_REFUSED')) {
		console.log('  The dev server stopped answering during this group. Running the group once more.');
		passed = attempt(`${label}, second attempt`);
	}
	testsPassed = passed && testsPassed;
});
if (resultFiles.length > 0) {
	const found = resultFiles.filter((file) => existsSync(file));
	writeFileSync(path.join(outDir, 'results.json'), JSON.stringify(joinResults(found.map(readJson))));
}
run('Proof', node, ['tools/verify/proof.mjs']);
process.exit(testsPassed ? 0 : 1);

/** Resolves once the text has left the process: `process.exit` right after `console.log` cuts a pipe at 64 KiB. */
function printed(text) {
	return new Promise((resolve) => process.stdout.write(`${text}\n`, resolve));
}

function testPages() {
	const file = path.join(ROOT, 'apps/ui-e2e/test-pages.json');
	return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')).pages : [];
}

function readJson(file) {
	return JSON.parse(readFileSync(file, 'utf8'));
}
