#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { specFiles } from './check-shards.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const HEAP = '--max-old-space-size=6000';
const LAYERS = ['brain', 'helm'];
const TYPE_CONFIGS = ['libs/brain/tsconfig.lib.json', 'libs/brain/tsconfig.spec.json', 'libs/helm/tsconfig.spec.json'];

/**
 * The checks for one primitive, fastest first, each as a label and a command.
 * `specs` gives the spec files of one layer. Vitest gets each file by path, because a folder
 * name such as `menu-next` also matches `context-menu-next`.
 */
export function steps(primitive, specs) {
	const list = TYPE_CONFIGS.map((config) => ({
		label: `types of ${config}`,
		command: ['pnpm', 'exec', 'tsc', '-p', config, '--noEmit'],
	}));
	for (const layer of LAYERS) {
		const files = specs(layer);
		if (files.length === 0) continue;
		list.push({
			label: `${layer} tests of ${primitive} (${files.length} files)`,
			command: ['pnpm', 'exec', 'vitest', 'run', '--config', `libs/${layer}/vite.config.mts`, ...files],
		});
	}
	list.push(
		{ label: 'lint of brain and helm', command: ['pnpm', 'nx', 'run-many', '-t', 'lint', '-p', 'brain', 'helm'] },
		{ label: 'parity', command: ['pnpm', 'parity', '--all', '--check'] },
		{ label: 'format', command: ['pnpm', 'nx', 'format:check'] },
		{ label: 'ratchet (the slow one, several minutes)', command: ['pnpm', 'ratchet'] },
	);
	return list;
}

function main([primitive]) {
	if (!primitive) {
		console.error('Usage: pnpm check:primitive <folder name in libs/brain, for example menu-next>');
		return 2;
	}
	const folder = (layer) => path.join(ROOT, 'libs', layer, primitive);
	if (!LAYERS.some((layer) => existsSync(folder(layer)))) {
		console.error(
			`libs/brain/${primitive} and libs/helm/${primitive} do not exist. The name must be a folder name. Fix: use a name such as menu-next.`,
		);
		return 2;
	}
	const specs = (layer) => (existsSync(folder(layer)) ? specFiles(folder(layer), ROOT) : []);
	const env = { ...process.env, NODE_OPTIONS: [process.env.NODE_OPTIONS, HEAP].filter(Boolean).join(' ') };
	for (const { label, command } of steps(primitive, specs)) {
		console.log(`\n> ${label}: ${command.join(' ')}`);
		const [bin, ...args] = command;
		const { status } = spawnSync(bin, args, { cwd: ROOT, env, stdio: 'inherit' });
		if (status !== 0) {
			console.error(
				`\nThe check "${label}" failed. CI runs the same check. Fix: repair the errors above, then run this command again.`,
			);
			return 1;
		}
	}
	console.log(`\nAll local checks of ${primitive} passed. CI still runs the full suite.`);
	return 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
	process.exitCode = main(process.argv.slice(2));
}
