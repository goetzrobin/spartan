import type { ExplorerParity, ExplorerTrace } from 'virtual:spartan-parity-traces';
import type { ExplorerTraceFilter } from './explorer-state';

export type {
	ExplorerInventory,
	ExplorerParity,
	ExplorerTrace,
	ExplorerTraceResult,
} from 'virtual:spartan-parity-traces';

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
