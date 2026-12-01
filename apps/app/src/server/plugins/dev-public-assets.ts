import { definePlugin } from 'nitro';

// Dev only. Nitro 3.0.261103-rc reads public files through `globalThis.__nitro_main__`, which it sets
// only in the bundled server (its `nitro:server-main` renderChunk hook). Under the Vite dev server
// nothing is bundled, so every server-side $fetch('/data/...') from a page data endpoint failed with
// "path argument must be a string". In dev the asset paths are absolute, so any module URL works.
// Remove this once Nitro sets the value in dev.
export default definePlugin(() => {
	const nitroGlobal = globalThis as { __nitro_main__?: string };
	if (import.meta.dev && !nitroGlobal.__nitro_main__) {
		nitroGlobal.__nitro_main__ = import.meta.url;
	}
});
