import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { disabled, form, FormField } from '@angular/forms/signals';
import { provideRouter, Router } from '@angular/router';
import { fireEvent, render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { HlmNumberedPagination } from './hlm-numbered-pagination';
import { HlmNumberedPaginationQueryParams } from './hlm-numbered-pagination-query-params';
import { HlmPagination } from './hlm-pagination';
import { HlmPaginationButton } from './hlm-pagination-button';
import { HlmPaginationContent } from './hlm-pagination-content';
import { HlmPaginationFirst } from './hlm-pagination-first';
import { HlmPaginationItem } from './hlm-pagination-item';
import { HlmPaginationLast } from './hlm-pagination-last';
import { HlmPaginationNext } from './hlm-pagination-next';
import { HlmPaginationPrevious } from './hlm-pagination-previous';
import { provideHlmPaginationConfig } from './hlm-pagination.token';

const SIGNAL_START = { page: 2 };

@Component({
	imports: [HlmNumberedPagination],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-numbered-pagination
			[(currentPage)]="page"
			[(itemsPerPage)]="pageSize"
			[totalItems]="totalItems()"
			[maxSize]="maxSize()"
			[pageSizes]="pageSizes()"
			[disabled]="disabled()"
		/>
	`,
})
class NumberedHost {
	public readonly page = signal(1);
	public readonly pageSize = signal(10);
	public readonly totalItems = signal(100);
	public readonly maxSize = signal(7);
	public readonly pageSizes = signal<readonly number[]>([10, 20, 50, 100]);
	public readonly disabled = signal(false);
}

@Component({
	imports: [HlmNumberedPaginationQueryParams],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-numbered-pagination-query-params
			link="/items"
			[currentPage]="2"
			[(itemsPerPage)]="pageSize"
			[totalItems]="100"
			[disabled]="disabled()"
		/>
	`,
})
class QueryParamsHost {
	public readonly pageSize = signal(10);
	public readonly disabled = signal(false);
}

@Component({
	imports: [
		HlmPagination,
		HlmPaginationContent,
		HlmPaginationItem,
		HlmPaginationButton,
		HlmPaginationFirst,
		HlmPaginationPrevious,
		HlmPaginationNext,
		HlmPaginationLast,
	],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<nav hlmPagination [aria-label]="label()" [(page)]="page" pageCount="3">
			<ul hlmPaginationContent>
				<li hlmPaginationItem><hlm-pagination-first /></li>
				<li hlmPaginationItem><hlm-pagination-previous /></li>
				<li hlmPaginationItem><button hlmPaginationButton page="2">2</button></li>
				<li hlmPaginationItem><hlm-pagination-next link="/next" /></li>
				<li hlmPaginationItem><hlm-pagination-last /></li>
			</ul>
		</nav>
	`,
})
class PartsHost {
	public readonly label = signal('pagination');
	public readonly page = signal(1);
}

@Component({
	imports: [HlmPagination, HlmPaginationButton, HlmPaginationNext, ReactiveFormsModule, FormField],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<nav hlmPagination data-testid="reactive" [formControl]="control" pageCount="3">
			<button hlmPaginationButton page="3">3</button>
			<hlm-pagination-next />
		</nav>
		<nav hlmPagination data-testid="signal" [formField]="f.page" pageCount="3">
			<button hlmPaginationButton page="1">1</button>
		</nav>
	`,
})
class FormsHost {
	public readonly control = new FormControl(1);
	public readonly isDisabled = signal(false);
	public readonly model = signal({ page: SIGNAL_START.page });
	public readonly f = form(this.model, (path) => {
		disabled(path.page, () => this.isDisabled());
	});
}

function button(name: string): HTMLElement {
	return screen.getByRole('button', { name });
}

describe('HlmNumberedPagination', () => {
	it('shows an ellipsis when there are more pages than maxSize [ng-pag-2]', async () => {
		const { fixture } = await render(NumberedHost);
		fixture.componentInstance.page.set(5);
		await fixture.whenStable();

		expect(screen.getAllByText('More pages')).toHaveLength(2);
		expect(screen.getAllByRole('button', { name: /^\d+$/ }).map((page) => page.textContent?.trim())).toEqual([
			'1',
			'4',
			'5',
			'6',
			'10',
		]);
	});

	it('corrects a current page above the last page to the last page [ng-pag-6]', async () => {
		const { fixture } = await render(NumberedHost);
		fixture.componentInstance.page.set(12);
		await fixture.whenStable();

		expect(fixture.componentInstance.page()).toBe(10);
		expect(button('10')).toHaveAttribute('aria-current', 'page');
	});

	it('corrects a current page below 1 to 1 [ng-pag-7]', async () => {
		const { fixture } = await render(NumberedHost);
		fixture.componentInstance.page.set(0);
		await fixture.whenStable();

		expect(fixture.componentInstance.page()).toBe(1);
		expect(button('1')).toHaveAttribute('aria-current', 'page');
	});

	it('shows one page and disables Previous and Next when there are no items', async () => {
		const { fixture } = await render(NumberedHost);
		fixture.componentInstance.totalItems.set(0);
		await fixture.whenStable();

		expect(screen.getAllByRole('button', { name: /^\d+$/ })).toHaveLength(1);
		expect(button('Go to previous page')).toBeDisabled();
		expect(button('Go to next page')).toBeDisabled();
	});

	it('sets itemsPerPage and corrects the page when a page size is chosen [ng-pag-22]', async () => {
		const user = userEvent.setup();
		const { fixture } = await render(NumberedHost);
		fixture.componentInstance.page.set(8);
		await fixture.whenStable();

		await user.click(screen.getByRole('combobox', { name: 'Items per page' }));
		await user.click(await screen.findByRole('option', { name: '50' }));
		await fixture.whenStable();

		expect(fixture.componentInstance.pageSize()).toBe(50);
		expect(fixture.componentInstance.page()).toBe(2);
	});

	it('adds the current page size to the options when pageSizes lacks it [ng-pag-23]', async () => {
		const user = userEvent.setup();
		const { fixture } = await render(NumberedHost);
		fixture.componentInstance.pageSizes.set([20, 50]);
		await fixture.whenStable();

		await user.click(screen.getByRole('combobox', { name: 'Items per page' }));
		const options = await screen.findAllByRole('option');
		expect(options.map((option) => option.textContent?.trim())).toEqual(['10', '20', '50']);
	});

	it('disables every control when it is disabled [ng-pag-37]', async () => {
		const { fixture } = await render(NumberedHost);
		fixture.componentInstance.page.set(2);
		fixture.componentInstance.disabled.set(true);
		await fixture.whenStable();

		for (const name of ['Go to previous page', '1', '2', '3', 'Go to next page']) expect(button(name)).toBeDisabled();
		fireEvent.click(button('3'));
		await fixture.whenStable();
		expect(fixture.componentInstance.page()).toBe(2);
	});
});

describe('HlmNumberedPaginationQueryParams', () => {
	it('links each page with the page query parameter and merges the others [ng-pag-24]', async () => {
		const { fixture } = await render(QueryParamsHost, { providers: [provideRouter([{ path: '**', children: [] }])] });
		await fixture.ngZone?.run(() => fixture.debugElement.injector.get(Router).navigateByUrl('/items?sort=name'));
		await fixture.whenStable();

		const three = screen.getByRole('link', { name: '3' });
		expect(three.getAttribute('href')).toBe('/items?sort=name&page=3');
		expect(screen.getByRole('link', { name: 'Go to next page' }).getAttribute('href')).toBe('/items?sort=name&page=3');
		expect(screen.getByRole('link', { name: 'Go to previous page' }).getAttribute('href')).toBe(
			'/items?sort=name&page=1',
		);
		expect(screen.getByText('2', { selector: 'a[aria-current="page"]' })).not.toHaveAttribute('href');
	});

	it('takes the href off every link and cancels a click when it is disabled [ng-pag-37]', async () => {
		const { fixture } = await render(QueryParamsHost, { providers: [provideRouter([{ path: '**', children: [] }])] });
		const router = fixture.debugElement.injector.get(Router);
		await fixture.ngZone?.run(() => router.navigateByUrl('/items?page=2'));
		fixture.componentInstance.disabled.set(true);
		await fixture.whenStable();

		const links = ['Go to previous page', '1', '2', '3', 'Go to next page'].map((name) =>
			screen.getByRole('link', { name }),
		);
		for (const link of links) {
			expect(link).not.toHaveAttribute('href');
			expect(link).toHaveAttribute('aria-disabled', 'true');
			expect(link).toHaveAttribute('tabindex', '-1');
		}
		expect(fireEvent.click(screen.getByRole('link', { name: '3' }))).toBe(false);
		await fixture.whenStable();
		expect(router.url).toBe('/items?page=2');
	});
});

describe('HlmPagination parts', () => {
	it('names the navigation landmark pagination, which the aria-label input changes [ng-pag-9]', async () => {
		const { fixture } = await render(PartsHost, { providers: [provideRouter([])] });
		expect(screen.getByRole('navigation', { name: 'pagination' })).toBeInTheDocument();

		fixture.componentInstance.label.set('results pages');
		await fixture.whenStable();
		expect(screen.getByRole('navigation', { name: 'results pages' })).toBeInTheDocument();
	});

	it('renders Previous and Next as a button without link and as a link with it [ng-pag-10]', async () => {
		await render(PartsHost, { providers: [provideRouter([])] });

		expect(button('Go to previous page').tagName).toBe('BUTTON');
		expect(screen.getByRole('link', { name: 'Go to next page' })).toHaveAttribute('href', '/next');
	});

	it('steps with First and Last and labels them from the config [ng-pag-36]', async () => {
		const { fixture } = await render(PartsHost, {
			providers: [provideRouter([]), provideHlmPaginationConfig({ firstAriaLabel: 'Erste Seite', lastLabel: 'Ende' })],
		});

		expect(button('Erste Seite')).toBeDisabled();
		expect(button('Go to last page').textContent?.trim()).toBe('Ende');

		fireEvent.click(button('Go to last page'));
		await fixture.whenStable();
		expect(fixture.componentInstance.page()).toBe(3);
		expect(button('Go to last page')).toBeDisabled();
		expect(screen.getByLabelText('Go to next page')).not.toHaveAttribute('href');

		fireEvent.click(button('Erste Seite'));
		await fixture.whenStable();
		expect(fixture.componentInstance.page()).toBe(1);
	});

	it('outlines the current page button and marks it active [ng-pag-1]', async () => {
		const { fixture } = await render(PartsHost, { providers: [provideRouter([])] });
		const two = button('2');
		expect(two).not.toHaveAttribute('data-active');

		fireEvent.click(two);
		await fixture.whenStable();
		expect(two).toHaveAttribute('data-active', 'true');
		expect(two).toHaveAttribute('aria-current', 'page');
		expect(two.className).toContain('spartan-button-variant-outline');
	});

	it('binds a form control and a signal forms field to the page [ng-pag-38]', async () => {
		SIGNAL_START.page = 2;
		const { fixture } = await render(FormsHost, { providers: [provideRouter([])] });
		const reactive = screen.getByTestId('reactive');
		expect(reactive).toHaveAttribute('data-page', '1');

		fireEvent.click(button('3'));
		await fixture.whenStable();
		expect(fixture.componentInstance.control.value).toBe(3);

		fixture.componentInstance.control.disable();
		await fixture.whenStable();
		expect(reactive).toHaveAttribute('data-disabled', '');

		const signalNav = screen.getByTestId('signal');
		expect(signalNav).toHaveAttribute('data-page', '2');
		fireEvent.click(button('1'));
		await fixture.whenStable();
		expect(fixture.componentInstance.model().page).toBe(1);
	});
});
