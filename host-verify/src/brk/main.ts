import { provideZonelessChangeDetection } from '@angular/core';
import {
	bootstrapApplication,
	provideClientHydration,
	withI18nSupport,
	withIncrementalHydration,
} from '@angular/platform-browser';
import { NAME, providers } from '@dirs';
import { App } from './app';
import './localize';
(globalThis as any).__name = NAME;
const hydrate = (globalThis as any).__hydrate;
bootstrapApplication(App, {
	providers: [
		provideZonelessChangeDetection(),
		...(hydrate ? [provideClientHydration(withIncrementalHydration(), withI18nSupport())] : []),
		...providers,
	],
}).then(async (ref) => {
	await ref.whenStable();
	(globalThis as any).__ready = true;
});
