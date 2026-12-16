import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { exportsOf } from '../library-exports.mjs';

const root = new URL('../../../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const api = (name) => JSON.parse(read(`apps/app/src/public/data/ui-api/${name}.json`))[name];

const ALIAS = /'\w+: (\w+)'/g;

/** The names that host directives give to inputs and outputs; the generated API leaves those of the CDK out. */
function aliasesOf(dir, kind) {
	const lib = new URL(`${dir}/src/lib/`, root);
	if (!existsSync(lib)) return [];
	return readdirSync(lib)
		.filter((file) => file.endsWith('.ts') && !file.endsWith('.spec.ts'))
		.flatMap((file) => [
			...readFileSync(new URL(file, lib), 'utf8').matchAll(new RegExp(`${kind}s: \\[([^\\]]*)\\]`, 'g')),
		])
		.flatMap(([, list]) => [...list.matchAll(ALIAS)].map(([, name]) => name));
}

const members = (lib, kind) =>
	Object.values(lib ?? {}).flatMap((part) => (part[`${kind}s`] ?? []).map((member) => member.name));
const selectors = (lib) =>
	Object.values(lib ?? {}).flatMap((part) => [
		...[...part.selector.matchAll(/\[(\w+)\]/g)].map(([, name]) => name),
		...[...part.selector.matchAll(/(?:^|,)([a-z]+-[\w-]+)/g)].map(([, name]) => name),
	]);
const fromNames = (row) => [row.from, ...(row.aliases ?? [])].filter((name) => name !== null);
const toNames = (row) => [row.to, ...(row.toAliases ?? [])];
const unique = (names) => [...new Set(names)];

for (const component of ['hover-card', 'context-menu', 'dropdown-menu', 'menubar']) {
	describe(`${component} 1.x migration map`, () => {
		const { rows, by } = JSON.parse(read(`libs/cli/src/generators/healthcheck/migrations/${component}-1x.json`));
		const old = api(component);
		const next = api(`${component}-next`);
		const rowsOf = (kind) => rows.filter((row) => row.kind === kind);
		const namesOf = (kind) => new Set(rowsOf(kind).flatMap(fromNames));

		it('gives every row a unique id, a known way to migrate, a note and a step where a person acts', () => {
			assert.deepEqual(
				rows.map((row) => row.id),
				unique(rows.map((row) => row.id)),
			);
			for (const row of rows) {
				assert.ok(Object.hasOwn(by, row.by), `${row.id}: by "${row.by}"`);
				assert.ok(row.note, `${row.id} has no note`);
				if (row.by === 'agent') assert.ok(row.step, `${row.id} has no step`);
			}
		});

		for (const kind of ['input', 'output']) {
			it(`has a row for every 1.x ${kind}`, () => {
				const known = unique(
					['brain', 'helm'].flatMap((lib) => [
						...members(old[lib], kind),
						...aliasesOf(`libs/${lib}/${component}`, kind),
					]),
				);
				// A trigger that takes a template has an input with the name of its selector.
				const mapped = new Set([...namesOf(kind), ...namesOf('selector')]);
				assert.deepEqual(
					known.filter((name) => !mapped.has(name)),
					[],
				);
			});

			it(`sends every ${kind} to a name that 2.0 has`, () => {
				const known = new Set(
					['brain', 'helm'].flatMap((lib) => [...members(next[lib], 'input'), ...members(next[lib], 'output')]),
				);
				const unknown = rowsOf(kind)
					.filter((row) => row.to !== null && !toNames(row).every((name) => known.has(name)))
					.map((row) => `${row.id}: ${toNames(row)}`);
				assert.deepEqual(unknown, []);
			});
		}

		it('has a row for every exported name that 2.0 does not have', () => {
			const mapped = namesOf('symbol');
			for (const lib of ['brain', 'helm']) {
				const kept = exportsOf(`libs/${lib}/${component}-next`);
				const missing = [...exportsOf(`libs/${lib}/${component}`)].filter(
					(name) => !kept.has(name) && !mapped.has(name),
				);
				assert.deepEqual(missing, [], `${lib} exports with no row`);
			}
		});

		it('sends every exported name to a name that 2.0 exports', () => {
			const kept = new Set(['brain', 'helm'].flatMap((lib) => [...exportsOf(`libs/${lib}/${component}-next`)]));
			const unknown = rowsOf('symbol')
				.filter((row) => row.to !== null && !kept.has(row.to))
				.map((row) => `${row.id}: ${row.to}`);
			assert.deepEqual(unknown, []);
		});

		it('sends every selector to a selector that 2.0 has', () => {
			const known = new Set(['brain', 'helm'].flatMap((lib) => selectors(next[lib])));
			const unknown = rowsOf('selector')
				.filter((row) => row.to !== null && !toNames(row).every((name) => known.has(name)))
				.map((row) => `${row.id}: ${toNames(row)}`);
			assert.deepEqual(unknown, []);
		});
	});
}

for (const component of ['context-menu', 'dropdown-menu', 'menubar']) {
	it(`has a row in the ${component} map for every part of the 1.x dropdown menu that its content can use`, () => {
		const { rows } = JSON.parse(read(`libs/cli/src/generators/healthcheck/migrations/${component}-1x.json`));
		const mapped = new Set(rows.filter((row) => row.kind === 'selector').flatMap(fromNames));
		const internal = /(?:Cdk|FocusOnHover|hlmDropdownMenuTrigger)$/;
		const missing = unique(selectors(api('dropdown-menu').helm)).filter(
			(name) => !internal.test(name) && !mapped.has(name),
		);
		assert.deepEqual(missing, []);
	});
}
