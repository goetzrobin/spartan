import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideArrowRight, lucideBookOpen } from '@ng-icons/lucide';
import { HlmBadge } from '@spartan-ng/helm/badge';
import { HlmButton } from '@spartan-ng/helm/button-next';
import { HlmProgressImports } from '@spartan-ng/helm/progress-next';
import { HlmSpinner } from '@spartan-ng/helm/spinner';
import { injectExplorerParity } from './explorer-parity';
import { explorerStoryPath } from './explorer-selection';
import { ExplorerStore } from './explorer-store';

/** The overview's cards: parity done/total for each `-next` component, with links into it. */
@Component({
	selector: 'spartan-explorer-overview-parity',
	imports: [NgIcon, RouterLink, HlmBadge, HlmButton, HlmProgressImports, HlmSpinner],
	providers: [provideIcons({ lucideArrowRight, lucideBookOpen })],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { class: 'block' },
	template: `
		<section class="flex flex-col gap-3">
			<div class="flex items-baseline justify-between">
				<h3 class="text-sm font-medium">Rebuilt primitives</h3>
				@if (_totals(); as totals) {
					<span class="text-muted-foreground font-mono text-xs tabular-nums" data-explorer-count>
						{{ totals.done }} / {{ totals.total }} traces done
					</span>
				} @else if (_parity.isLoading()) {
					<hlm-spinner class="text-[length:--spacing(3)]" />
				}
			</div>
			<ul class="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
				@for (row of _rows(); track row.component.id) {
					<li class="bg-card flex flex-col gap-3 rounded-xl border p-4" [attr.data-overview]="row.component.id">
						<div class="flex items-start justify-between gap-2">
							<div class="flex flex-col">
								<span class="text-sm font-medium">{{ row.component.title }}</span>
								<span class="text-muted-foreground text-xs" data-explorer-count>
									{{ row.component.stories.length }} {{ row.component.stories.length === 1 ? 'story' : 'stories' }}
								</span>
							</div>
							@if (row.parity; as parity) {
								<span hlmBadge variant="secondary" class="font-mono tabular-nums" data-explorer-count>
									{{ parity.done }}/{{ parity.total }}
								</span>
							} @else if (_parity.isLoading()) {
								<span class="bg-muted h-5 w-16 animate-pulse rounded-md" aria-hidden="true"></span>
							}
						</div>
						<!-- The bar mounts with its value, so it does not slide from 0 when the counts arrive. -->
						@if (row.parity; as parity) {
							<hlm-progress
								class="h-1.5"
								[value]="parity.percent"
								[attr.aria-label]="row.component.title + ' traces done'"
								data-explorer-count
							>
								<hlm-progress-track><hlm-progress-indicator /></hlm-progress-track>
							</hlm-progress>
						} @else {
							<div class="spartan-progress relative h-1.5 w-full overflow-hidden" aria-hidden="true"></div>
						}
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
								<a
									hlmBtn
									size="sm"
									variant="ghost"
									class="ms-auto h-7 gap-1 px-2 text-xs"
									routerLink="/test"
									[queryParams]="{ story: row.first }"
									(click)="_store.dispatch({ type: 'tab-selected', tab: 'docs' })"
								>
									<ng-icon name="lucideBookOpen" />
									Docs
								</a>
							}
						</div>
					</li>
				}
			</ul>
		</section>
	`,
})
export class ExplorerOverviewParity {
	protected readonly _store = inject(ExplorerStore);
	protected readonly _parity = injectExplorerParity();

	protected readonly _rows = computed(() => {
		const parity = this._parity.hasValue() ? this._parity.value() : null;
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
