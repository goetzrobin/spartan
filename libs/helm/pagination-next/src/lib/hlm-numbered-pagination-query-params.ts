import {
	booleanAttribute,
	ChangeDetectionStrategy,
	Component,
	computed,
	inject,
	input,
	model,
	numberAttribute,
	type OnChanges,
	type SimpleChanges,
	untracked,
} from '@angular/core';
import { brnBooleanOrTrue, BrnIds } from '@spartan-ng/brain/core';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { classes } from '@spartan-ng/helm/utils';
import { HlmPagination } from './hlm-pagination';
import { HlmPaginationLinkButton } from './hlm-pagination-button';
import { HlmPaginationContent } from './hlm-pagination-content';
import { HlmPaginationEllipsis } from './hlm-pagination-ellipsis';
import { HlmPaginationItem } from './hlm-pagination-item';
import { HlmPaginationNext } from './hlm-pagination-next';
import {
	hlmPaginationCorrectPage,
	type HlmPaginationEdgesAtLimit,
	hlmPaginationEdgesAtLimit,
	hlmPaginationEdgeShown,
	hlmPaginationPageCount,
	hlmPaginationPages,
	hlmPaginationPageSizes,
	hlmPaginationTrack,
} from './hlm-pagination-pages';
import { HlmPaginationPrevious } from './hlm-pagination-previous';
import { injectHlmPaginationSettings } from './hlm-pagination.token';

const DEFAULT_MAX_SIZE = 7;
const DEFAULT_PAGE_SIZES: readonly number[] = [10, 20, 50, 100];

@Component({
	selector: 'hlm-numbered-pagination-query-params',
	exportAs: 'hlmNumberedPaginationQueryParams',
	imports: [
		HlmPagination,
		HlmPaginationContent,
		HlmPaginationItem,
		HlmPaginationPrevious,
		HlmPaginationNext,
		HlmPaginationLinkButton,
		HlmPaginationEllipsis,
		HlmSelectImports,
	],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="text-muted-foreground flex items-center gap-1 text-sm text-nowrap">
			<b>{{ totalItems() }}</b>
			{{ settings.totalItemsLabel() }} |
			<b>{{ _pageCount() }}</b>
			{{ settings.pagesLabel() }}
		</div>

		<nav hlmPagination [page]="_page()" [pageCount]="_pageCount()" [disabled]="disabled()">
			<ul hlmPaginationContent>
				@if (_showPrevious()) {
					<li hlmPaginationItem>
						<hlm-pagination-previous
							[link]="link()"
							[queryParams]="{ page: _page() - 1 }"
							queryParamsHandling="merge"
							[text]="settings.previousLabel()"
							[aria-label]="settings.previousAriaLabel()"
						/>
					</li>
				}

				@for (page of _pages(); track _track($index, page)) {
					<li hlmPaginationItem>
						@if (page === '...') {
							<hlm-pagination-ellipsis />
						} @else {
							<a
								hlmPaginationButton
								[page]="page"
								[link]="_pageLink(page)"
								[queryParams]="{ page }"
								queryParamsHandling="merge"
							>
								{{ page }}
							</a>
						}
					</li>
				}

				@if (_showNext()) {
					<li hlmPaginationItem>
						<hlm-pagination-next
							[link]="link()"
							[queryParams]="{ page: _page() + 1 }"
							queryParamsHandling="merge"
							[text]="settings.nextLabel()"
							[aria-label]="settings.nextAriaLabel()"
						/>
					</li>
				}
			</ul>
		</nav>

		<label class="sr-only" [for]="_pageSizeTriggerId">{{ settings.pageSizeAriaLabel() }}</label>
		<hlm-select [value]="itemsPerPage()" (valueChange)="_pageSizeChosen($event)" class="ml-auto">
			<hlm-select-trigger class="w-fit" [buttonId]="_pageSizeTriggerId">
				<hlm-select-value />
			</hlm-select-trigger>
			<hlm-select-content *hlmSelectPortal>
				<hlm-select-group>
					@for (pageSize of _pageSizes(); track pageSize) {
						<hlm-select-item [value]="pageSize">{{ pageSize }}</hlm-select-item>
					}
				</hlm-select-group>
			</hlm-select-content>
		</hlm-select>
	`,
})
export class HlmNumberedPaginationQueryParams implements OnChanges {
	/** The current page, read from the `page` query parameter by the app. A page out of range is corrected. */
	public readonly currentPage = model.required<number>();
	/** The path of the page links. */
	public readonly link = input<string>('.');
	/** The number of items on a page. */
	public readonly itemsPerPage = model.required<number>();
	/** The number of items in the collection. */
	public readonly totalItems = input.required<number, unknown>({ transform: (raw) => numberAttribute(raw) });
	/** The number of page buttons and ellipses to show. */
	public readonly maxSize = input<number, unknown>(DEFAULT_MAX_SIZE, { transform: (raw) => numberAttribute(raw) });
	/** Whether to show Previous and Next. */
	public readonly showEdges = input<boolean, unknown>(true, { transform: brnBooleanOrTrue });
	/** Whether Previous and Next with no page to go to, on the first and the last page, are disabled or removed. */
	public readonly edgesAtLimit = input<HlmPaginationEdgesAtLimit, unknown>('disabled', {
		transform: hlmPaginationEdgesAtLimit,
	});
	/** Disables every control. */
	public readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
	/** The page sizes to offer. */
	public readonly pageSizes = input<readonly number[]>(DEFAULT_PAGE_SIZES);
	/** The label after the number of items. */
	public readonly totalItemsLabel = input<string | undefined>(undefined);
	/** The label after the number of pages. */
	public readonly pagesLabel = input<string | undefined>(undefined);
	/** The text of Next. */
	public readonly nextLabel = input<string | undefined>(undefined);
	/** The accessible name of Next. */
	public readonly nextAriaLabel = input<string | undefined>(undefined);
	/** The text of Previous. */
	public readonly previousLabel = input<string | undefined>(undefined);
	/** The accessible name of Previous. */
	public readonly previousAriaLabel = input<string | undefined>(undefined);
	/** The accessible name of the page size select. */
	public readonly pageSizeAriaLabel = input<string | undefined>(undefined);
	/** The labels that apply: each input, or the config. */
	public readonly settings = injectHlmPaginationSettings(this);

	protected readonly _pageSizeTriggerId = inject(BrnIds).next('hlm-numbered-pagination-query-params-page-size-');
	protected readonly _pageSizes = computed(() => hlmPaginationPageSizes(this.pageSizes(), this.itemsPerPage()));
	protected readonly _pageCount = computed(() => hlmPaginationPageCount(this.totalItems(), this.itemsPerPage()));
	protected readonly _page = computed(() =>
		hlmPaginationCorrectPage(this.totalItems(), this.itemsPerPage(), this.currentPage()),
	);
	protected readonly _showPrevious = computed(
		() => this.showEdges() && hlmPaginationEdgeShown('previous', this._page(), this._pageCount(), this.edgesAtLimit()),
	);
	protected readonly _showNext = computed(
		() => this.showEdges() && hlmPaginationEdgeShown('next', this._page(), this._pageCount(), this.edgesAtLimit()),
	);
	protected readonly _pages = computed(() =>
		hlmPaginationPages(this._page(), this.itemsPerPage(), this.totalItems(), this.maxSize()),
	);
	protected readonly _track = hlmPaginationTrack;

	constructor() {
		classes(() => 'flex items-center justify-between gap-2 px-4 py-2');
	}

	ngOnChanges(changes: SimpleChanges<HlmNumberedPaginationQueryParams>): void {
		if (changes.currentPage !== undefined || changes.itemsPerPage !== undefined || changes.totalItems !== undefined) {
			this._correctPage();
		}
	}

	protected _pageLink(page: number): string | undefined {
		return page === this._page() || this.disabled() ? undefined : this.link();
	}

	protected _pageSizeChosen(pageSize: unknown): void {
		this.itemsPerPage.set(Number(pageSize));
		this._correctPage();
	}

	private _correctPage(): void {
		const corrected = untracked(() => this._page());
		if (corrected !== untracked(() => this.currentPage())) this.currentPage.set(corrected);
	}
}
