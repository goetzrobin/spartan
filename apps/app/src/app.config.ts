import { provideFileRouter } from '@analogjs/router';
import { OverlayContainer } from '@angular/cdk/overlay';
import { provideHttpClient, withFetch } from '@angular/common/http';
import { type ApplicationConfig, isDevMode } from '@angular/core';
import { provideClientHydration } from '@angular/platform-browser';
import { withInMemoryScrolling, withNavigationErrorHandler, withPreloading } from '@angular/router';
import { StyleAwareOverlayContainer } from './app/shared/style-aware-overlay-container';
import { ExplorerAwarePreloading } from './app/shared/test/explorer/explorer-preloading';
import { provideExplorerReporter } from './app/shared/test/explorer/explorer-reporter';
import { provideTrpcClient } from './trpc-client';

export const appConfig: ApplicationConfig = {
	providers: [
		provideFileRouter(
			withInMemoryScrolling({ anchorScrolling: 'enabled', scrollPositionRestoration: 'enabled' }),
			withNavigationErrorHandler(console.log),
			// In dev, preloading every route makes Vite transform the whole app on each page load.
			...(isDevMode() ? [] : [withPreloading(ExplorerAwarePreloading)]),
		),
		provideClientHydration(),
		provideTrpcClient(),
		provideHttpClient(withFetch()),
		// Overlays inherit the style of their trigger's island instead of one global value (see the class).
		{ provide: OverlayContainer, useClass: StyleAwareOverlayContainer },
		// Test pages in the explorer's preview report their popover transitions to it (see the function).
		provideExplorerReporter(),
	],
};
