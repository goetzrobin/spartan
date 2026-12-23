import { ApplicationRef, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication, provideClientHydration } from '@angular/platform-browser';
import { NAME, providers } from '@variant';
import { App } from './app';
(globalThis as any).__name = NAME;
(globalThis as any).__start = async () => {
	const hydrate = !!(globalThis as any).__initial;
	const t = performance.now();
	const ref = await bootstrapApplication(App, {
		providers: [provideZonelessChangeDetection(), ...(hydrate ? [provideClientHydration()] : []), ...providers],
	});
	(globalThis as any).__ref = ref;
	await ref.whenStable();
	return performance.now() - t;
};
(globalThis as any).__tick = () => (globalThis as any).__ref.tick();
export { ApplicationRef };
