import { By } from '@angular/platform-browser';
import { fireEvent, render } from '@testing-library/angular';
import { BrnPagination } from './brn-pagination';
import { BrnPaginationButton } from './brn-pagination-button';
import {
	BrnPaginationFirst,
	BrnPaginationLast,
	BrnPaginationNext,
	BrnPaginationPrevious,
} from './brn-pagination-edges';

const allImports = [
	BrnPagination,
	BrnPaginationButton,
	BrnPaginationFirst,
	BrnPaginationLast,
	BrnPaginationNext,
	BrnPaginationPrevious,
];

describe('BrnPagination (ng-primitives pagination-primitive.test.ts)', () => {
	describe('roles & attributes', () => {
		it('should initialise correctly with defaults [ngpag-14]', async () => {
			const { getByRole } = await render(`<div brnPagination></div>`, {
				imports: [BrnPagination],
			});
			const pagination = getByRole('navigation');
			expect(pagination).toHaveAttribute('role', 'navigation');
			expect(pagination).toHaveAttribute('data-page', '1');
			expect(pagination).toHaveAttribute('data-page-count', '0');
			expect(pagination).toHaveAttribute('data-first-page');
			expect(pagination).toHaveAttribute('data-last-page');
			expect(pagination).not.toHaveAttribute('data-disabled');
		});

		it('should reflect input values as data attributes [ngpag-15]', async () => {
			const { getByRole } = await render(`<div brnPagination [page]="3" [pageCount]="5" [disabled]="true"></div>`, {
				imports: [BrnPagination],
			});
			const pagination = getByRole('navigation');
			expect(pagination).toHaveAttribute('data-page', '3');
			expect(pagination).toHaveAttribute('data-page-count', '5');
			expect(pagination).toHaveAttribute('data-disabled');
			expect(pagination).not.toHaveAttribute('data-first-page');
			expect(pagination).not.toHaveAttribute('data-last-page');
		});

		it('should set data-first-page and data-last-page correctly [ngpag-16]', async () => {
			const { rerender, getByRole, fixture } = await render(
				`<div brnPagination [page]="page" [pageCount]="pageCount"></div>`,
				{
					imports: [BrnPagination],
					componentProperties: { page: 1, pageCount: 2 },
				},
			);
			await fixture.whenStable();
			let pagination = getByRole('navigation');
			expect(pagination).toHaveAttribute('data-first-page');
			expect(pagination).not.toHaveAttribute('data-last-page');

			await rerender({ componentProperties: { page: 2, pageCount: 2 } });
			await fixture.whenStable();
			pagination = getByRole('navigation');
			expect(pagination).not.toHaveAttribute('data-first-page');
			expect(pagination).toHaveAttribute('data-last-page');
		});

		it('should update data attributes when inputs change [ngpag-17]', async () => {
			const { rerender, getByRole, fixture } = await render(
				`<div brnPagination [page]="page" [pageCount]="pageCount" [disabled]="disabled"></div>`,
				{
					imports: [BrnPagination],
					componentProperties: { page: 1, pageCount: 2, disabled: false },
				},
			);
			await fixture.whenStable();
			let pagination = getByRole('navigation');
			expect(pagination).toHaveAttribute('data-page', '1');
			expect(pagination).toHaveAttribute('data-page-count', '2');
			expect(pagination).not.toHaveAttribute('data-disabled');

			await rerender({ componentProperties: { page: 2, pageCount: 2, disabled: true } });
			await fixture.whenStable();
			pagination = getByRole('navigation');
			expect(pagination).toHaveAttribute('data-page', '2');
			expect(pagination).toHaveAttribute('data-page-count', '2');
			expect(pagination).toHaveAttribute('data-disabled');
		});
	});

	describe('page navigation via BrnPaginationButton', () => {
		it('should emit pageChange and update the page when a page button is clicked [ngpag-18]', async () => {
			const onPageChange = vi.fn();
			const { getByRole, getByTestId, fixture } = await render(
				`<div
            [(page)]="page"
            [pageCount]="5"
            (pageChange)="onPageChange($event)"
            brnPagination
          >
          <button data-testid="go-to-page-3" brnPaginationButton page="3">Go to Page 3</button>
        </div>`,
				{
					imports: [BrnPagination, BrnPaginationButton],
					componentProperties: { page: 1, onPageChange },
				},
			);

			const pagination = getByRole('navigation');
			expect(pagination).toHaveAttribute('data-page', '1');

			fireEvent.click(getByTestId('go-to-page-3'));
			await fixture.whenStable();

			expect(onPageChange).toHaveBeenCalledWith(3);
			expect(pagination).toHaveAttribute('data-page', '3');
			expect(pagination).not.toHaveAttribute('data-first-page');
			expect(pagination).not.toHaveAttribute('data-last-page');
		});

		it('should stay uncontrolled when the page binding is explicitly undefined [ngpag-19]', async () => {
			const { getByRole } = await render(
				`<div brnPagination [page]="page" [defaultPage]="3" [pageCount]="5">
          <button data-testid="page-2" brnPaginationButton page="2">2</button>
        </div>`,
				{
					imports: [BrnPagination, BrnPaginationButton],
					componentProperties: { page: undefined },
				},
			);

			expect(getByRole('navigation')).toHaveAttribute('data-page', '3');
		});

		it('should fall back to the declared default page when defaultPage is explicitly undefined [ngpag-20]', async () => {
			const { getByRole } = await render(
				`<div brnPagination [defaultPage]="page" [pageCount]="5">
          <button data-testid="page-2" brnPaginationButton page="2">2</button>
        </div>`,
				{
					imports: [BrnPagination, BrnPaginationButton],
					componentProperties: { page: undefined },
				},
			);

			expect(getByRole('navigation')).toHaveAttribute('data-page', '1');
		});

		it('should mark the active page button with data-selected and aria-current [ngpag-21]', async () => {
			const { getByTestId, fixture } = await render(
				`<div brnPagination [page]="2" [pageCount]="3">
          <button data-testid="page-1" brnPaginationButton page="1">1</button>
          <button data-testid="page-2" brnPaginationButton page="2">2</button>
        </div>`,
				{ imports: [BrnPagination, BrnPaginationButton] },
			);
			await fixture.whenStable();

			expect(getByTestId('page-2')).toHaveAttribute('data-selected', '');
			expect(getByTestId('page-1')).not.toHaveAttribute('data-selected');
			expect(getByTestId('page-2')).toHaveAttribute('data-page', '2');

			expect(getByTestId('page-2')).toHaveAttribute('aria-current', 'page');
			expect(getByTestId('page-1')).not.toHaveAttribute('aria-current');
		});

		it('should navigate with Enter and Space keydown on non-button controls [ngpag-22]', async () => {
			const { getByRole, getByTestId, fixture } = await render(
				`<div brnPagination [(page)]="page" [pageCount]="5">
          <a data-testid="first-page-button" brnPaginationFirst>First</a>
          <a data-testid="previous-page-button" brnPaginationPrevious>Previous</a>
          <a data-testid="go-to-page-4" brnPaginationButton page="4">Go to Page 4</a>
          <a data-testid="next-page-button" brnPaginationNext>Next</a>
          <a data-testid="last-page-button" brnPaginationLast>Last</a>
        </div>`,
				{
					imports: allImports,
					componentProperties: { page: 3 },
				},
			);
			const pagination = getByRole('navigation');
			expect(pagination).toHaveAttribute('data-page', '3');

			fireEvent.keyDown(getByTestId('first-page-button'), { key: 'Enter' });
			await fixture.whenStable();
			expect(pagination).toHaveAttribute('data-page', '1');

			fireEvent.keyDown(getByTestId('next-page-button'), { key: 'Enter' });
			await fixture.whenStable();
			expect(pagination).toHaveAttribute('data-page', '2');

			fireEvent.keyDown(getByTestId('go-to-page-4'), { key: ' ' });
			await fixture.whenStable();
			expect(pagination).toHaveAttribute('data-page', '4');

			fireEvent.keyDown(getByTestId('previous-page-button'), { key: ' ' });
			await fixture.whenStable();
			expect(pagination).toHaveAttribute('data-page', '3');

			fireEvent.keyDown(getByTestId('last-page-button'), { key: 'Enter' });
			await fixture.whenStable();
			expect(pagination).toHaveAttribute('data-page', '5');
		});

		it('should ignore repeated keydown events [ngpag-23]', async () => {
			const { getByRole, getByTestId, fixture } = await render(
				`<div brnPagination [(page)]="page" [pageCount]="5">
          <a data-testid="previous-page-button" brnPaginationPrevious>Previous</a>
        </div>`,
				{
					imports: [BrnPagination, BrnPaginationPrevious],
					componentProperties: { page: 3 },
				},
			);
			const pagination = getByRole('navigation');
			const previous = getByTestId('previous-page-button');
			expect(pagination).toHaveAttribute('data-page', '3');

			fireEvent.keyDown(previous, { key: 'Enter' });
			fireEvent.keyDown(previous, { key: 'Enter', repeat: true });
			await fixture.whenStable();
			expect(pagination).toHaveAttribute('data-page', '2');
		});

		it('should ignore keys other than Enter and Space [ngpag-24]', async () => {
			const { getByRole, getByTestId, fixture } = await render(
				`<div brnPagination [(page)]="page" [pageCount]="5">
          <a data-testid="next-page-button" brnPaginationNext>Next</a>
        </div>`,
				{
					imports: [BrnPagination, BrnPaginationNext],
					componentProperties: { page: 2 },
				},
			);
			const pagination = getByRole('navigation');
			fireEvent.keyDown(getByTestId('next-page-button'), { key: 'ArrowRight' });
			await fixture.whenStable();
			expect(pagination).toHaveAttribute('data-page', '2');
		});
	});

	describe('first / last / next / previous', () => {
		it('should navigate to the first page when the first button is clicked [ngpag-25]', async () => {
			const { getByRole, getByTestId, fixture } = await render(
				`<div brnPagination [(page)]="page" [pageCount]="5">
          <button data-testid="first-page-button" brnPaginationFirst>First</button>
        </div>`,
				{
					imports: [BrnPagination, BrnPaginationFirst],
					componentProperties: { page: 3 },
				},
			);
			const pagination = getByRole('navigation');
			expect(pagination).toHaveAttribute('data-page', '3');

			fireEvent.click(getByTestId('first-page-button'));
			await fixture.whenStable();
			expect(pagination).toHaveAttribute('data-page', '1');
		});

		it('should navigate to the last page when the last button is clicked [ngpag-26]', async () => {
			const { getByRole, getByTestId, fixture } = await render(
				`<div brnPagination [(page)]="page" [pageCount]="5">
          <button data-testid="last-page-button" brnPaginationLast>Last</button>
        </div>`,
				{
					imports: [BrnPagination, BrnPaginationLast],
					componentProperties: { page: 3 },
				},
			);
			const pagination = getByRole('navigation');
			fireEvent.click(getByTestId('last-page-button'));
			await fixture.whenStable();
			expect(pagination).toHaveAttribute('data-page', '5');
		});

		it('should step forwards and backwards with next and previous [ngpag-27]', async () => {
			const { getByRole, getByTestId, fixture } = await render(
				`<div brnPagination [(page)]="page" [pageCount]="5">
          <button data-testid="previous-page-button" brnPaginationPrevious>Previous</button>
          <button data-testid="next-page-button" brnPaginationNext>Next</button>
        </div>`,
				{
					imports: [BrnPagination, BrnPaginationNext, BrnPaginationPrevious],
					componentProperties: { page: 3 },
				},
			);
			const pagination = getByRole('navigation');

			fireEvent.click(getByTestId('next-page-button'));
			await fixture.whenStable();
			expect(pagination).toHaveAttribute('data-page', '4');

			fireEvent.click(getByTestId('previous-page-button'));
			await fixture.whenStable();
			expect(pagination).toHaveAttribute('data-page', '3');
		});

		it('should expose data-first-page / data-last-page on the boundary buttons [ngpag-28]', async () => {
			const { getByTestId, fixture } = await render(
				`<div brnPagination [page]="1" [pageCount]="5">
          <button data-testid="previous-page-button" brnPaginationPrevious>Previous</button>
          <button data-testid="first-page-button" brnPaginationFirst>First</button>
          <button data-testid="next-page-button" brnPaginationNext>Next</button>
          <button data-testid="last-page-button" brnPaginationLast>Last</button>
        </div>`,
				{ imports: allImports },
			);
			await fixture.whenStable();

			expect(getByTestId('previous-page-button')).toHaveAttribute('data-first-page', '');
			expect(getByTestId('first-page-button')).toHaveAttribute('data-first-page', '');
			expect(getByTestId('next-page-button')).not.toHaveAttribute('data-last-page');
			expect(getByTestId('last-page-button')).not.toHaveAttribute('data-last-page');
		});
	});

	describe('disabled at boundaries', () => {
		it('should disable the first and previous buttons on the first page [ngpag-29]', async () => {
			const { getByTestId, fixture } = await render(
				`<div brnPagination [(page)]="page" [pageCount]="5">
          <button data-testid="first-page-button" brnPaginationFirst>First</button>
          <button data-testid="previous-page-button" brnPaginationPrevious>Previous</button>
        </div>`,
				{
					imports: [BrnPagination, BrnPaginationFirst, BrnPaginationPrevious],
					componentProperties: { page: 1 },
				},
			);
			await fixture.whenStable();

			expect(getByTestId('first-page-button')).toHaveAttribute('data-disabled');
			expect(getByTestId('first-page-button')).toHaveAttribute('disabled');
			expect(getByTestId('first-page-button')).toHaveAttribute('tabindex', '-1');
			expect(getByTestId('previous-page-button')).toHaveAttribute('data-disabled');
			expect(getByTestId('previous-page-button')).toHaveAttribute('disabled');
			expect(getByTestId('previous-page-button')).toHaveAttribute('tabindex', '-1');
		});

		it('should disable the last and next buttons on the last page [ngpag-30]', async () => {
			const { getByTestId, fixture } = await render(
				`<div brnPagination [(page)]="page" [pageCount]="5">
          <button data-testid="last-page-button" brnPaginationLast>Last</button>
          <button data-testid="next-page-button" brnPaginationNext>Next</button>
        </div>`,
				{
					imports: [BrnPagination, BrnPaginationLast, BrnPaginationNext],
					componentProperties: { page: 5 },
				},
			);
			await fixture.whenStable();

			expect(getByTestId('last-page-button')).toHaveAttribute('data-disabled');
			expect(getByTestId('last-page-button')).toHaveAttribute('disabled');
			expect(getByTestId('next-page-button')).toHaveAttribute('data-disabled');
			expect(getByTestId('next-page-button')).toHaveAttribute('disabled');
		});

		it('should enable the first and previous buttons once off the first page [ngpag-31]', async () => {
			const { getByTestId, fixture } = await render(
				`<div brnPagination [(page)]="page" [pageCount]="5">
          <button data-testid="first-page-button" brnPaginationFirst>First</button>
          <button data-testid="previous-page-button" brnPaginationPrevious>Previous</button>
          <button data-testid="next-page-button" brnPaginationNext>Next</button>
        </div>`,
				{
					imports: [BrnPagination, BrnPaginationFirst, BrnPaginationPrevious, BrnPaginationNext],
					componentProperties: { page: 1 },
				},
			);
			await fixture.whenStable();

			expect(getByTestId('previous-page-button')).toHaveAttribute('disabled');

			fireEvent.click(getByTestId('next-page-button'));
			await fixture.whenStable();

			expect(getByTestId('previous-page-button')).not.toHaveAttribute('data-disabled');
			expect(getByTestId('previous-page-button')).not.toHaveAttribute('disabled');
			expect(getByTestId('first-page-button')).not.toHaveAttribute('data-disabled');
			expect(getByTestId('first-page-button')).not.toHaveAttribute('disabled');
		});

		it('should not navigate past the last page with next [ngpag-32]', async () => {
			const onPageChange = vi.fn();
			const { getByRole, getByTestId, fixture } = await render(
				`<div brnPagination [(page)]="page" [pageCount]="5" (pageChange)="onPageChange($event)">
          <button data-testid="next-page-button" brnPaginationNext>Next</button>
        </div>`,
				{
					imports: [BrnPagination, BrnPaginationNext],
					componentProperties: { page: 5, onPageChange },
				},
			);
			await fixture.whenStable();

			fireEvent.click(getByTestId('next-page-button'));
			await fixture.whenStable();

			expect(onPageChange).not.toHaveBeenCalled();
			expect(getByRole('navigation')).toHaveAttribute('data-page', '5');
		});

		it('should not navigate before the first page with previous [ngpag-33]', async () => {
			const onPageChange = vi.fn();
			const { getByRole, getByTestId, fixture } = await render(
				`<div brnPagination [(page)]="page" [pageCount]="5" (pageChange)="onPageChange($event)">
          <button data-testid="previous-page-button" brnPaginationPrevious>Previous</button>
        </div>`,
				{
					imports: [BrnPagination, BrnPaginationPrevious],
					componentProperties: { page: 1, onPageChange },
				},
			);
			await fixture.whenStable();

			fireEvent.click(getByTestId('previous-page-button'));
			await fixture.whenStable();

			expect(onPageChange).not.toHaveBeenCalled();
			expect(getByRole('navigation')).toHaveAttribute('data-page', '1');
		});
	});

	describe('disabled pagination', () => {
		it('should disable every control when the pagination is disabled [ngpag-34]', async () => {
			const { getByTestId, fixture } = await render(
				`<div brnPagination [page]="3" [pageCount]="5" [disabled]="true">
          <button data-testid="first-page-button" brnPaginationFirst>First</button>
          <button data-testid="previous-page-button" brnPaginationPrevious>Previous</button>
          <button data-testid="page-3" brnPaginationButton page="3">3</button>
          <button data-testid="next-page-button" brnPaginationNext>Next</button>
          <button data-testid="last-page-button" brnPaginationLast>Last</button>
        </div>`,
				{ imports: allImports },
			);
			await fixture.whenStable();

			for (const id of [
				'first-page-button',
				'previous-page-button',
				'page-3',
				'next-page-button',
				'last-page-button',
			]) {
				expect(getByTestId(id)).toHaveAttribute('disabled');
				expect(getByTestId(id)).toHaveAttribute('data-disabled');
				expect(getByTestId(id)).toHaveAttribute('tabindex', '-1');
			}
		});

		it('should not respond to clicks while disabled [ngpag-35]', async () => {
			const onPageChange = vi.fn();
			const { getByRole, getByTestId, fixture } = await render(
				`<div brnPagination [(page)]="page" [pageCount]="5" [disabled]="true" (pageChange)="onPageChange($event)">
          <a data-testid="go-to-page-2" brnPaginationButton page="2">2</a>
          <a data-testid="next-page-button" brnPaginationNext>Next</a>
        </div>`,
				{
					imports: [BrnPagination, BrnPaginationButton, BrnPaginationNext],
					componentProperties: { page: 1, onPageChange },
				},
			);
			await fixture.whenStable();

			fireEvent.click(getByTestId('go-to-page-2'));
			fireEvent.click(getByTestId('next-page-button'));
			await fixture.whenStable();

			expect(onPageChange).not.toHaveBeenCalled();
			expect(getByRole('navigation')).toHaveAttribute('data-page', '1');
		});

		it('should not respond to keyboard while disabled [ngpag-36]', async () => {
			const onPageChange = vi.fn();
			const { getByRole, getByTestId, fixture } = await render(
				`<div brnPagination [(page)]="page" [pageCount]="5" [disabled]="true" (pageChange)="onPageChange($event)">
          <a data-testid="next-page-button" brnPaginationNext>Next</a>
        </div>`,
				{
					imports: [BrnPagination, BrnPaginationNext],
					componentProperties: { page: 1, onPageChange },
				},
			);
			await fixture.whenStable();

			fireEvent.keyDown(getByTestId('next-page-button'), { key: 'Enter' });
			await fixture.whenStable();

			expect(onPageChange).not.toHaveBeenCalled();
			expect(getByRole('navigation')).toHaveAttribute('data-page', '1');
		});

		it('should expose aria-disabled on non-button controls while disabled [ngpag-37]', async () => {
			const { getByTestId, fixture } = await render(
				`<div brnPagination [page]="3" [pageCount]="5" [disabled]="true">
          <a data-testid="next-page-button" brnPaginationNext>Next</a>
        </div>`,
				{ imports: [BrnPagination, BrnPaginationNext] },
			);
			await fixture.whenStable();

			expect(getByTestId('next-page-button')).toHaveAttribute('aria-disabled', 'true');
		});

		it('should re-evaluate button tabindex when pagination disabled changes [ngpag-38]', async () => {
			const { getByTestId, rerender, fixture } = await render(
				`<div brnPagination [page]="page" [pageCount]="5" [disabled]="disabled">
          <button data-testid="next-page-button" brnPaginationNext>Next</button>
        </div>`,
				{
					imports: [BrnPagination, BrnPaginationNext],
					componentProperties: { page: 2, disabled: false },
				},
			);
			const next = getByTestId('next-page-button');
			await fixture.whenStable();
			expect(next).toHaveAttribute('tabindex', '0');

			await rerender({ componentProperties: { page: 2, disabled: true } });
			await fixture.whenStable();
			expect(next).toHaveAttribute('tabindex', '-1');
		});

		it('should honour a per-button disabled input [ngpag-39]', async () => {
			const onPageChange = vi.fn();
			const { getByTestId, fixture } = await render(
				`<div brnPagination [(page)]="page" [pageCount]="5" (pageChange)="onPageChange($event)">
          <a data-testid="go-to-page-2" brnPaginationButton page="2" disabled>2</a>
        </div>`,
				{
					imports: [BrnPagination, BrnPaginationButton],
					componentProperties: { page: 1, onPageChange },
				},
			);
			await fixture.whenStable();

			expect(getByTestId('go-to-page-2')).toHaveAttribute('aria-disabled', 'true');
			fireEvent.click(getByTestId('go-to-page-2'));
			await fixture.whenStable();

			expect(onPageChange).not.toHaveBeenCalled();
		});
	});

	describe('boundaries & clamping', () => {
		it('should not navigate to an out-of-bounds page via a page button [ngpag-40]', async () => {
			const onPageChange = vi.fn();
			const { getByRole, getByTestId, fixture } = await render(
				`<div brnPagination [(page)]="page" [pageCount]="2" (pageChange)="onPageChange($event)">
          <button data-testid="go-to-page-3" brnPaginationButton page="3">Go to Page 3</button>
        </div>`,
				{
					imports: [BrnPagination, BrnPaginationButton],
					componentProperties: { page: 1, onPageChange },
				},
			);
			await fixture.whenStable();

			fireEvent.click(getByTestId('go-to-page-3'));
			await fixture.whenStable();

			expect(onPageChange).not.toHaveBeenCalled();
			expect(getByRole('navigation')).toHaveAttribute('data-page', '1');
		});

		it('should treat a controlled page above the page count as the last page [ngpag-41]', async () => {
			const { getByRole, fixture } = await render(`<div brnPagination [page]="10" [pageCount]="5"></div>`, {
				imports: [BrnPagination],
			});
			await fixture.whenStable();

			const pagination = getByRole('navigation');
			expect(pagination).toHaveAttribute('data-page', '10');
			expect(pagination).toHaveAttribute('data-last-page', '');
		});

		it('should treat a page below one as the first page [ngpag-42]', async () => {
			const { getByRole, fixture } = await render(`<div brnPagination defaultPage="0" pageCount="5"></div>`, {
				imports: [BrnPagination],
			});
			await fixture.whenStable();

			const pagination = getByRole('navigation');
			expect(pagination).toHaveAttribute('data-page', '0');
			expect(pagination).toHaveAttribute('data-first-page', '');
		});

		it('should treat every page as both first and last when there are no pages [ngpag-43]', async () => {
			const onPageChange = vi.fn();
			const { getByRole, getByTestId, fixture } = await render(
				`<div brnPagination [(page)]="page" [pageCount]="0" (pageChange)="onPageChange($event)">
          <button data-testid="first-page-button" brnPaginationFirst>First</button>
          <button data-testid="previous-page-button" brnPaginationPrevious>Previous</button>
          <button data-testid="next-page-button" brnPaginationNext>Next</button>
          <button data-testid="last-page-button" brnPaginationLast>Last</button>
        </div>`,
				{
					imports: allImports,
					componentProperties: { page: 1, onPageChange },
				},
			);
			await fixture.whenStable();

			const pagination = getByRole('navigation');
			expect(pagination).toHaveAttribute('data-first-page', '');
			expect(pagination).toHaveAttribute('data-last-page', '');

			for (const id of ['first-page-button', 'previous-page-button', 'next-page-button', 'last-page-button']) {
				expect(getByTestId(id)).toHaveAttribute('disabled');
				expect(getByTestId(id)).toHaveAttribute('data-disabled');
			}

			fireEvent.click(getByTestId('next-page-button'));
			fireEvent.click(getByTestId('last-page-button'));
			await fixture.whenStable();

			expect(onPageChange).not.toHaveBeenCalled();
		});
	});

	describe('uncontrolled mode', () => {
		it('should navigate seeded from defaultPage [ngpag-44]', async () => {
			const { getByRole, getByTestId, fixture } = await render(
				`<div brnPagination defaultPage="1" pageCount="5">
          <button data-testid="next-page-button" brnPaginationNext>Next</button>
        </div>`,
				{ imports: [BrnPagination, BrnPaginationNext] },
			);
			const pagination = getByRole('navigation');
			await fixture.whenStable();
			expect(pagination).toHaveAttribute('data-page', '1');

			fireEvent.click(getByTestId('next-page-button'));
			await fixture.whenStable();
			expect(pagination).toHaveAttribute('data-page', '2');
		});

		it('should not drift a controlled page on interaction [ngpag-45]', async () => {
			const onPageChange = vi.fn();
			const { getByRole, getByTestId, fixture } = await render(
				`<div brnPagination [page]="page" [pageCount]="5" (pageChange)="onPageChange($event)">
          <button data-testid="next-page-button" brnPaginationNext>Next</button>
        </div>`,
				{
					imports: [BrnPagination, BrnPaginationNext],
					componentProperties: { page: 2, onPageChange },
				},
			);
			await fixture.whenStable();

			fireEvent.click(getByTestId('next-page-button'));
			await fixture.whenStable();

			expect(onPageChange).toHaveBeenCalledWith(3);
			expect(getByRole('navigation')).toHaveAttribute('data-page', '2');
		});
	});

	describe('directive API', () => {
		it('should navigate through the BrnPagination.goToPage() method [ngpag-46]', async () => {
			const onPageChange = vi.fn();
			const { fixture, getByRole } = await render(
				`<div brnPagination [(page)]="page" [pageCount]="5" (pageChange)="onPageChange($event)"></div>`,
				{
					imports: [BrnPagination],
					componentProperties: { page: 1, onPageChange },
				},
			);

			const pagination = fixture.debugElement.query(By.directive(BrnPagination)).injector.get(BrnPagination);

			pagination.goToPage(4);
			await fixture.whenStable();

			expect(onPageChange).toHaveBeenCalledWith(4);
			expect(getByRole('navigation')).toHaveAttribute('data-page', '4');
		});

		it('should ignore an out-of-bounds page through goToPage() [ngpag-47]', async () => {
			const onPageChange = vi.fn();
			const { fixture, getByRole } = await render(
				`<div brnPagination [(page)]="page" [pageCount]="5" (pageChange)="onPageChange($event)"></div>`,
				{
					imports: [BrnPagination],
					componentProperties: { page: 1, onPageChange },
				},
			);

			const pagination = fixture.debugElement.query(By.directive(BrnPagination)).injector.get(BrnPagination);

			pagination.goToPage(99);
			pagination.goToPage(0);
			await fixture.whenStable();

			expect(onPageChange).not.toHaveBeenCalled();
			expect(getByRole('navigation')).toHaveAttribute('data-page', '1');
		});
	});
});
