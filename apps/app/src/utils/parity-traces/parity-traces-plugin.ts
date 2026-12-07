import * as path from 'node:path';
import { pathToFileURL } from 'node:url';
import type { Plugin } from 'vite';

/** The module the test explorer imports for the parity traces of every inventory. */
export const PARITY_TRACES_MODULE = 'virtual:spartan-parity-traces';
const RESOLVED = `\0${PARITY_TRACES_MODULE}`;

type TraceResult = 'done' | 'partial' | 'open' | 'waits' | 'out';

interface ParityModule {
	load(root: string): {
		readonly results: Record<string, readonly { id: string; title: string; area: string; result: TraceResult }[]>;
		readonly summaries: Record<string, { readonly total: { done: number; partial: number; open: number } }>;
	};
}

/**
 * Serves the parity scoreboard (`tools/parity`) to the test explorer at `/test` as a module, so the
 * traces it shows are the ones `pnpm parity` reports for the tree being built.
 */
export function parityTraces(root: string): Plugin {
	return {
		name: 'spartan-parity-traces',
		resolveId(source) {
			return source === PARITY_TRACES_MODULE ? RESOLVED : null;
		},
		async load(id) {
			if (id !== RESOLVED) return null;
			const parity = (await import(pathToFileURL(path.join(root, 'tools/parity/parity.mjs')).href)) as ParityModule;
			const { results, summaries } = parity.load(root);
			const inventories = Object.fromEntries(
				Object.entries(results).map(([name, traces]) => {
					const total = summaries[name].total;
					return [
						name,
						{
							done: total.done,
							total: total.done + total.partial + total.open,
							traces: traces.map(({ id, title, area, result }) => ({ id, title, area, result })),
						},
					];
				}),
			);
			return `export default ${JSON.stringify(inventories)};`;
		},
	};
}
