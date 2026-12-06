import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

const read = (path) => readFileSync(new URL(`../../../${path}`, import.meta.url), 'utf8');
const map = JSON.parse(read('libs/cli/src/generators/healthcheck/migrations/popover-1x.json'));
const api = (name) => JSON.parse(read(`apps/app/src/public/data/ui-api/${name}.json`))[name];
const old = api('popover');
const next = api('popover-next');

/** Names a module exports, following `export * from './lib/x'` one level down. */
function exportsOf(dir) {
	const names = new Set();
	const scan = (source) => {
		for (const [, name] of source.matchAll(/export (?:const|function|class|type|interface) (\w+)/g)) names.add(name);
		for (const [, list] of source.matchAll(/export (?:type )?\{([^}]+)\}/g)) {
			for (const name of list.split(',')) names.add(name.replace(/\btype\b/, '').trim());
		}
	};
	const index = read(`${dir}/src/index.ts`);
	scan(index);
	for (const [, file] of index.matchAll(/export \* from '\.\/(.+?)'/g)) scan(read(`${dir}/src/${file}.ts`));
	names.delete('');
	return names;
}

const members = (lib, kind) => Object.values(lib).flatMap((part) => (part[kind] ?? []).map((member) => member.name));
const rowsOf = (kind) => map.rows.filter((row) => row.kind === kind);
const covers = (row, lib) => row.lib === 'both' || row.lib === lib;
const fromNames = (row) => [row.from, ...(row.aliases ?? [])];
const toNames = (row) => [row.to, ...(row.toAliases ?? [])];

describe('popover 1.x migration map', () => {
	it('gives every row a unique id, a known kind and a known way to migrate', () => {
		const ids = map.rows.map((row) => row.id);
		assert.deepEqual(ids, [...new Set(ids)]);
		for (const row of map.rows) {
			assert.ok(Object.hasOwn(map.by, row.by), `${row.id}: by "${row.by}"`);
			assert.ok(['brain', 'helm', 'both'].includes(row.lib), `${row.id}: lib "${row.lib}"`);
			assert.ok(row.note, `${row.id} has no note`);
		}
	});

	it('gives every row an agent has to do a written step', () => {
		for (const row of map.rows.filter((row) => row.by === 'agent')) assert.ok(row.step, `${row.id} has no step`);
	});

	for (const lib of ['brain', 'helm']) {
		for (const kind of ['input', 'output']) {
			it(`has a row for every 1.x ${lib} ${kind}`, () => {
				const mapped = new Set(
					rowsOf(kind)
						.filter((row) => covers(row, lib))
						.flatMap(fromNames),
				);
				const missing = members(old[lib], `${kind}s`).filter((name) => !mapped.has(name));
				assert.deepEqual(missing, []);
			});

			it(`maps ${lib} ${kind}s only to names 2.0 has`, () => {
				const known = new Set([...members(next[lib], 'inputs'), ...members(next[lib], 'outputs')]);
				const unknown = rowsOf(kind)
					.filter((row) => covers(row, lib) && row.to !== null)
					.filter((row) => !toNames(row).some((name) => known.has(name)))
					.map((row) => `${row.id}: ${row.to}`);
				assert.deepEqual(unknown, []);
			});
		}
	}

	it('has no row for an input or output 1.x does not have', () => {
		const known = new Set(
			['brain', 'helm'].flatMap((lib) => [...members(old[lib], 'inputs'), ...members(old[lib], 'outputs')]),
		);
		const stale = [...rowsOf('input'), ...rowsOf('output')]
			.filter((row) => !fromNames(row).some((name) => known.has(name)))
			.map((row) => row.id);
		assert.deepEqual(stale, []);
	});

	it('accounts for every name the 1.x entry points export', () => {
		const symbols = new Set(rowsOf('symbol').flatMap(fromNames));
		for (const lib of ['brain', 'helm']) {
			const kept = exportsOf(`libs/${lib}/popover-next`);
			const missing = [...exportsOf(`libs/${lib}/popover`)].filter((name) => !kept.has(name) && !symbols.has(name));
			assert.deepEqual(missing, [], `${lib} exports with no row`);
		}
	});

	it('maps symbols only to names 2.0 exports', () => {
		const kept = new Set([...exportsOf('libs/brain/popover-next'), ...exportsOf('libs/helm/popover-next')]);
		const unknown = rowsOf('symbol')
			.filter((row) => row.to !== null && !kept.has(row.to))
			.map((row) => `${row.id}: ${row.to}`);
		assert.deepEqual(unknown, []);
	});
});
