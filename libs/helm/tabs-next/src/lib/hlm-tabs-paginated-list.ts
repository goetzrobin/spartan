import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideChevronLeft, lucideChevronRight } from '@ng-icons/lucide';
import {
	BrnTabsPaginatedContent,
	BrnTabsPaginatedList,
	BrnTabsPaginatedTrack,
	BrnTabsPaginatedViewport,
	BrnTabsPaginator,
} from '@spartan-ng/brain/tabs-next';
import { buttonVariants } from '@spartan-ng/helm/button';
import { classes, hlm } from '@spartan-ng/helm/utils';
import type { ClassValue } from 'cn';
import { listVariants } from './hlm-tabs-list';

@Component({
	selector: 'hlm-paginated-tabs-list',
	exportAs: 'hlmTabsPaginatedList',
	imports: [NgIcon, BrnTabsPaginatedViewport, BrnTabsPaginatedTrack, BrnTabsPaginatedContent, BrnTabsPaginator],
	providers: [provideIcons({ lucideChevronRight, lucideChevronLeft })],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [
		{
			directive: BrnTabsPaginatedList,
			inputs: ['disablePagination', 'activateOnFocus'],
			outputs: ['selectFocusedIndex', 'indexFocused'],
		},
	],
	host: {
		'data-slot': 'tabs-paginated-list',
	},
	template: `
		<button brnTabsPaginator="before" [class]="_paginationButtonClass()">
			<ng-icon name="lucideChevronLeft" />
		</button>

		<div brnTabsPaginatedViewport class="z-[1] flex grow overflow-hidden">
			<div brnTabsPaginatedTrack class="relative grow transition-transform">
				<div brnTabsPaginatedContent [class]="_tabListClass()">
					<ng-content />
				</div>
			</div>
		</div>

		<button brnTabsPaginator="after" [class]="_paginationButtonClass()">
			<ng-icon name="lucideChevronRight" />
		</button>
	`,
})
export class HlmTabsPaginatedList {
	private readonly _list = inject(BrnTabsPaginatedList);

	public readonly tabListClass = input<ClassValue>('', { alias: 'tabListClass' });
	protected readonly _tabListClass = computed(() => hlm(listVariants(), this.tabListClass()));

	public readonly paginationButtonClass = input<ClassValue>('');
	protected readonly _paginationButtonClass = computed(() =>
		hlm(
			'relative z-[2] select-none disabled:cursor-default',
			buttonVariants({ variant: 'ghost', size: 'icon-sm' }),
			this.paginationButtonClass(),
			this._list.showPaginationControls() ? 'inline-flex' : 'hidden',
		),
	);

	constructor() {
		classes(() => 'relative flex flex-shrink-0 items-center gap-1 overflow-hidden');
	}
}
