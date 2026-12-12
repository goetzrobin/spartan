import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { HlmNumberedPagination } from './hlm-numbered-pagination';
import { HlmNumberedPaginationQueryParams } from './hlm-numbered-pagination-query-params';

@Component({
	selector: 'hlm-numbered-pagination-removed-host',
	imports: [HlmNumberedPagination],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-numbered-pagination
			[(currentPage)]="page"
			[(itemsPerPage)]="pageSize"
			[totalItems]="totalItems()"
			edgesAtLimit="removed"
		/>
	`,
})
class RemovedEdgesHost {
	public readonly page = signal(1);
	public readonly pageSize = signal(10);
	public readonly totalItems = signal(100);
}

@Component({
	selector: 'hlm-numbered-pagination-query-params-removed-host',
	imports: [HlmNumberedPaginationQueryParams],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-numbered-pagination-query-params
			link="/items"
			[currentPage]="page()"
			[(itemsPerPage)]="pageSize"
			[totalItems]="100"
			edgesAtLimit="removed"
		/>
	`,
})
class QueryParamsRemovedEdgesHost {
	public readonly page = signal(1);
	public readonly pageSize = signal(10);
}

@Component({
	selector: 'hlm-numbered-pagination-invalid-edges-host',
	imports: [HlmNumberedPagination],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-numbered-pagination [totalItems]="100" edgesAtLimit="hidden" />
	`,
})
class InvalidEdgesHost {}

@Component({
	selector: 'hlm-numbered-pagination-query-params-invalid-edges-host',
	imports: [HlmNumberedPaginationQueryParams],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-numbered-pagination-query-params link="/items" [currentPage]="1" [totalItems]="100" edgesAtLimit="hidden" />
	`,
})
class QueryParamsInvalidEdgesHost {}

const INVALID_EDGES = 'HlmPagination: edgesAtLimit must be one of disabled, removed, got "hidden".';

describe('HlmNumberedPagination with edgesAtLimit removed', () => {
	const previous = () => screen.queryByRole('button', { name: 'Go to previous page' });
	const next = () => screen.queryByRole('button', { name: 'Go to next page' });

	it('removes Previous on the first page [ng-pag-3]', async () => {
		await render(RemovedEdgesHost);
		expect(previous()).not.toBeInTheDocument();
		expect(next()).toBeInTheDocument();
	});

	it('removes Next on the last page [ng-pag-4]', async () => {
		const { fixture } = await render(RemovedEdgesHost);
		fixture.componentInstance.page.set(10);
		await fixture.whenStable();
		expect(next()).not.toBeInTheDocument();
		expect(previous()).toBeInTheDocument();
	});

	it('shows one page and no Previous or Next when there are no items [ng-pag-8]', async () => {
		const { fixture } = await render(RemovedEdgesHost);
		fixture.componentInstance.totalItems.set(0);
		await fixture.whenStable();
		expect(screen.getAllByRole('button', { name: /^\d+$/ }).map((button) => button.textContent?.trim())).toEqual(['1']);
		expect(previous()).not.toBeInTheDocument();
		expect(next()).not.toBeInTheDocument();
	});

	it('moves focus to the current page when the focused Previous disappears [ng-pag-13]', async () => {
		const user = userEvent.setup();
		const { fixture } = await render(RemovedEdgesHost);
		fixture.componentInstance.page.set(2);
		await fixture.whenStable();
		previous()?.focus();
		await user.keyboard('{Enter}');
		await fixture.whenStable();
		expect(fixture.componentInstance.page()).toBe(1);
		expect(previous()).not.toBeInTheDocument();
		expect(screen.getByRole('button', { name: '1' })).toHaveFocus();
	});

	it('moves focus to the current page when the focused Next disappears [ng-pag-14]', async () => {
		const user = userEvent.setup();
		const { fixture } = await render(RemovedEdgesHost);
		fixture.componentInstance.page.set(9);
		await fixture.whenStable();
		next()?.focus();
		await user.keyboard('{Enter}');
		await fixture.whenStable();
		expect(fixture.componentInstance.page()).toBe(10);
		expect(next()).not.toBeInTheDocument();
		expect(screen.getByRole('button', { name: '10' })).toHaveFocus();
	});
});

describe('HlmNumberedPaginationQueryParams with edgesAtLimit removed', () => {
	const previous = () => screen.queryByLabelText('Go to previous page');
	const next = () => screen.queryByLabelText('Go to next page');

	it('removes the Previous link on the first page', async () => {
		await render(QueryParamsRemovedEdgesHost, { providers: [provideRouter([])] });
		expect(previous()).not.toBeInTheDocument();
		expect(next()).toHaveAttribute('href');
	});

	it('removes the Next link on the last page', async () => {
		const { fixture } = await render(QueryParamsRemovedEdgesHost, { providers: [provideRouter([])] });
		fixture.componentInstance.page.set(10);
		await fixture.whenStable();
		expect(next()).not.toBeInTheDocument();
		expect(previous()).toHaveAttribute('href');
	});
});

describe('edgesAtLimit with a value that is not disabled or removed', () => {
	it('throws a fix-it error on HlmNumberedPagination', () => {
		expect(() => {
			TestBed.createComponent(InvalidEdgesHost).detectChanges();
		}).toThrow(INVALID_EDGES);
	});

	it('throws a fix-it error on HlmNumberedPaginationQueryParams', () => {
		TestBed.configureTestingModule({ providers: [provideRouter([])] });
		expect(() => {
			TestBed.createComponent(QueryParamsInvalidEdgesHost).detectChanges();
		}).toThrow(INVALID_EDGES);
	});
});
