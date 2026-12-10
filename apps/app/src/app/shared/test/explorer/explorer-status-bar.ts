import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { HlmSeparator } from '@spartan-ng/helm/separator';
import { explorerStoryPath } from './explorer-selection';
import { ExplorerStore } from './explorer-store';

/** The bar at the bottom: the story's path, whether its page is ready, the frame's size and the events. */
@Component({
	selector: 'spartan-explorer-status-bar',
	imports: [HlmSeparator],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		class:
			'bg-sidebar text-sidebar-foreground flex h-7 shrink-0 items-center gap-3 border-t px-3 font-mono text-[11px] tabular-nums',
		role: 'status',
		'aria-label': 'Preview status',
	},
	template: `
		<span class="truncate" data-status="path">{{ _path() }}</span>
		@if (_store.story()) {
			<hlm-separator orientation="vertical" class="h-3.5" />
			<span class="flex shrink-0 items-center gap-1.5" data-status="ready" [attr.data-ready]="_ready() ? '' : null">
				<span
					class="size-2 rounded-full"
					[class.bg-emerald-500]="_ready()"
					[class.bg-amber-500]="!_ready()"
					aria-hidden="true"
				></span>
				{{ _ready() ? 'ready' : 'loading' }}
			</span>
			<hlm-separator orientation="vertical" class="hidden h-3.5 sm:block" />
			<span class="hidden shrink-0 sm:inline" data-status="size">{{ _size() }}</span>
			<hlm-separator orientation="vertical" class="h-3.5" />
			<span class="shrink-0" data-status="events">
				{{ _store.changes().length }} {{ _store.changes().length === 1 ? 'event' : 'events' }}
			</span>
		}
		<span class="text-muted-foreground ms-auto hidden shrink-0 md:inline">{{ _store.state().viewport }}</span>
	`,
})
export class ExplorerStatusBar {
	protected readonly _store = inject(ExplorerStore);

	protected readonly _path = computed(() => {
		const selection = this._store.selection();
		switch (selection.kind) {
			case 'home':
				return '/test';
			case 'missing':
				return `/test?story=${selection.path}`;
			case 'story':
				return `/test/${explorerStoryPath(selection.component, selection.story)}`;
		}
	});

	protected readonly _ready = computed(() => this._store.state().preview.kind === 'ready');

	protected readonly _size = computed(() => {
		const size = this._store.state().size;
		return size.kind === 'measured' ? `${size.width}×${size.height}` : '–';
	});
}
