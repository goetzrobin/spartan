import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucidePanelLeft, lucidePanelRight, lucideSearch } from '@ng-icons/lucide';
import { HlmBadge } from '@spartan-ng/helm/badge';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmKbdImports } from '@spartan-ng/helm/kbd';
import { HlmTabsImports } from '@spartan-ng/helm/tabs';
import { ExplorerNotes } from './explorer-notes';
import { ExplorerOverview } from './explorer-overview';
import { ExplorerPreview } from './explorer-preview';
import { isExplorerTab } from './explorer-state';
import { ExplorerStore } from './explorer-store';
import { ExplorerTraces } from './explorer-traces';

/** The middle column: a header with the story and the tabs, and the selected tab below it. */
@Component({
	selector: 'spartan-explorer-main',
	imports: [
		NgIcon,
		HlmBadge,
		HlmButton,
		HlmKbdImports,
		HlmTabsImports,
		ExplorerNotes,
		ExplorerOverview,
		ExplorerPreview,
		ExplorerTraces,
	],
	providers: [provideIcons({ lucidePanelLeft, lucidePanelRight, lucideSearch })],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { class: 'flex min-h-0 min-w-0 flex-1 flex-col' },
	template: `
		@let selection = _store.selection();
		<hlm-tabs class="flex min-h-0 flex-1 flex-col gap-0" [tab]="_store.state().tab" (tabActivated)="_tab($event)">
			<header class="flex h-12 shrink-0 items-center gap-2 border-b px-2 sm:px-3">
				@if (_store.narrow()) {
					<button
						hlmBtn
						variant="ghost"
						size="icon-sm"
						aria-label="Show the story list"
						data-explorer="open-navigation"
						(click)="_store.dispatch({ type: 'sheet-open-changed', panel: 'navigation', open: true })"
					>
						<ng-icon name="lucidePanelLeft" />
					</button>
				}
				<div class="flex min-w-0 flex-1 items-center gap-2">
					@switch (selection.kind) {
						@case ('story') {
							<span class="text-muted-foreground hidden truncate text-sm sm:inline">
								{{ selection.component.title }}
							</span>
							<span class="text-muted-foreground hidden sm:inline" aria-hidden="true">/</span>
							<h1 class="truncate text-sm font-semibold" data-explorer="title">{{ selection.story.name }}</h1>
							@if (selection.component.group === 'next') {
								<span hlmBadge variant="outline" class="hidden md:inline-flex">next</span>
							}
						}
						@case ('home') {
							<h1 class="truncate text-sm font-semibold" data-explorer="title">Overview</h1>
						}
						@case ('missing') {
							<h1 class="truncate text-sm font-semibold" data-explorer="title">Not found</h1>
						}
					}
				</div>
				@if (selection.kind === 'story') {
					<hlm-tabs-list aria-label="Story views" class="shrink-0">
						<button hlmTabsTrigger="preview">Preview</button>
						<button hlmTabsTrigger="notes">Notes</button>
						<button hlmTabsTrigger="traces" [disabled]="selection.component.parity === null">Traces</button>
					</hlm-tabs-list>
				}
				<button
					hlmBtn
					variant="outline"
					size="sm"
					class="text-muted-foreground hidden w-40 justify-start gap-2 lg:inline-flex xl:w-56"
					data-explorer="open-palette"
					(click)="_store.dispatch({ type: 'palette-open-changed', open: true })"
				>
					<ng-icon name="lucideSearch" />
					<span class="flex-1 text-start">Search stories…</span>
					<kbd hlmKbdGroup>
						<kbd hlmKbd>⌘</kbd>
						<kbd hlmKbd>K</kbd>
					</kbd>
				</button>
				@if (_store.narrow() && selection.kind === 'story') {
					<button
						hlmBtn
						variant="ghost"
						size="icon-sm"
						aria-label="Show the controls"
						data-explorer="open-inspector"
						(click)="_store.dispatch({ type: 'sheet-open-changed', panel: 'inspector', open: true })"
					>
						<ng-icon name="lucidePanelRight" />
					</button>
				}
			</header>

			@switch (selection.kind) {
				@case ('story') {
					<div hlmTabsContent="preview" class="min-h-0 flex-1">
						<!-- The iframe starts a second app; it waits until the shell is idle, so it never delays it. -->
						@defer (on idle) {
							<spartan-explorer-preview class="h-full" />
						} @placeholder {
							<div class="bg-muted/40 h-full" data-explorer="preview-placeholder"></div>
						}
					</div>
					<div hlmTabsContent="notes" class="min-h-0 flex-1 overflow-auto">
						@if (_store.state().tab === 'notes') {
							@defer (on immediate) {
								<spartan-explorer-notes [component]="selection.component" [story]="selection.story" />
							}
						}
					</div>
					<div hlmTabsContent="traces" class="min-h-0 flex-1 overflow-hidden">
						@if (_store.state().tab === 'traces' && selection.component.parity; as inventory) {
							@defer (on immediate) {
								<spartan-explorer-traces class="h-full" [inventory]="inventory" />
							}
						}
					</div>
				}
				@case ('home') {
					<spartan-explorer-overview class="min-h-0 flex-1 overflow-auto" />
				}
				@case ('missing') {
					<div class="text-muted-foreground flex flex-1 items-center justify-center p-8 text-center text-sm">
						There is no test page “{{ selection.path }}”. Pick one from the list.
					</div>
				}
			}
		</hlm-tabs>
	`,
})
export class ExplorerMain {
	protected readonly _store = inject(ExplorerStore);

	protected _tab(tab: string): void {
		if (isExplorerTab(tab)) this._store.dispatch({ type: 'tab-selected', tab });
	}
}
