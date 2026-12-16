import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { exportsOf } from '../library-exports.mjs';

const root = new URL('../../../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const MAPS = 'libs/cli/src/generators/healthcheck/migrations';
const CONFIG_NAME = /(?:Config|DefaultOptions)$/;

const components = readdirSync(new URL(MAPS, root))
	.filter((file) => file.endsWith('-1x.json'))
	.map((file) => file.replace('-1x.json', ''));

describe('config names in the 1.x migration maps', () => {
	it('reads the maps of the overlays that take a config', () => {
		const overlays = ['context-menu', 'dialog', 'dropdown-menu', 'hover-card', 'menubar', 'popover', 'tooltip'];
		assert.deepEqual(
			overlays.filter((component) => !components.includes(component)),
			[],
		);
	});

	for (const component of components) {
		const { rows } = JSON.parse(read(`${MAPS}/${component}-1x.json`));
		const symbols = rows.filter((row) => row.kind === 'symbol' && row.from !== null);
		const next = new Set(['brain', 'helm'].flatMap((lib) => [...exportsOf(`libs/${lib}/${component}-next`)]));

		for (const lib of ['brain', 'helm']) {
			const names = [...exportsOf(`libs/${lib}/${component}`)].filter((name) => CONFIG_NAME.test(name));
			if (names.length === 0) continue;

			it(`has a row for every config name that ${lib} ${component} lost`, () => {
				const named = symbols.flatMap((row) => [row.from, ...(row.aliases ?? [])]).join(' ');
				const missing = names.filter((name) => !next.has(name) && !new RegExp(`\\b${name}\\b`).test(named));
				assert.deepEqual(missing, []);
			});
		}

		const targets = symbols.filter((row) => row.to !== null && CONFIG_NAME.test(row.from.split(' ')[0]));
		if (targets.length === 0) continue;

		it(`sends the config names of ${component} only to names that 2.0 exports`, () => {
			const unknown = targets.map((row) => row.to.split(/[\s,]/)[0]).filter((name) => !next.has(name));
			assert.deepEqual(unknown, []);
		});
	}
});
