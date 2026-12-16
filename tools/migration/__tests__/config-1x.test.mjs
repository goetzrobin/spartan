import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

const root = new URL('../../../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const MAPS = 'libs/cli/src/generators/healthcheck/migrations';
const CONFIG_NAME = /(?:Config|DefaultOptions)$/;

function sourcesOf(path) {
	const file = [`${path}.ts`, `${path}/index.ts`].find((candidate) => existsSync(new URL(candidate, root)));
	if (file === undefined) return [];
	const source = read(file);
	const dir = file.slice(0, file.lastIndexOf('/'));
	return [
		source,
		...[...source.matchAll(/export \* from '\.\/(.+?)'/g)].flatMap(([, next]) => sourcesOf(`${dir}/${next}`)),
	];
}

function exportsOf(dir) {
	const names = sourcesOf(`${dir}/src/index`).flatMap((source) => [
		...[...source.matchAll(/export (?:const|function|class|type|interface) (\w+)/g)].map(([, name]) => name),
		...[...source.matchAll(/export (?:type )?\{([^}]+)\}/g)].flatMap(([, list]) =>
			list.split(',').map((name) => name.replace(/\btype\b/, '').trim()),
		),
	]);
	return new Set(names.filter(Boolean));
}

const components = readdirSync(new URL(MAPS, root))
	.filter((file) => file.endsWith('-1x.json'))
	.map((file) => file.replace('-1x.json', ''));

describe('config names in the 1.x migration maps', () => {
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
