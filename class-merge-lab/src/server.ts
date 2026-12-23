import '@angular/compiler';
import { provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication, provideClientHydration } from '@angular/platform-browser';
import { provideServerRendering, renderApplication } from '@angular/platform-server';
import { providers } from '@variant';
import { App } from './app';
export const render = (document: string, initial: any) => {
	(globalThis as any).__initial = initial;
	return renderApplication(
		(context: any) =>
			bootstrapApplication(
				App,
				{
					providers: [
						provideZonelessChangeDetection(),
						provideServerRendering(),
						provideClientHydration(),
						...providers,
					],
				},
				context,
			),
		{ document, url: '/' },
	);
};
