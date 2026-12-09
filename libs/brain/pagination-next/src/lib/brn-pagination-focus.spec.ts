import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { fireEvent, render, screen } from '@testing-library/angular';
import { userEvent } from 'vitest/browser';
import { BrnPagination } from './brn-pagination';
import { BrnPaginationButton } from './brn-pagination-button';
import { BrnPaginationNext, BrnPaginationPrevious } from './brn-pagination-edges';

@Component({
	imports: [BrnPagination, BrnPaginationButton, BrnPaginationNext, BrnPaginationPrevious],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<nav brnPagination [(page)]="page" [pageCount]="pageCount()">
			<button brnPaginationPrevious>Previous</button>
			@for (number of pages(); track number) {
				<button brnPaginationButton [page]="number">{{ number }}</button>
			}
			@if (showNext()) {
				<button brnPaginationNext>Next</button>
			}
		</nav>
		<button data-testid="outside">Outside</button>
		<p data-testid="text">Text</p>
	`,
})
class FocusHost {
	public readonly pagination = viewChild.required(BrnPagination);
	public readonly page = signal(2);
	public readonly pageCount = signal(3);
	public readonly showNext = signal(true);
	public readonly pages = signal([1, 2, 3]);
}

@Component({
	imports: [BrnPagination, BrnPaginationButton],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<nav brnPagination [(page)]="page" pageCount="3">
			<a data-testid="page-3" href="#page-3" brnPaginationButton page="3">3</a>
		</nav>
	`,
})
class LinkHost {
	public readonly page = signal(1);
}

function button(name: string): HTMLElement {
	return screen.getByRole('button', { name });
}

describe('BrnPagination focus', () => {
	it('moves focus to the current page when the focused Next is disabled on the last page [ng-pag-31]', async () => {
		const { fixture } = await render(FocusHost);
		button('Next').focus();
		fireEvent.click(button('Next'));
		await fixture.whenStable();

		expect(fixture.componentInstance.page()).toBe(3);
		expect(button('Next')).toBeDisabled();
		expect(button('3')).toHaveFocus();
	});

	it('moves focus to the current page when the focused control is removed [ng-pag-32]', async () => {
		const { fixture } = await render(FocusHost);
		button('Next').focus();
		fixture.componentInstance.showNext.set(false);
		await fixture.whenStable();

		expect(screen.queryByRole('button', { name: 'Next' })).not.toBeInTheDocument();
		expect(button('2')).toHaveFocus();
	});

	it('moves focus to the current page when the focused page button is removed [ng-pag-32]', async () => {
		const { fixture } = await render(FocusHost);
		button('3').focus();
		fixture.componentInstance.pages.set([1, 2]);
		await fixture.whenStable();

		expect(button('2')).toHaveFocus();
	});

	it('leaves focus alone once it moved out of the pagination [ng-pag-33]', async () => {
		const { fixture } = await render(FocusHost);
		button('Next').focus();
		screen.getByTestId('outside').focus();
		fixture.componentInstance.showNext.set(false);
		await fixture.whenStable();

		expect(screen.getByTestId('outside')).toHaveFocus();
	});

	it('forgets the focused control once a click on a non-focusable area blurs it [ng-pag-33]', async () => {
		const { fixture } = await render(FocusHost);
		await userEvent.click(button('3'));
		await fixture.whenStable();
		expect(button('3')).toHaveFocus();
		expect(fixture.componentInstance.pagination().state()).toMatchObject({ focus: { kind: 'inside' } });

		await userEvent.click(screen.getByTestId('text'));
		await fixture.whenStable();
		expect(document.body).toHaveFocus();
		expect(fixture.componentInstance.pagination().state()).toMatchObject({ focus: { kind: 'outside' } });

		fixture.componentInstance.pages.set([1, 2]);
		await fixture.whenStable();
		expect(screen.queryByRole('button', { name: '3' })).not.toBeInTheDocument();
		expect(document.body).toHaveFocus();
	});

	it('leaves Enter on a link with an href to the browser and requests the page on its click [ng-pag-34]', async () => {
		const { fixture } = await render(LinkHost);
		const link = screen.getByTestId('page-3');

		const enter = fireEvent.keyDown(link, { key: 'Enter' });
		await fixture.whenStable();
		expect(enter).toBe(true);
		expect(fixture.componentInstance.page()).toBe(1);

		fireEvent.click(link);
		await fixture.whenStable();
		expect(fixture.componentInstance.page()).toBe(3);
	});
});
