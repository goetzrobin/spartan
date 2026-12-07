import { Dir } from '@angular/cdk/bidi';
import { afterNextRender, ChangeDetectionStrategy, Component, inject, signal, ViewEncapsulation } from '@angular/core';
import { ExplorerInspector } from './explorer-inspector';
import { ExplorerMain } from './explorer-main';
import { ExplorerNavigation } from './explorer-navigation';
import { ExplorerPalette } from './explorer-palette';
import { ExplorerRail } from './explorer-rail';
import { ExplorerSheets } from './explorer-sheets';
import { ExplorerStatusBar } from './explorer-status-bar';
import { ExplorerStore } from './explorer-store';

/**
 * The test explorer at `/test`: an icon rail, the story list, the story in tabs, the controls and
 * event log, and a status bar. Below 1024px the two side panels open as drawers.
 *
 * The host is `#test-root` with `data-test-ready`, like `SpartanTestShell`, so the Playwright
 * setup that waits for `/test` to be ready still works.
 */
@Component({
	selector: 'spartan-test-explorer',
	imports: [
		Dir,
		ExplorerInspector,
		ExplorerMain,
		ExplorerNavigation,
		ExplorerPalette,
		ExplorerRail,
		ExplorerSheets,
		ExplorerStatusBar,
	],
	encapsulation: ViewEncapsulation.None,
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		id: 'test-root',
		class: 'bg-background text-foreground block h-svh overflow-hidden',
		'[attr.data-test-ready]': '_ready() ? "" : null',
		'[attr.data-reduced-motion]': '_store.state().reducedMotion ? "" : null',
		'(document:keydown)': '_shortcut($event)',
	},
	styles: `
		:root:has(spartan-test-explorer[data-reduced-motion]) *,
		:root:has(spartan-test-explorer[data-reduced-motion]) *::before,
		:root:has(spartan-test-explorer[data-reduced-motion]) *::after {
			animation-duration: 0s !important;
			transition-duration: 0s !important;
		}
	`,
	template: `
		<div class="flex h-full flex-col" [dir]="_store.state().chromeDirection">
			<div class="flex min-h-0 flex-1">
				<spartan-explorer-rail />
				@if (!_store.narrow()) {
					<spartan-explorer-navigation class="w-64 shrink-0 border-e xl:w-72" />
				}
				<spartan-explorer-main />
				@if (!_store.narrow() && _store.story()) {
					<spartan-explorer-inspector class="w-80 shrink-0 border-s" />
				}
			</div>
			<spartan-explorer-status-bar />

			<!-- The drawers and the palette load once the shell is idle, or at once when they are opened. -->
			@if (_store.narrow()) {
				@defer (when _store.state().sheet !== null; prefetch on idle) {
					<spartan-explorer-sheets />
				}
			}
			@defer (when _store.state().palette; prefetch on idle) {
				<spartan-explorer-palette />
			}
		</div>
	`,
})
export class SpartanTestExplorer {
	protected readonly _store = inject(ExplorerStore);
	protected readonly _ready = signal(false);

	constructor() {
		afterNextRender(() => this._ready.set(true));
	}

	protected _shortcut(event: KeyboardEvent): void {
		if (event.key.toLowerCase() !== 'k' || !(event.metaKey || event.ctrlKey)) return;
		event.preventDefault();
		this._store.dispatch({ type: 'palette-open-changed', open: !this._store.state().palette });
	}
}
