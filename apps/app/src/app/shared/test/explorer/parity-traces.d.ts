/** Served by `parityTraces()` in `apps/app/vite.config.ts` (src/utils/parity-traces). */
declare module 'virtual:spartan-parity-traces' {
	// An ambient module cannot `import type` a relative path, so the type is imported inline.
	// eslint-disable-next-line @typescript-eslint/consistent-type-imports
	const inventories: import('./explorer-parity').ExplorerParity;
	export default inventories;
}
