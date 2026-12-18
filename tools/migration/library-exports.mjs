import { existsSync, readFileSync } from 'node:fs';

const root = new URL('../../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');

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

/** Names the entry point of a library exports, for example of `libs/brain/popover`; none when it does not exist. */
export function exportsOf(dir) {
	const names = sourcesOf(`${dir}/src/index`).flatMap((source) => [
		...[...source.matchAll(/export (?:const|function|class|type|interface) (\w+)/g)].map(([, name]) => name),
		...[...source.matchAll(/export (?:type )?\{([^}]+)\}/g)].flatMap(([, list]) =>
			list.split(',').map((name) =>
				name
					.replace(/\btype\b/, '')
					.replace(/^.*\bas\b/s, '')
					.trim(),
			),
		),
	]);
	return new Set(names.filter(Boolean));
}
