import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { HlmBadge } from '@spartan-ng/helm/badge';
import { type ExplorerLogEntry, explorerLogLabel, explorerOpenChange, explorerTime } from './explorer-state';

/** The popover transitions the preview reported, newest first. */
@Component({
	selector: 'spartan-explorer-event-log',
	imports: [HlmBadge],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { class: 'block' },
	template: `
		@if (entries().length === 0) {
			<p class="text-muted-foreground px-1 py-2 text-xs">{{ empty() }}</p>
		} @else {
			<ol class="flex flex-col gap-0.5" aria-label="Popover events">
				@for (row of _rows(); track row.entry.id) {
					@let entry = row.entry;
					<li
						class="hover:bg-muted/60 grid grid-cols-[auto_1fr_auto] items-center gap-x-2 rounded-md px-1.5 py-1 text-xs"
						data-slot="explorer-event"
						[attr.data-open]="row.change?.open ?? null"
					>
						<span
							hlmBadge
							class="h-4 min-w-11 justify-center px-1.5 font-mono text-[10px]"
							[variant]="row.change === null ? 'outline' : row.change.open ? 'default' : 'secondary'"
						>
							{{ row.badge }}
						</span>
						<span class="truncate font-mono" [title]="entry.popover">{{ _label(entry) }}</span>
						<span class="text-muted-foreground font-mono text-[10px] tabular-nums" data-slot="explorer-event-time">
							{{ _time(entry.at) }}
						</span>
						<span class="text-muted-foreground col-start-2 col-end-4 truncate text-[10px]">
							{{ entry.popover }} · {{ entry.from }} → {{ entry.to }}
						</span>
					</li>
				}
			</ol>
		}
	`,
})
export class ExplorerEventLog {
	public readonly entries = input.required<readonly ExplorerLogEntry[]>();
	public readonly limit = input<number | null>(null);
	public readonly empty = input('No popover events yet. Open one in the preview.');

	/** Newest first, each with whether it opened or closed its popover. */
	protected readonly _rows = computed(() => {
		const reversed = [...this.entries()].reverse();
		const limit = this.limit();
		const shown = limit === null ? reversed : reversed.slice(0, limit);
		return shown.map((entry) => {
			const change = explorerOpenChange(entry);
			const badge =
				entry.outcome.kind === 'refused' ? 'refused' : change === null ? entry.event : change.open ? 'open' : 'close';
			return { entry, change, badge };
		});
	});

	protected readonly _label = explorerLogLabel;
	protected readonly _time = explorerTime;
}
