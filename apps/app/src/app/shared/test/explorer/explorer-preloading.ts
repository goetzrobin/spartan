import { DOCUMENT } from '@angular/common';
import { inject, Injectable } from '@angular/core';
import { PreloadAllModules, type PreloadingStrategy, type Route } from '@angular/router';
import { type Observable, of } from 'rxjs';
import { EXPLORER_EMBED_FLAG } from './explorer-selection';

/**
 * Preloads every lazy route, like `PreloadAllModules`, except in the test explorer (`/test`) and in
 * the test pages it shows in its preview. There the explorer and its preview are two copies of the
 * app on one main thread, and preloading hundreds of routes in both made choosing a story and
 * loading it take seconds on a slow machine. Neither needs the other routes ahead of time.
 */
@Injectable({ providedIn: 'root' })
export class ExplorerAwarePreloading implements PreloadingStrategy {
	private readonly _document = inject(DOCUMENT);
	private readonly _all = new PreloadAllModules();

	public preload(route: Route, load: () => Observable<unknown>): Observable<unknown> {
		return inExplorer(this._document.location) ? of(null) : this._all.preload(route, load);
	}
}

function inExplorer(location: Location | null): boolean {
	if (location === null) return false;
	return location.pathname === '/test' || new URLSearchParams(location.search).has(EXPLORER_EMBED_FLAG);
}
