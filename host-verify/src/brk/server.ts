import '@angular/compiler';
import { provideZonelessChangeDetection } from '@angular/core';
import {
	bootstrapApplication,
	provideClientHydration,
	withI18nSupport,
	withIncrementalHydration,
} from '@angular/platform-browser';
import { provideServerRendering, renderApplication } from '@angular/platform-server';
import { providers } from '@dirs';
import { App } from './app';
import './localize';
export const render = (document: string) =>
	renderApplication(
		(c: any) =>
			bootstrapApplication(
				App,
				{
					providers: [
						provideZonelessChangeDetection(),
						provideServerRendering(),
						provideClientHydration(withIncrementalHydration(), withI18nSupport()),
						...providers,
					],
				},
				c,
			),
		{ document, url: '/' },
	);
