import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { HlmBadge } from '@spartan-ng/helm/badge';
import { HlmProgressImports } from '@spartan-ng/helm/progress';
import { HlmScrollAreaImports } from '@spartan-ng/helm/scroll-area';
import { HlmSpinner } from '@spartan-ng/helm/spinner';
import { HlmToggleGroupImports } from '@spartan-ng/helm/toggle-group';
import { NgScrollbarModule } from 'ngx-scrollbar';
import { filterExplorerTraces, injectExplorerParity } from './explorer-parity';
import type { ExplorerTraceFilter } from './explorer-state';
import { ExplorerStore } from './explorer-store';

/** The component's parity traces (`pnpm parity <inventory>`), done and open, with their ids. */
@Component({
	selector: 'spartan-explorer-traces',
	imports: [HlmBadge, HlmProgressImports, HlmScrollAreaImports, HlmSpinner, HlmToggleGroupImports, NgScrollbarModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { class: 'flex min-h-0 flex-col' },
	template: `
		@if (_inventory(); as shown) {
			<div class="flex flex-wrap items-center gap-3 border-b px-4 py-3">
				<div class="flex min-w-48 flex-1 flex-col gap-1.5">
					<div class="flex items-baseline justify-between text-sm">
						<span class="font-medium">
							<code class="font-mono">{{ inventory() }}</code>
							parity
						</span>
						<span
							class="text-muted-foreground font-mono text-xs tabular-nums"
							data-explorer="parity-count"
							data-explorer-count
						>
							{{ shown.done }} / {{ shown.total }} done
						</span>
					</div>
					<hlm-progress class="h-1.5" [value]="_percent()" aria-label="Traces done" data-explorer-count>
						<hlm-progress-indicator />
					</hlm-progress>
				</div>
				<hlm-toggle-group
					type="single"
					variant="outline"
					size="sm"
					aria-label="Show traces"
					[nullable]="false"
					[value]="_store.state().traceFilter"
					(valueChange)="_filter($event)"
				>
					<button hlmToggleGroupItem value="all">All</button>
					<button hlmToggleGroupItem value="open">Open</button>
					<button hlmToggleGroupItem value="done">Done</button>
				</hlm-toggle-group>
			</div>
			<ng-scrollbar hlm class="min-h-0 flex-1" appearance="compact">
				<ol class="flex flex-col divide-y" data-explorer="traces">
					@for (trace of _traces(); track trace.id) {
						<li class="grid grid-cols-[6rem_1fr_auto] items-start gap-3 px-4 py-2" [attr.data-result]="trace.result">
							<code class="text-muted-foreground pt-0.5 font-mono text-xs">{{ trace.id }}</code>
							<div class="min-w-0">
								<p class="text-sm">{{ trace.title }}</p>
								<p class="text-muted-foreground truncate text-xs">{{ trace.area }}</p>
							</div>
							<span
								hlmBadge
								class="font-mono text-[10px]"
								[variant]="trace.result === 'done' ? 'default' : trace.result === 'partial' ? 'secondary' : 'outline'"
							>
								{{ trace.result }}
							</span>
						</li>
					} @empty {
						<li class="text-muted-foreground px-4 py-8 text-center text-sm">No traces here.</li>
					}
				</ol>
			</ng-scrollbar>
		} @else {
			<div class="text-muted-foreground flex flex-1 items-center justify-center gap-2 text-sm">
				@if (_parity.isLoading()) {
					<hlm-spinner class="size-4" />
					Loading the traces…
				} @else {
					No parity inventory named “{{ inventory() }}”.
				}
			</div>
		}
	`,
})
export class ExplorerTraces {
	protected readonly _store = inject(ExplorerStore);
	protected readonly _parity = injectExplorerParity();
	public readonly inventory = input.required<string>();

	protected readonly _inventory = computed(() => {
		const parity = this._parity.hasValue() ? this._parity.value() : null;
		return parity === null ? null : (parity[this.inventory()] ?? null);
	});
	protected readonly _percent = computed(() => {
		const inventory = this._inventory();
		return inventory === null || inventory.total === 0 ? 0 : Math.round((inventory.done / inventory.total) * 100);
	});
	protected readonly _traces = computed(() =>
		filterExplorerTraces(this._inventory()?.traces ?? [], this._store.state().traceFilter),
	);

	protected _filter(value: unknown): void {
		if (value === 'all' || value === 'open' || value === 'done') {
			this._store.dispatch({ type: 'trace-filter-selected', filter: value satisfies ExplorerTraceFilter });
		}
	}
}
