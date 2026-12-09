import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { HlmPagination, HlmPaginationImports } from '@spartan-ng/helm/pagination-next';
import { hlmP } from '@spartan-ng/helm/typography';
import { defineStories, type Story } from '../src/story';

export default defineStories<HlmPagination>({
	title: 'Pagination Next',
	component: HlmPagination,
	imports: [HlmPaginationImports, RouterTestingModule],
});

/** shadcn's pagination: Previous, three pages, an ellipsis and Next, on page 2 of 10. */
export const Default: Story<HlmPagination> = {
	notes: {
		try: 'Click 3, then Previous twice. Tab through the controls and press Enter on Next.',
		expect:
			'The clicked page is outlined and marked as the current page. On page 1 Previous is disabled and skipped by Tab; Next moves one page on.',
	},
	render: () => ({
		template: `
		<div class="flex items-center justify-center p-4">
			<nav hlmPagination [defaultPage]="2" pageCount="10">
				<ul hlmPaginationContent>
					<li hlmPaginationItem><hlm-pagination-previous /></li>
					<li hlmPaginationItem><button hlmPaginationButton page="1">1</button></li>
					<li hlmPaginationItem><button hlmPaginationButton page="2">2</button></li>
					<li hlmPaginationItem><button hlmPaginationButton page="3">3</button></li>
					<li hlmPaginationItem><hlm-pagination-ellipsis /></li>
					<li hlmPaginationItem><hlm-pagination-next /></li>
				</ul>
			</nav>
		</div>
		`,
	}),
};

@Component({
	selector: 'hlm-pagination-next-pages-story',
	imports: [HlmPaginationImports],
	template: `
		<div class="flex flex-col items-center gap-2 p-4">
			<nav hlmPagination [(page)]="page" [pageCount]="pageCount" [disabled]="disabled()">
				<ul hlmPaginationContent>
					<li hlmPaginationItem><hlm-pagination-first iconOnly /></li>
					<li hlmPaginationItem><hlm-pagination-previous iconOnly /></li>
					@for (number of pages; track number) {
						<li hlmPaginationItem>
							<button hlmPaginationButton [page]="number">{{ number }}</button>
						</li>
					}
					<li hlmPaginationItem><hlm-pagination-next iconOnly /></li>
					<li hlmPaginationItem><hlm-pagination-last iconOnly /></li>
				</ul>
			</nav>
			<p class="${hlmP}" data-testid="page">Page {{ page() }} of {{ pageCount }}</p>
		</div>
	`,
})
class HlmPaginationNextPagesStory {
	public readonly pageCount = 5;
	public readonly pages = [1, 2, 3, 4, 5];
	public readonly page = signal(1);
	public readonly disabled = signal(false);
}

/** First, Previous, Next and Last as icons; each is disabled at its end. */
export const FirstAndLast: Story<HlmPagination> = {
	notes: {
		try: 'Click Last, then First. Press Tab from the start of the page.',
		expect:
			'Last jumps to page 5 and disables Next and Last; First goes back to page 1 and disables First and Previous. The line below names the page.',
	},
	imports: [HlmPaginationNextPagesStory],
	render: () => ({
		template: '<hlm-pagination-next-pages-story/>',
	}),
};

/** A disabled pagination. */
export const Disabled: Story<HlmPagination> = {
	notes: {
		try: 'Click a page and press Tab.',
		expect: 'Nothing can be clicked or focused, and the page stays 2.',
	},
	render: () => ({
		template: `
		<div class="flex items-center justify-center p-4">
			<nav hlmPagination [defaultPage]="2" pageCount="3" disabled>
				<ul hlmPaginationContent>
					<li hlmPaginationItem><hlm-pagination-previous /></li>
					<li hlmPaginationItem><button hlmPaginationButton page="1">1</button></li>
					<li hlmPaginationItem><button hlmPaginationButton page="2">2</button></li>
					<li hlmPaginationItem><button hlmPaginationButton page="3">3</button></li>
					<li hlmPaginationItem><hlm-pagination-next /></li>
				</ul>
			</nav>
		</div>
		`,
	}),
};

@Component({
	selector: 'hlm-pagination-next-numbered-story',
	imports: [HlmPaginationImports],
	template: `
		<hlm-numbered-pagination [(currentPage)]="page" [(itemsPerPage)]="pageSize" [totalItems]="totalItems" />
		<p class="${hlmP}" data-testid="page">Page {{ page() }}, {{ pageSize() }} per page</p>
	`,
})
class HlmPaginationNextNumberedStory {
	public readonly totalItems = 100;
	public readonly page = signal(1);
	public readonly pageSize = signal(10);
}

/** The numbered pagination: a window of pages with ellipses, and a page size select. */
export const Numbered: Story<HlmPagination> = {
	notes: {
		try: 'Click 4, then 5, then Next until the end. Choose 50 per page.',
		expect:
			'The window of pages follows the current page with ellipses on the hidden side. On page 10 Next is disabled and focus stays on the page. With 50 per page there are 2 pages and the page is corrected.',
	},
	imports: [HlmPaginationNextNumberedStory],
	render: () => ({
		template: '<hlm-pagination-next-numbered-story/>',
	}),
};

@Component({
	selector: 'hlm-pagination-next-query-params-story',
	imports: [HlmPaginationImports],
	template: `
		<hlm-numbered-pagination-query-params [currentPage]="page()" [(itemsPerPage)]="pageSize" [totalItems]="50" />
		<p class="${hlmP}" data-testid="page">Page {{ page() }}</p>
	`,
})
class HlmPaginationNextQueryParamsStory {
	private readonly _params = toSignal(inject(ActivatedRoute).queryParamMap);
	public readonly page = computed(() => Number(this._params()?.get('page') ?? 1));
	public readonly pageSize = signal(10);
}

/** The numbered pagination with links: the page lives in the page query parameter. */
export const QueryParams: Story<HlmPagination> = {
	notes: {
		try: 'Click 3, then Next. Look at the address bar.',
		expect: 'Each click navigates to ?page=N and the current page follows the URL. On page 5 Next has no link.',
	},
	imports: [HlmPaginationNextQueryParamsStory],
	render: () => ({
		template: '<hlm-pagination-next-query-params-story/>',
	}),
};

@Component({
	selector: 'hlm-pagination-next-form-story',
	imports: [HlmPaginationImports, ReactiveFormsModule],
	template: `
		<div class="flex flex-col items-center gap-2 p-4">
			<nav hlmPagination [formControl]="page" pageCount="3">
				<ul hlmPaginationContent>
					<li hlmPaginationItem><hlm-pagination-previous /></li>
					<li hlmPaginationItem><button hlmPaginationButton page="1">1</button></li>
					<li hlmPaginationItem><button hlmPaginationButton page="2">2</button></li>
					<li hlmPaginationItem><button hlmPaginationButton page="3">3</button></li>
					<li hlmPaginationItem><hlm-pagination-next /></li>
				</ul>
			</nav>
			<p class="${hlmP}" data-testid="page">Form value: {{ page.value }}</p>
			<button class="underline" (click)="toggle()">{{ page.disabled ? 'Enable' : 'Disable' }}</button>
		</div>
	`,
})
class HlmPaginationNextFormStory {
	protected readonly page = new FormControl(2);

	protected toggle(): void {
		if (this.page.disabled) this.page.enable();
		else this.page.disable();
	}
}

/** The pagination as a form control: the page is the control's value. */
export const Form: Story<HlmPagination> = {
	notes: {
		try: 'Click 3, then Disable, then click 1.',
		expect: 'The form value follows the page. While disabled, no control reacts.',
	},
	imports: [HlmPaginationNextFormStory],
	render: () => ({
		template: '<hlm-pagination-next-form-story/>',
	}),
};
