import { resource, type ResourceRef } from '@angular/core';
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

/**
 * The parity traces of every inventory, from the module the build generates. It is a separate
 * chunk, loaded by the views that show traces, not by the explorer shell.
 */
export function injectExplorerParity(): ResourceRef<ExplorerParity | undefined> {
	return resource({ loader: () => import('virtual:spartan-parity-traces').then((module) => module.default) });
}
