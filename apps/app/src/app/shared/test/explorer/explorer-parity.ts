import type { ExplorerTraceFilter } from './explorer-state';

/** What `pnpm parity` reports for one trace: `done` once every layer it needs has a tagged test. */
export type ExplorerTraceResult = 'done' | 'partial' | 'open' | 'waits' | 'out';

export interface ExplorerTrace {
	readonly id: string;
	readonly title: string;
	readonly area: string;
	readonly result: ExplorerTraceResult;
}

export interface ExplorerInventory {
	readonly done: number;
	readonly total: number;
	readonly traces: readonly ExplorerTrace[];
}

/** Every parity inventory by name, as the `virtual:spartan-parity-traces` module serves it. */
export type ExplorerParity = Readonly<Record<string, ExplorerInventory>>;

export function filterExplorerTraces(
	traces: readonly ExplorerTrace[],
	filter: ExplorerTraceFilter,
): readonly ExplorerTrace[] {
	switch (filter) {
		case 'all':
			return traces;
		case 'done':
			return traces.filter((trace) => trace.result === 'done');
		case 'open':
			return traces.filter((trace) => trace.result === 'open' || trace.result === 'partial');
	}
}

export function loadExplorerParity(): Promise<ExplorerParity> {
	return import('virtual:spartan-parity-traces').then((module) => module.default);
}
