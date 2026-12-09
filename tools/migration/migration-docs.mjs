#!/usr/bin/env node
/**
 * Writes the data of the "Migrating to 2.0" docs page from the 1.x migration maps.
 *
 *   node tools/migration/migration-docs.mjs           rewrite the data file
 *   node tools/migration/migration-docs.mjs --check   exit 1 when the committed file is stale
 *
 * The maps are `libs/cli/src/generators/healthcheck/migrations/*-1x.json` (see the README next to
 * them). The page never copies a row by hand: it imports the file this script writes.
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import prettier from 'prettier';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const SELF = 'tools/migration/migration-docs.mjs';
export const MIGRATIONS_DIR = 'libs/cli/src/generators/healthcheck/migrations';
export const HEALTHCHECKS_DIR = 'libs/cli/src/generators/healthcheck/healthchecks';
export const DATA_FILE = 'apps/app/src/app/pages/(documentation)/documentation/(ui)/migrating-to-2.data.ts';

/** Who makes the change, in the order the page lists them. */
export const BY = ['agent', 'script', 'notice', 'nothing'];
const LIBS = ['brain', 'helm', 'both'];
const ROW_KEYS = ['id', 'kind', 'lib', 'from', 'to', 'by', 'note', 'step', 'aliases', 'toAliases'];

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

function entryPoints(value, file, key) {
	const ok =
		value !== null &&
		typeof value === 'object' &&
		isText(value.version) &&
		isTextOrNull(value.brain) &&
		isTextOrNull(value.helm);
	if (!ok) throw new Error(`${file}: "${key}" needs a version and a brain and helm entry point (or null).`);
	return { version: value.version, brain: value.brain, helm: value.helm };
}

/**
 * One map as the page shows it. Throws on anything the page could not show faithfully: a missing or
 * mistyped field, a `by` it does not know, a duplicate id, or a field this script has never seen
 * (so a new field is added here on purpose instead of being dropped without a word).
 */
export function toPrimitive(file, map, healthChecks = []) {
	if (!isText(map.component)) throw new Error(`${file}: "component" is missing.`);
	if (!Array.isArray(map.rows) || map.rows.length === 0) throw new Error(`${file}: "rows" is missing or empty.`);
	const seen = new Set();
	const rows = map.rows.map((row, index) => {
		const where = `${file}: row ${index + 1}${isText(row?.id) ? ` (${row.id})` : ''}`;
		if (row === null || typeof row !== 'object') throw new Error(`${where} is not an object.`);
		const unknown = Object.keys(row).filter((key) => !ROW_KEYS.includes(key));
		if (unknown.length > 0) throw new Error(`${where} has a field the docs page does not show: ${unknown.join(', ')}.`);
		for (const key of ['id', 'kind', 'note']) {
			if (!isText(row[key])) throw new Error(`${where} needs a "${key}".`);
		}
		if (seen.has(row.id)) throw new Error(`${where} repeats an id.`);
		seen.add(row.id);
		if (!LIBS.includes(row.lib)) throw new Error(`${where} has lib "${row.lib}"; expected ${LIBS.join(', ')}.`);
		if (!BY.includes(row.by)) throw new Error(`${where} has by "${row.by}"; expected ${BY.join(', ')}.`);
		if (!isTextOrNull(row.from) || !isTextOrNull(row.to)) throw new Error(`${where} needs "from" and "to" (or null).`);
		if (row.from === null && row.to === null) throw new Error(`${where} has neither "from" nor "to".`);
		if (row.step !== undefined && !isText(row.step)) throw new Error(`${where} has an empty "step".`);
		for (const key of ['aliases', 'toAliases']) {
			if (row[key] !== undefined && !isTextList(row[key])) throw new Error(`${where} has a bad "${key}".`);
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
		};
	});
	return {
		component: map.component,
		label: labelOf(map.component),
		from: entryPoints(map.from, file, 'from'),
		to: entryPoints(map.to, file, 'to'),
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
		if (name === undefined) throw new Error(`${HEALTHCHECKS_DIR}/${file}: reads a migration map but has no name.`);
		for (const map of maps) (found[map] ??= []).push(name);
	}
	return found;
}

/** Every `*-1x.json` map under `root`, as the page shows it, by component name. */
export function readPrimitives(root = ROOT) {
	const dir = path.join(root, MIGRATIONS_DIR);
	const healthChecks = readHealthChecks(root);
	const primitives = readdirSync(dir)
		.filter((file) => file.endsWith('-1x.json'))
		.sort()
		.map((file) => toPrimitive(file, JSON.parse(readFileSync(path.join(dir, file), 'utf8')), healthChecks[file]));
	const names = primitives.map((primitive) => primitive.component);
	const twice = names.find((name, index) => names.indexOf(name) !== index);
	if (twice !== undefined) throw new Error(`Two migration maps are for "${twice}".`);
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
	const config = (await prettier.resolveConfig(path.join(ROOT, DATA_FILE))) ?? {};
	return prettier.format(render(readPrimitives(root)), { ...config, filepath: absolute });
}

/** Writes the data file, or with `check` only compares it. Returns whether the file was (or is) stale. */
export async function run({ root = ROOT, check = false } = {}) {
	const content = await generate(root);
	const absolute = path.join(root, DATA_FILE);
	const stale = !existsSync(absolute) || readFileSync(absolute, 'utf8') !== content;
	if (stale && !check) writeFileSync(absolute, content);
	return stale;
}

async function main() {
	const args = process.argv.slice(2);
	const unknown = args.filter((argument) => argument !== '--check');
	if (unknown.length > 0) {
		console.error(`Usage: node ${SELF} [--check]`);
		process.exit(2);
	}
	const check = args.includes('--check');
	const stale = await run({ check });
	if (check && stale) {
		console.error(`migration-docs: ${DATA_FILE} is stale. Run \`pnpm migration-docs\` and commit it.`);
		process.exit(1);
	}
	console.log(check ? `${DATA_FILE} is up to date.` : stale ? `Wrote ${DATA_FILE}.` : `${DATA_FILE} is unchanged.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
	main().catch((error) => {
		console.error(`migration-docs: ${error.message}`);
		process.exit(1);
	});
}
