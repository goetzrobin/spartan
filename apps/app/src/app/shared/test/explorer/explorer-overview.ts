import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideArrowRight, lucideBookOpen } from '@ng-icons/lucide';
import { HlmBadge } from '@spartan-ng/helm/badge';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmKbdImports } from '@spartan-ng/helm/kbd';
import { HlmProgressImports } from '@spartan-ng/helm/progress';
import { HlmSpinner } from '@spartan-ng/helm/spinner';
import { explorerStoryPath } from './explorer-selection';
import { ExplorerStore } from './explorer-store';

/** The home view: parity done/total for each `-next` component, and a way into every component. */
@Component({
	selector: 'spartan-explorer-overview',
	imports: [NgIcon, RouterLink, HlmBadge, HlmButton, HlmKbdImports, HlmProgressImports, HlmSpinner],
	providers: [provideIcons({ lucideArrowRight, lucideBookOpen })],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { class: 'block' },
	template: `
		<div class="mx-auto flex max-w-5xl flex-col gap-8 p-4 sm:p-8" data-explorer="overview">
			<header class="flex flex-col gap-2">
				<h2 class="text-2xl font-semibold tracking-tight">Test explorer</h2>
				<p class="text-muted-foreground max-w-prose text-sm">
					Every page under
					<code class="font-mono">/test</code>
					, generated from the stories in
					<code class="font-mono">apps/ui-stories</code>
					. The Playwright suite runs against the same pages. Pick a story from the list, or press
					<kbd hlmKbdGroup>
						<kbd hlmKbd>⌘</kbd>
						<kbd hlmKbd>K</kbd>
					</kbd>
					to search.
				</p>
			</header>

			<section class="flex flex-col gap-3">
				<div class="flex items-baseline justify-between">
					<h3 class="text-sm font-medium">New overlays</h3>
					@if (_totals(); as totals) {
						<span class="text-muted-foreground font-mono text-xs tabular-nums">
							{{ totals.done }} / {{ totals.total }} traces done
						</span>
					} @else if (_store.parity.isLoading()) {
						<hlm-spinner class="size-3" />
					}
				</div>
				<ul class="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
					@for (row of _rows(); track row.component.id) {
						<li class="bg-card flex flex-col gap-3 rounded-xl border p-4" [attr.data-overview]="row.component.id">
							<div class="flex items-start justify-between gap-2">
								<div class="flex flex-col">
									<span class="text-sm font-medium">{{ row.component.title }}</span>
									<span class="text-muted-foreground text-xs">
										{{ row.component.stories.length }} {{ row.component.stories.length === 1 ? 'story' : 'stories' }}
									</span>
								</div>
								@if (row.parity; as parity) {
									<span hlmBadge variant="secondary" class="font-mono tabular-nums">
										{{ parity.done }}/{{ parity.total }}
									</span>
								}
							</div>
							<hlm-progress
								class="h-1.5"
								[value]="row.parity?.percent ?? 0"
								[attr.aria-label]="row.component.title + ' traces done'"
							>
								<hlm-progress-indicator />
							</hlm-progress>
							<div class="flex items-center gap-1">
								<a
									hlmBtn
									size="sm"
									variant="outline"
									class="h-7 gap-1 px-2 text-xs"
									routerLink="/test"
									[queryParams]="{ story: row.first }"
								>
									Open
									<ng-icon name="lucideArrowRight" class="rtl:rotate-180" />
								</a>
								@if (row.component.parity) {
									<a
										hlmBtn
										size="sm"
										variant="ghost"
										class="h-7 px-2 text-xs"
										routerLink="/test"
										[queryParams]="{ story: row.first }"
										(click)="_store.dispatch({ type: 'tab-selected', tab: 'traces' })"
									>
										Traces
									</a>
								}
								@if (row.component.docs; as docs) {
									<a hlmBtn size="sm" variant="ghost" class="ms-auto h-7 gap-1 px-2 text-xs" [href]="docs">
										<ng-icon name="lucideBookOpen" />
										Docs
									</a>
								}
							</div>
						</li>
					}
				</ul>
			</section>

			<section class="flex flex-col gap-3">
				<h3 class="text-sm font-medium">Every other component</h3>
				<ul class="flex flex-wrap gap-1.5">
					@for (component of _others; track component.id) {
						<li>
							<a
								hlmBadge
								variant="outline"
								class="hover:bg-muted gap-1.5 py-1"
								routerLink="/test"
								[queryParams]="{ story: _path(component, component.stories[0]) }"
							>
								{{ component.title }}
								<span class="text-muted-foreground font-mono tabular-nums">{{ component.stories.length }}</span>
							</a>
						</li>
					}
				</ul>
			</section>
		</div>
	`,
})
export class ExplorerOverview {
	protected readonly _store = inject(ExplorerStore);
	protected readonly _path = explorerStoryPath;
	protected readonly _others = this._store.manifest.components.filter((component) => component.group === 'other');

	protected readonly _rows = computed(() => {
		const parity = this._store.parity.hasValue() ? this._store.parity.value() : null;
		return this._store.manifest.components
			.filter((component) => component.group === 'next')
			.map((component) => {
				const inventory = parity !== null && component.parity !== null ? parity[component.parity] : undefined;
				return {
					component,
					first: explorerStoryPath(component, component.stories[0]),
					parity:
						inventory === undefined
							? null
							: {
									done: inventory.done,
									total: inventory.total,
									percent: inventory.total === 0 ? 0 : Math.round((inventory.done / inventory.total) * 100),
								},
				};
			});
	});

	protected readonly _totals = computed(() => {
		const rows = this._rows().flatMap((row) => (row.parity === null ? [] : [row.parity]));
		return rows.length === 0
			? null
			: rows.reduce((sum, row) => ({ done: sum.done + row.done, total: sum.total + row.total }), { done: 0, total: 0 });
	});
}
