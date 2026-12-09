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
describe('BrnPagination edges (ng-primitives pagination-primitive.test.ts)', () => {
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
});
