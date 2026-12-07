import { Dir } from '@angular/cdk/bidi';
import { afterNextRender, ChangeDetectionStrategy, Component, inject, signal, ViewEncapsulation } from '@angular/core';
import { HlmDialogImports } from '@spartan-ng/helm/dialog-next';
import { ExplorerInspector } from './explorer-inspector';
import { ExplorerMain } from './explorer-main';
import { ExplorerNavigation } from './explorer-navigation';
import { ExplorerPalette } from './explorer-palette';
import { ExplorerRail } from './explorer-rail';
import type { ExplorerPanel } from './explorer-state';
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
		HlmDialogImports,
		ExplorerInspector,
		ExplorerMain,
		ExplorerNavigation,
		ExplorerPalette,
		ExplorerRail,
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

			@if (_store.narrow()) {
				<hlm-dialog [open]="_store.state().sheet === 'navigation'" (openChange)="_sheet('navigation', $event)">
					<hlm-dialog-content
						class="top-0 left-0 h-svh w-72 max-w-[85vw] translate-x-0 translate-y-0 gap-0 rounded-none p-0 sm:max-w-[85vw] rtl:translate-x-0"
						data-explorer="navigation-sheet"
						[showCloseButton]="false"
						*hlmDialogPortal
					>
						<h2 hlmDialogTitle class="sr-only">Stories</h2>
						<spartan-explorer-navigation class="h-full" />
					</hlm-dialog-content>
				</hlm-dialog>
				<hlm-dialog [open]="_store.state().sheet === 'inspector'" (openChange)="_sheet('inspector', $event)">
					<hlm-dialog-content
						class="top-0 right-0 left-auto h-svh w-80 max-w-[90vw] translate-x-0 translate-y-0 gap-0 rounded-none p-0 sm:max-w-[90vw] rtl:translate-x-0"
						data-explorer="inspector-sheet"
						*hlmDialogPortal
					>
						<h2 hlmDialogTitle class="sr-only">Controls</h2>
						<spartan-explorer-inspector class="h-full" />
					</hlm-dialog-content>
				</hlm-dialog>
			}

			<spartan-explorer-palette />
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

	protected _sheet(panel: ExplorerPanel, open: boolean): void {
		this._store.dispatch({ type: 'sheet-open-changed', panel, open });
	}
}
