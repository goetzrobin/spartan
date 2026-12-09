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
describe('BrnPagination disabled and bounds (ng-primitives pagination-primitive.test.ts)', () => {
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
