#!/usr/bin/env node
/**
 * Writes the data of the "Migrating to 2.0" docs page from the 1.x migration maps, and the code
 * examples of the maps from the files that are compiled and tested.
 *
 *   node tools/migration/migration-docs.mjs           rewrite the generated files
 *   node tools/migration/migration-docs.mjs --check   exit 1 when a committed file is stale
 *
 * The maps are `libs/cli/src/generators/healthcheck/migrations/*-1x.json` (see the README next to
 * them). The page never copies a row by hand: it imports the file this script writes. A row with an
 * `example` shows `<name>.before.ts` and `<name>.after.ts` of `apps/app/src/migration-examples/<component>`;
 * the health checks read the same text from `migrations/examples/<component>-1x.json`. A file of a pair
 * without the other, an example no row names and a JSON file without examples are problems, too.
 * The rows that the three menus share come from `menu-rows.json`, and this script writes them into the maps.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import prettier from 'prettier';
import { menuMaps } from './menu-rows.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const SELF = 'tools/migration/migration-docs.mjs';
export const MIGRATIONS_DIR = 'libs/cli/src/generators/healthcheck/migrations';
export const HEALTHCHECKS_DIR = 'libs/cli/src/generators/healthcheck/healthchecks';
export const EXAMPLES_DIR = 'apps/app/src/migration-examples';
export const EXAMPLES_OUT = `${MIGRATIONS_DIR}/examples`;
export const DATA_FILE = 'apps/app/src/app/pages/(documentation)/documentation/(ui)/migrating-to-2.data.ts';

/** Who makes the change, in the order the page lists them. */
export const BY = ['agent', 'script', 'notice', 'nothing'];
const LIBS = ['brain', 'helm', 'both'];
const ROW_KEYS = ['id', 'kind', 'lib', 'from', 'to', 'by', 'note', 'step', 'example', 'aliases', 'toAliases'];

const isText = (value) => typeof value === 'string' && value.trim() !== '';
const isTextOrNull = (value) => value === null || isText(value);
const isTextList = (value) => Array.isArray(value) && value.length > 0 && value.every(isText);

/** `dropdown-menu` becomes `Dropdown Menu`. */
export function labelOf(component) {
	return component
		.split('-')
		.map((word) => word.charAt(0).toUpperCase() + word.slice(1))
		.join(' ');
}

/**
 * Where a row sits in its primitive's table: behaviour changes somebody has to read or act on
 * (`notice` and `agent`) come first, then everything else by who acts, as in `BY`.
 */
export function rankOf(row) {
	if (row.kind === 'behaviour' && (row.by === 'notice' || row.by === 'agent')) return 0;
	return 1 + BY.indexOf(row.by);
}

/** The rows in page order. Rows of the same rank keep the order of the map. */
export function orderRows(rows) {
	return rows
		.map((row, index) => ({ row, index }))
		.sort((a, b) => rankOf(a.row) - rankOf(b.row) || a.index - b.index)
		.map(({ row }) => row);
}

/** A problem with a map: `<where>: <what>. <why>. Fix: <step>`. */
function problem(where, what, fix) {
	return `${where}: ${what}. The migration docs page cannot show it faithfully. Fix: ${fix}.`;
}

/** Every problem of several maps, one per line. */
export class MigrationMapError extends Error {
	constructor(problems) {
		super(problems.join('\n'));
		this.name = 'MigrationMapError';
		this.problems = problems;
	}
}

function entryPoints(value, file, key, problems) {
	const ok =
		value !== null &&
		typeof value === 'object' &&
		isText(value.version) &&
		isTextOrNull(value.brain) &&
		isTextOrNull(value.helm);
	if (!ok) {
		problems.push(
			problem(
				file,
				`"${key}" needs a version and a brain and helm entry point`,
				`write \`"${key}": { "version": "...", "brain": "..." | null, "helm": "..." | null }\``,
			),
		);
		return undefined;
	}
	return { version: value.version, brain: value.brain, helm: value.helm };
}

/** The problems of one row; none means the page can show it. */
function rowProblems(row, where, seen) {
	if (row === null || typeof row !== 'object') {
		return [problem(where, 'the row is not an object', `write the row as \`{ "id": "...", ... }\``)];
	}
	const problems = [];
	const unknown = Object.keys(row).filter((key) => !ROW_KEYS.includes(key));
	if (unknown.length > 0) {
		problems.push(
			problem(
				where,
				`the row has a field the docs page does not show: ${unknown.join(', ')}`,
				`remove it, or teach \`${SELF}\` to show it`,
			),
		);
	}
	for (const key of ['id', 'kind', 'note']) {
		if (!isText(row[key])) problems.push(problem(where, `the row needs a "${key}"`, `add a non-empty \`"${key}"\``));
	}
	if (isText(row.id)) {
		if (seen.has(row.id)) {
			problems.push(problem(where, 'the row repeats an id', `give it an id no other row has, not \`${row.id}\``));
		}
		seen.add(row.id);
	}
	if (!LIBS.includes(row.lib)) {
		problems.push(problem(where, `the row has lib "${row.lib}"`, `use one of \`${LIBS.join('`, `')}\``));
	}
	if (!BY.includes(row.by)) {
		problems.push(problem(where, `the row has by "${row.by}"`, `use one of \`${BY.join('`, `')}\``));
	}
	if (!isTextOrNull(row.from) || !isTextOrNull(row.to)) {
		problems.push(problem(where, 'the row needs "from" and "to"', 'give each a string, or `null`'));
	} else if (row.from === null && row.to === null) {
		problems.push(
			problem(where, 'the row has neither "from" nor "to"', 'give at least one of `from` and `to` a string'),
		);
	}
	if (row.step !== undefined && !isText(row.step)) {
		problems.push(problem(where, 'the row has an empty "step"', 'write the step, or remove `"step"`'));
	}
	if (row.example !== undefined && !isText(row.example)) {
		problems.push(problem(where, 'the row has an empty "example"', 'name an example, or remove `"example"`'));
	}
	for (const key of ['aliases', 'toAliases']) {
		if (row[key] !== undefined && !isTextList(row[key])) {
			problems.push(
				problem(where, `the row has a bad "${key}"`, `make \`"${key}"\` a non-empty list of strings, or remove it`),
			);
		}
	}
	return problems;
}

/**
 * One map as the page shows it. Throws a `MigrationMapError` listing every problem of the map: a
 * missing or mistyped field, a `by` it does not know, a duplicate id, or a field this script has never
 * seen (so a new field is added here on purpose instead of being dropped without a word).
 */
export function toPrimitive(file, map, healthChecks = [], examples = {}) {
	const problems = [];
	if (!isText(map.component)) problems.push(problem(file, '"component" is missing', 'add `"component": "<name>"`'));
	if (!Array.isArray(map.rows) || map.rows.length === 0) {
		problems.push(problem(file, '"rows" is missing or empty', 'add at least one row to `"rows"`'));
	}
	const seen = new Set();
	const rows = (Array.isArray(map.rows) ? map.rows : []).map((row, index) => {
		const where = `${file}: row ${index + 1}${isText(row?.id) ? ` (${row.id})` : ''}`;
		problems.push(...rowProblems(row, where, seen));
		if (row === null || typeof row !== 'object') return row;
		const example = isText(row.example) ? examples[row.example] : undefined;
		if (isText(row.example) && example === undefined) {
			const files = `${EXAMPLES_DIR}/${map.component}/${row.example}`;
			problems.push(
				problem(
					where,
					`the row names the example "${row.example}", which is not there`,
					`add \`${files}.before.ts\` and \`${files}.after.ts\``,
				),
			);
		}
		return {
			id: row.id,
			kind: row.kind,
			lib: row.lib,
			from: row.from,
			...(row.aliases ? { aliases: row.aliases } : {}),
			to: row.to,
			...(row.toAliases ? { toAliases: row.toAliases } : {}),
			by: row.by,
			note: row.note,
			...(row.step ? { step: row.step } : {}),
			...(example ? { example } : {}),
		};
	});
	const from = entryPoints(map.from, file, 'from', problems);
	const to = entryPoints(map.to, file, 'to', problems);
	if (problems.length > 0) throw new MigrationMapError(problems);
	return {
		component: map.component,
		label: labelOf(map.component),
		from,
		to,
		healthChecks: [...healthChecks].sort((a, b) => a.localeCompare(b)),
		rows: orderRows(rows),
	};
}

/**
 * The health checks that read each map, `{ 'popover-1x.json': ['Popover 2.0'] }`: every health check
 * source that imports the map, by the `name` it registers under.
 */
export function readHealthChecks(root = ROOT) {
	const dir = path.join(root, HEALTHCHECKS_DIR);
	const found = {};
	if (!existsSync(dir)) return found;
	for (const file of readdirSync(dir).sort()) {
		if (!file.endsWith('.ts') || file.endsWith('.spec.ts')) continue;
		const source = readFileSync(path.join(dir, file), 'utf8');
		const maps = [...source.matchAll(/from '\.\.\/migrations\/([\w-]+-1x\.json)'/g)].map((match) => match[1]);
		if (maps.length === 0) continue;
		const name = source.match(/^\tname: '([^']+)',$/m)?.[1];
		if (name === undefined) {
			throw new MigrationMapError([
				`${HEALTHCHECKS_DIR}/${file}: the health check reads a migration map but has no name. ` +
					'The docs page lists the health checks of a map by name. ' +
					"Fix: give the health check a `name: '...'` line.",
			]);
		}
		for (const map of maps) (found[map] ??= []).push(name);
	}
	return found;
}

/** The examples of a component, `{ 'own-message': { before, after } }`: a name with both files. */
export function readExamples(component, root = ROOT) {
	const dir = path.join(root, EXAMPLES_DIR, component);
	if (!existsSync(dir)) return {};
	const read = (name, side) => readFileSync(path.join(dir, `${name}.${side}.ts`), 'utf8');
	return Object.fromEntries(
		readdirSync(dir)
			.filter(
				(file) => file.endsWith('.before.ts') && existsSync(path.join(dir, file.replace(/before\.ts$/, 'after.ts'))),
			)
			.sort()
			.map((file) => file.replace(/\.before\.ts$/, ''))
			.map((name) => [name, { before: read(name, 'before'), after: read(name, 'after') }]),
	);
}

const directories = (dir) =>
	existsSync(dir)
		? readdirSync(dir, { withFileTypes: true })
				.filter((entry) => entry.isDirectory())
				.map((entry) => entry.name)
				.sort()
		: [];

/** A `before` or `after` file without the other one, and a generated examples file without a source. */
function exampleFileProblems(root) {
	const problems = [];
	const components = directories(path.join(root, EXAMPLES_DIR));
	for (const component of components) {
		const files = readdirSync(path.join(root, EXAMPLES_DIR, component)).sort();
		for (const file of files) {
			const [, name, side] = file.match(/^(.+)\.(before|after)\.ts$/) ?? [];
			if (name === undefined) continue;
			const other = `${name}.${side === 'before' ? 'after' : 'before'}.ts`;
			if (files.includes(other)) continue;
			const where = `${EXAMPLES_DIR}/${component}`;
			problems.push(problem(`${where}/${file}`, `\`${other}\` is missing`, `add \`${where}/${other}\``));
		}
	}
	const out = path.join(root, EXAMPLES_OUT);
	for (const file of existsSync(out) ? readdirSync(out).sort() : []) {
		const component = file.replace(/-1x\.json$/, '');
		if (file.endsWith('-1x.json') && components.includes(component)) continue;
		problems.push(
			problem(
				`${EXAMPLES_OUT}/${file}`,
				'the generated file has no examples',
				`delete it, or add the examples to \`${EXAMPLES_DIR}/${component}\``,
			),
		);
	}
	return problems;
}

/** The examples that no row of their map names, given the names each component uses. */
function unusedExampleProblems(used, root) {
	return directories(path.join(root, EXAMPLES_DIR)).flatMap((component) =>
		Object.keys(readExamples(component, root))
			.filter((name) => !used.get(component)?.has(name))
			.map((name) =>
				problem(
					`${EXAMPLES_DIR}/${component}/${name}`,
					`no row of \`${component}-1x.json\` names the example "${name}"`,
					`add \`"example": "${name}"\` to its row, or delete the example`,
				),
			),
	);
}

/**
 * Every `*-1x.json` map under `root`, as the page shows it, by component name. Throws a
 * `MigrationMapError` listing the problems of every map, not only the first.
 */
export function readPrimitives(root = ROOT) {
	const dir = path.join(root, MIGRATIONS_DIR);
	const healthChecks = readHealthChecks(root);
	const problems = [];
	const primitives = [];
	const used = new Map();
	for (const file of readdirSync(dir)
		.filter((name) => name.endsWith('-1x.json'))
		.sort()) {
		try {
			const map = JSON.parse(readFileSync(path.join(dir, file), 'utf8'));
			const examples = isText(map.component) ? readExamples(map.component, root) : {};
			primitives.push(toPrimitive(file, map, healthChecks[file], examples));
			used.set(map.component, new Set(map.rows.map((row) => row.example)));
		} catch (error) {
			if (error instanceof MigrationMapError) problems.push(...error.problems);
			else if (error instanceof SyntaxError) {
				problems.push(problem(file, `the map is not valid JSON (${error.message})`, `correct the JSON in \`${file}\``));
			} else throw error;
		}
	}
	const names = primitives.map((primitive) => primitive.component);
	for (const twice of new Set(names.filter((name, index) => names.indexOf(name) !== index))) {
		problems.push(
			problem(MIGRATIONS_DIR, `two migration maps are for "${twice}"`, `merge them into one \`${twice}-1x.json\``),
		);
	}
	if (problems.length === 0) problems.push(...unusedExampleProblems(used, root));
	problems.push(...exampleFileProblems(root));
	if (problems.length > 0) throw new MigrationMapError(problems);
	return primitives.sort((a, b) => a.component.localeCompare(b.component));
}

/** The data file, before prettier. */
export function render(primitives) {
	return [
		`// Generated by \`pnpm migration-docs\` (${SELF}). Do not edit by hand.`,
		`// The rows come from ${MIGRATIONS_DIR}/*-1x.json; \`pnpm migration-docs --check\` fails when this file is stale.`,
		'',
		`export type MigrationBy = ${BY.map((by) => `'${by}'`).join(' | ')};`,
		'',
		'export type MigrationEntryPoints = { version: string; brain: string | null; helm: string | null };',
		'',
		'export type MigrationRow = {',
		'	id: string;',
		'	kind: string;',
		`	lib: ${LIBS.map((lib) => `'${lib}'`).join(' | ')};`,
		'	/** What a 1.x user wrote or saw; null when the row is new in 2.0. */',
		'	from: string | null;',
		'	/** The helm spelling of `from`, where it differs. */',
		'	aliases?: string[];',
		'	/** What it is in 2.0; null when 2.0 has no direct counterpart. */',
		'	to: string | null;',
		'	/** The helm spelling of `to`, where it differs. */',
		'	toAliases?: string[];',
		'	by: MigrationBy;',
		'	note: string;',
		'	step?: string;',
		'	/** The same part in 1.x and in 2.0. Both files are compiled and tested. */',
		'	example?: { before: string; after: string };',
		'};',
		'',
		'export type MigrationPrimitive = {',
		'	component: string;',
		'	label: string;',
		'	from: MigrationEntryPoints;',
		'	to: MigrationEntryPoints;',
		'	/** The health checks that read this map, by name. Empty when none does yet. */',
		'	healthChecks: string[];',
		'	rows: MigrationRow[];',
		'};',
		'',
		`export const MIGRATION_BY: MigrationBy[] = ${JSON.stringify(BY)};`,
		'',
		`export const MIGRATION_PRIMITIVES: MigrationPrimitive[] = ${JSON.stringify(primitives, null, '\t')};`,
		'',
	].join('\n');
}

/** The data file as it is committed: `render` through the repo's prettier config. */
export async function generate(root = ROOT) {
	const absolute = path.join(root, DATA_FILE);
	const config = await prettier.resolveConfig(path.join(ROOT, DATA_FILE));
	if (config === null) {
		throw new MigrationMapError([
			`${DATA_FILE}: no prettier config applies to the data file. ` +
				'Without it the file would be written in a format `--check` never matches. ' +
				'Fix: restore the repo `.prettierrc`.',
		]);
	}
	return prettier.format(render(readPrimitives(root)), { ...config, filepath: absolute });
}

/** Every generated file by path: the data of the page, and the examples a health check reads. */
export async function generated(root = ROOT) {
	const files = { [DATA_FILE]: await generate(root) };
	const dir = path.join(root, EXAMPLES_DIR);
	for (const component of existsSync(dir) ? readdirSync(dir).sort() : []) {
		const file = `${EXAMPLES_OUT}/${component}-1x.json`;
		const config = await prettier.resolveConfig(path.join(ROOT, file));
		const text = JSON.stringify(readExamples(component, root));
		files[file] = await prettier.format(text, { ...config, filepath: path.join(root, file) });
	}
	return files;
}

/** The maps that take shared rows, by path. */
async function generatedMaps(root) {
	const files = {};
	for (const [file, map] of Object.entries(menuMaps(root, MIGRATIONS_DIR))) {
		const config = await prettier.resolveConfig(path.join(ROOT, file));
		files[file] = await prettier.format(JSON.stringify(map, null, '\t'), {
			...config,
			filepath: path.join(root, file),
		});
	}
	return files;
}

/** Writes the stale generated files, or with `check` only finds them. Returns their paths. */
export async function refresh({ root = ROOT, check = false } = {}) {
	const stale = [];
	const update = (files) => {
		for (const [file, content] of Object.entries(files)) {
			const absolute = path.join(root, file);
			if (existsSync(absolute) && readFileSync(absolute, 'utf8') === content) continue;
			stale.push(file);
			if (check) continue;
			mkdirSync(path.dirname(absolute), { recursive: true });
			writeFileSync(absolute, content);
		}
	};
	// The other files are made from the maps, so the maps come first.
	update(await generatedMaps(root));
	update(await generated(root));
	return stale;
}

/** Writes the generated files, or with `check` only compares them. Returns whether one was (or is) stale. */
export async function run(options = {}) {
	return (await refresh(options)).length > 0;
}

/** What `--check` prints when a generated file is stale. */
export function staleMessage(files = [DATA_FILE]) {
	const names = files.join(' and ');
	return `migration-docs: ${names} is stale. It is generated from the migration maps and their examples. Fix: run \`pnpm migration-docs\` and commit \`${names}\`.`;
}

async function main() {
	const args = process.argv.slice(2);
	const unknown = args.filter((argument) => argument !== '--check');
	if (unknown.length > 0) {
		console.error(
			`migration-docs: unknown argument ${unknown.join(', ')}. The script takes only --check. Fix: run \`node ${SELF} [--check]\`.`,
		);
		process.exit(2);
	}
	const check = args.includes('--check');
	const stale = await refresh({ check });
	if (check && stale.length > 0) {
		console.error(staleMessage(stale));
		process.exit(1);
	}
	if (stale.length > 0) console.log(`Wrote ${stale.join(' and ')}.`);
	else console.log(check ? 'The migration docs are up to date.' : 'The migration docs are unchanged.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
	main().catch((error) => {
		if (!(error instanceof MigrationMapError)) throw error;
		for (const line of error.problems) console.error(`migration-docs: ${line}`);
		process.exit(1);
	});
}
