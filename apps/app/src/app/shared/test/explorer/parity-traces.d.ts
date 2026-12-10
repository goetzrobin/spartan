/**
 * Served by `parityTraces()` in `apps/app/vite.config.ts` (src/utils/parity-traces): every parity
 * inventory by name, with its traces.
 */
declare module 'virtual:spartan-parity-traces' {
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

	export type ExplorerParity = Readonly<Record<string, ExplorerInventory>>;

	const inventories: ExplorerParity;
	export default inventories;
}
