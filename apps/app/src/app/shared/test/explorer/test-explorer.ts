import { Dir } from '@angular/cdk/bidi';
import { DOCUMENT } from '@angular/common';
import { afterNextRender, ChangeDetectionStrategy, Component, effect, inject, signal } from '@angular/core';
import { applyExplorerReducedMotion } from './explorer-frame';
import { ExplorerInspector } from './explorer-inspector';
import { ExplorerMain } from './explorer-main';
import { ExplorerNavigation } from './explorer-navigation';
import { ExplorerPalette } from './explorer-palette';
import { ExplorerRail } from './explorer-rail';
import { ExplorerSheets } from './explorer-sheets';
import { ExplorerStore } from './explorer-store';

/**
 * The test explorer at `/test`: an icon rail, the story list, the story in tabs, the controls and
 * event log. Below 1024px the two side panels open as drawers.
 *
 * The host is `#test-root` with `data-test-ready`, like `SpartanTestShell`, so the Playwright
 * setup that waits for `/test` to be ready still works.
 */
@Component({
	selector: 'spartan-test-explorer',
	imports: [Dir, ExplorerInspector, ExplorerMain, ExplorerNavigation, ExplorerPalette, ExplorerRail, ExplorerSheets],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		id: 'test-root',
		class: 'bg-background text-foreground block h-svh overflow-hidden',
		'[attr.data-test-ready]': '_ready() ? "" : null',
		'[attr.data-reduced-motion]': '_store.state().reducedMotion ? "" : null',
		'(document:keydown)': '_shortcut($event)',
	},
	template: `
		<div class="flex h-full flex-col" [dir]="_store.state().chromeDirection">
			<div class="flex min-h-0 flex-1">
				<spartan-explorer-rail />
				<!--
					The server cannot measure the screen, so CSS picks the layout: the same HTML at every width,
					and the columns show from 1024px (lg). A signal here would add or remove them after the first
					paint, a visible flash on reload.
				-->
				<div class="hidden w-64 shrink-0 border-e lg:flex xl:w-72" data-explorer="navigation-column">
					<spartan-explorer-navigation class="w-full" />
				</div>
				<spartan-explorer-main />
				@if (_store.story()) {
					<!-- The panel slides: the outer box animates its width, the inner panel keeps its own. -->
					<div
						class="hidden shrink-0 overflow-hidden transition-[width] duration-200 ease-out motion-reduce:transition-none lg:block"
						data-explorer="inspector-panel"
						[class.w-80]="_store.state().inspector"
						[class.w-0]="!_store.state().inspector"
						[attr.inert]="_store.state().inspector ? null : ''"
					>
						<spartan-explorer-inspector class="h-full w-80 border-s" />
					</div>
				}
			</div>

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
		const document = inject(DOCUMENT);
		effect(() => applyExplorerReducedMotion(document, this._store.state().reducedMotion));
	}

	protected _shortcut(event: KeyboardEvent): void {
		if (event.key.toLowerCase() !== 'k' || !(event.metaKey || event.ctrlKey)) return;
		event.preventDefault();
		this._store.dispatch({ type: 'palette-open-changed', open: !this._store.state().palette });
	}
}
