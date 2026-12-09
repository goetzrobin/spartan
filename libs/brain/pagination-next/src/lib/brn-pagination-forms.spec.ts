import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { fireEvent, render } from '@testing-library/angular';
import { Pagination } from './brn-pagination-testing.test';

describe('BrnPagination in a reusable component (ng-primitives) — standalone', () => {
	it('renders a button per page plus the nav controls [ngpag-1]', async () => {
		const { getByRole } = await render(`<brn-test-pagination pageCount="3"></brn-test-pagination>`, {
			imports: [Pagination],
		});

		expect(getByRole('button', { name: 'First Page' })).toBeTruthy();
		expect(getByRole('button', { name: 'Previous Page' })).toBeTruthy();
		expect(getByRole('button', { name: 'Page 1' })).toBeTruthy();
		expect(getByRole('button', { name: 'Page 2' })).toBeTruthy();
		expect(getByRole('button', { name: 'Page 3' })).toBeTruthy();
		expect(getByRole('button', { name: 'Next Page' })).toBeTruthy();
		expect(getByRole('button', { name: 'Last Page' })).toBeTruthy();
	});

	it('starts on the first page and disables first/previous [ngpag-2]', async () => {
		const { getByRole, fixture } = await render(`<brn-test-pagination pageCount="3"></brn-test-pagination>`, {
			imports: [Pagination],
		});
		await fixture.whenStable();

		expect(getByRole('navigation')).toHaveAttribute('data-page', '1');
		expect(getByRole('button', { name: 'First Page' })).toHaveAttribute('disabled');
		expect(getByRole('button', { name: 'Previous Page' })).toHaveAttribute('disabled');
		expect(getByRole('button', { name: 'Next Page' })).not.toHaveAttribute('disabled');
	});

	it('navigates to a specific page on click [ngpag-3]', async () => {
		const pageChange = vi.fn();
		const { getByRole, fixture } = await render(
			`<brn-test-pagination pageCount="5" (pageChange)="pageChange($event)"></brn-test-pagination>`,
			{ imports: [Pagination], componentProperties: { pageChange } },
		);
		await fixture.whenStable();

		fireEvent.click(getByRole('button', { name: 'Page 4' }));
		await fixture.whenStable();

		expect(pageChange).toHaveBeenCalledWith(4);
		expect(getByRole('navigation')).toHaveAttribute('data-page', '4');
		expect(getByRole('button', { name: 'Page 4' })).toHaveAttribute('data-selected', '');
	});

	it('steps through pages with next/previous and disables at the ends [ngpag-4]', async () => {
		const { getByRole, fixture } = await render(`<brn-test-pagination pageCount="3"></brn-test-pagination>`, {
			imports: [Pagination],
		});
		await fixture.whenStable();

		fireEvent.click(getByRole('button', { name: 'Next Page' }));
		await fixture.whenStable();
		expect(getByRole('navigation')).toHaveAttribute('data-page', '2');

		fireEvent.click(getByRole('button', { name: 'Next Page' }));
		await fixture.whenStable();
		expect(getByRole('navigation')).toHaveAttribute('data-page', '3');
		expect(getByRole('button', { name: 'Next Page' })).toHaveAttribute('disabled');
		expect(getByRole('button', { name: 'Last Page' })).toHaveAttribute('disabled');

		fireEvent.click(getByRole('button', { name: 'Previous Page' }));
		await fixture.whenStable();
		expect(getByRole('navigation')).toHaveAttribute('data-page', '2');
	});

	it('jumps to the last and first page [ngpag-5]', async () => {
		const { getByRole, fixture } = await render(`<brn-test-pagination pageCount="7"></brn-test-pagination>`, {
			imports: [Pagination],
		});
		await fixture.whenStable();

		fireEvent.click(getByRole('button', { name: 'Last Page' }));
		await fixture.whenStable();
		expect(getByRole('navigation')).toHaveAttribute('data-page', '7');

		fireEvent.click(getByRole('button', { name: 'First Page' }));
		await fixture.whenStable();
		expect(getByRole('navigation')).toHaveAttribute('data-page', '1');
	});

	it('disables every control when the pagination is disabled [ngpag-6]', async () => {
		const pageChange = vi.fn();
		const { getByRole, fixture } = await render(
			`<brn-test-pagination pageCount="5" [disabled]="true" (pageChange)="pageChange($event)"></brn-test-pagination>`,
			{ imports: [Pagination], componentProperties: { pageChange } },
		);
		await fixture.whenStable();

		fireEvent.click(getByRole('button', { name: 'Page 3' }));
		fireEvent.click(getByRole('button', { name: 'Next Page' }));
		await fixture.whenStable();

		expect(pageChange).not.toHaveBeenCalled();
		for (const name of ['First Page', 'Previous Page', 'Page 1', 'Page 3', 'Page 5', 'Next Page', 'Last Page']) {
			expect(getByRole('button', { name })).toHaveAttribute('disabled');
		}
		expect(getByRole('navigation')).toHaveAttribute('data-page', '1');
	});
});

describe('BrnPagination in a reusable component (ng-primitives) — template-driven forms', () => {
	it('reflects the initial [(ngModel)] value [ngpag-7]', async () => {
		const { getByRole, fixture } = await render(
			`<brn-test-pagination [(ngModel)]="value" pageCount="5"></brn-test-pagination>`,
			{
				imports: [Pagination, FormsModule],
				componentProperties: { value: 3 },
			},
		);

		await fixture.whenStable();
		expect(getByRole('navigation')).toHaveAttribute('data-page', '3');
		expect(getByRole('button', { name: 'Page 3' })).toHaveAttribute('data-selected', '');
	});

	it('binds with [(ngModel)] two-way on click [ngpag-8]', async () => {
		const ngModelChange = vi.fn();
		const { getByRole, fixture } = await render(
			`<brn-test-pagination [(ngModel)]="value" (ngModelChange)="ngModelChange($event)" pageCount="5"></brn-test-pagination>`,
			{
				imports: [Pagination, FormsModule],
				componentProperties: { value: 1, ngModelChange },
			},
		);

		await fixture.whenStable();
		ngModelChange.mockClear();

		fireEvent.click(getByRole('button', { name: 'Page 4' }));
		await fixture.whenStable();

		expect(getByRole('navigation')).toHaveAttribute('data-page', '4');
		expect(ngModelChange).toHaveBeenCalledWith(4);
	});
});

describe('BrnPagination in a reusable component (ng-primitives) — reactive forms', () => {
	it('reflects the initial form control value [ngpag-9]', async () => {
		const formControl = new FormControl(2);
		const { getByRole, fixture } = await render(
			`<brn-test-pagination [formControl]="formControl" pageCount="5"></brn-test-pagination>`,
			{
				imports: [Pagination, ReactiveFormsModule],
				componentProperties: { formControl },
			},
		);

		await fixture.whenStable();
		expect(getByRole('navigation')).toHaveAttribute('data-page', '2');
		expect(formControl.value).toBe(2);
	});

	it('falls back to the first page when the control is reset to null [ngpag-10]', async () => {
		const formControl = new FormControl<number | null>(3);
		const { getByRole, fixture } = await render(
			`<brn-test-pagination [formControl]="formControl" pageCount="5"></brn-test-pagination>`,
			{
				imports: [Pagination, ReactiveFormsModule],
				componentProperties: { formControl },
			},
		);
		await fixture.whenStable();
		expect(getByRole('navigation')).toHaveAttribute('data-page', '3');

		formControl.reset();
		await fixture.whenStable();

		expect(getByRole('navigation')).toHaveAttribute('data-page', '1');
	});

	it('updates the form control on click and the DOM on setValue [ngpag-11]', async () => {
		const formControl = new FormControl(1);
		const { getByRole, fixture } = await render(
			`<brn-test-pagination [formControl]="formControl" pageCount="5"></brn-test-pagination>`,
			{
				imports: [Pagination, ReactiveFormsModule],
				componentProperties: { formControl },
			},
		);
		await fixture.whenStable();

		fireEvent.click(getByRole('button', { name: 'Page 3' }));
		await fixture.whenStable();
		expect(formControl.value).toBe(3);
		expect(getByRole('navigation')).toHaveAttribute('data-page', '3');

		formControl.setValue(5);
		await fixture.whenStable();
		expect(getByRole('navigation')).toHaveAttribute('data-page', '5');
		expect(getByRole('button', { name: 'Page 5' })).toHaveAttribute('data-selected', '');
	});

	it('reflects the disabled state from the form control [ngpag-12]', async () => {
		const formControl = new FormControl(1);
		const { getByRole, fixture } = await render(
			`<brn-test-pagination [formControl]="formControl" pageCount="5"></brn-test-pagination>`,
			{
				imports: [Pagination, ReactiveFormsModule],
				componentProperties: { formControl },
			},
		);
		await fixture.whenStable();

		expect(getByRole('navigation')).not.toHaveAttribute('data-disabled');
		const nextButton = getByRole('button', { name: 'Next Page' });
		expect(nextButton).toHaveAttribute('tabindex', '0');

		formControl.disable();
		await fixture.whenStable();

		expect(getByRole('navigation')).toHaveAttribute('data-disabled', '');
		expect(nextButton).toHaveAttribute('tabindex', '-1');

		formControl.enable();
		await fixture.whenStable();
		expect(getByRole('navigation')).not.toHaveAttribute('data-disabled');
		expect(getByRole('button', { name: 'Next Page' })).toHaveAttribute('tabindex', '0');
	});

	it('does not loop writeValue back through onChange (regression) [ngpag-13]', async () => {
		const formControl = new FormControl(1);
		const { fixture } = await render(
			`<brn-test-pagination [formControl]="formControl" pageCount="5"></brn-test-pagination>`,
			{
				imports: [Pagination, ReactiveFormsModule],
				componentProperties: { formControl },
			},
		);
		await fixture.whenStable();

		const spy = vi.fn();
		formControl.valueChanges.subscribe(spy);

		formControl.setValue(3);
		await fixture.whenStable();

		expect(spy).toHaveBeenCalledTimes(1);
		expect(spy).toHaveBeenCalledWith(3);
	});
});
