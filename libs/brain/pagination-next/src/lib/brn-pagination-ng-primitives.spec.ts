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
});
