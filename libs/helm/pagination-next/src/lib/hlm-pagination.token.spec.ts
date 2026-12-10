import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { HlmNumberedPagination } from './hlm-numbered-pagination';
import { HlmNumberedPaginationQueryParams } from './hlm-numbered-pagination-query-params';
import { HlmPagination } from './hlm-pagination';
import { HlmPaginationNext } from './hlm-pagination-next';
import { HlmPaginationPrevious } from './hlm-pagination-previous';
import { provideHlmPaginationConfig } from './hlm-pagination.token';

@Component({
	selector: 'hlm-mock-links',
	imports: [HlmPagination, HlmPaginationPrevious, HlmPaginationNext],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<nav hlmPagination [page]="2" pageCount="3">
			<hlm-pagination-previous link="." />
			<hlm-pagination-next link="." />
		</nav>
	`,
})
class HlmMockLinks {}

@Component({
	selector: 'hlm-mock-numbered',
	imports: [HlmNumberedPagination],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-numbered-pagination [currentPage]="2" [itemsPerPage]="10" [totalItems]="50" />
	`,
})
class HlmMockNumbered {}

@Component({
	selector: 'hlm-mock-numbered-overrides',
	imports: [HlmNumberedPagination],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-numbered-pagination
			[currentPage]="2"
			[itemsPerPage]="10"
			[totalItems]="50"
			totalItemsLabel="elementi"
			pagesLabel="pagine"
			previousLabel="Indietro"
			previousAriaLabel="Pagina precedente"
			nextLabel="Avanti"
			nextAriaLabel="Pagina successiva"
		/>
	`,
})
class HlmMockNumberedOverrides {}

@Component({
	selector: 'hlm-mock-numbered-query-params',
	imports: [HlmNumberedPaginationQueryParams],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-numbered-pagination-query-params [currentPage]="2" [itemsPerPage]="10" [totalItems]="50" />
	`,
})
class HlmMockNumberedQueryParams {}

function render<T>(component: new () => T): HTMLElement {
	const fixture = TestBed.createComponent(component);
	fixture.detectChanges();
	return fixture.nativeElement;
}

function previousLink(el: HTMLElement): HTMLElement {
	return el.querySelector('hlm-pagination-previous a, hlm-pagination-previous button') as HTMLElement;
}

function nextLink(el: HTMLElement): HTMLElement {
	return el.querySelector('hlm-pagination-next a, hlm-pagination-next button') as HTMLElement;
}

describe('HlmPaginationConfig', () => {
	describe('without a provider', () => {
		beforeEach(() => {
			TestBed.configureTestingModule({ providers: [provideRouter([])] });
		});

		it('should keep the existing default labels on previous and next [old-pag-13, ng-pag-25]', () => {
			const el = render(HlmMockLinks);

			expect(previousLink(el).textContent?.trim()).toBe('Previous');
			expect(previousLink(el).getAttribute('aria-label')).toBe('Go to previous page');
			expect(nextLink(el).textContent?.trim()).toBe('Next');
			expect(nextLink(el).getAttribute('aria-label')).toBe('Go to next page');
		});

		it('should keep the existing default labels on numbered pagination [old-pag-14, ng-pag-26]', () => {
			const el = render(HlmMockNumbered);

			expect(el.textContent).toContain('total items');
			expect(el.textContent).toContain('pages');
			expect(previousLink(el).textContent?.trim()).toBe('Previous');
			expect(nextLink(el).textContent?.trim()).toBe('Next');
		});

		it('should prefer input overrides over the defaults [old-pag-15, ng-pag-27]', () => {
			const el = render(HlmMockNumberedOverrides);

			expect(el.textContent).toContain('elementi');
			expect(el.textContent).toContain('pagine');
			expect(previousLink(el).textContent?.trim()).toBe('Indietro');
			expect(previousLink(el).getAttribute('aria-label')).toBe('Pagina precedente');
			expect(nextLink(el).textContent?.trim()).toBe('Avanti');
			expect(nextLink(el).getAttribute('aria-label')).toBe('Pagina successiva');
		});
	});

	describe('with provideHlmPaginationConfig', () => {
		beforeEach(() => {
			TestBed.configureTestingModule({
				providers: [
					provideRouter([]),
					provideHlmPaginationConfig({
						totalItemsLabel: 'elementi',
						pagesLabel: 'pagine',
						previousLabel: 'Indietro',
						previousAriaLabel: 'Pagina precedente',
						nextLabel: 'Avanti',
					}),
				],
			});
		});

		it('should apply the config to previous and next, falling back to defaults for missing keys [old-pag-16, ng-pag-28]', () => {
			const el = render(HlmMockLinks);

			expect(previousLink(el).textContent?.trim()).toBe('Indietro');
			expect(previousLink(el).getAttribute('aria-label')).toBe('Pagina precedente');
			expect(nextLink(el).textContent?.trim()).toBe('Avanti');
			expect(nextLink(el).getAttribute('aria-label')).toBe('Go to next page');
		});

		it('should apply the config to numbered pagination [old-pag-17, ng-pag-29]', () => {
			const el = render(HlmMockNumbered);

			expect(el.textContent).toContain('elementi');
			expect(el.textContent).toContain('pagine');
			expect(previousLink(el).getAttribute('aria-label')).toBe('Pagina precedente');
			expect(nextLink(el).textContent?.trim()).toBe('Avanti');
		});

		it('should apply the config to numbered pagination with query params [old-pag-18, ng-pag-30]', () => {
			const el = render(HlmMockNumberedQueryParams);

			expect(el.textContent).toContain('elementi');
			expect(el.textContent).toContain('pagine');
			expect(previousLink(el).getAttribute('aria-label')).toBe('Pagina precedente');
			expect(nextLink(el).textContent?.trim()).toBe('Avanti');
		});
	});
});
