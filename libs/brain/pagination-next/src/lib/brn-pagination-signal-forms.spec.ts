import { fireEvent } from '@testing-library/angular';
import { renderSignalFormsHost } from './brn-pagination-testing.test';

describe('BrnPagination in a reusable component (ng-primitives) — signal forms', () => {
	it('reflects the initial field value [ngpag-48]', async () => {
		const { getByRole, fixture } = await renderSignalFormsHost(2);
		await fixture.whenStable();

		expect(getByRole('navigation')).toHaveAttribute('data-page', '2');
		expect(fixture.componentInstance.f.page().value()).toBe(2);
	});

	it('updates the model on click and the DOM on a model change [ngpag-49]', async () => {
		const { getByRole, fixture } = await renderSignalFormsHost(1);
		await fixture.whenStable();

		fireEvent.click(getByRole('button', { name: 'Page 3' }));
		await fixture.whenStable();
		expect(fixture.componentInstance.model().page).toBe(3);
		expect(getByRole('navigation')).toHaveAttribute('data-page', '3');

		fixture.componentInstance.model.set({ page: 5 });
		await fixture.whenStable();
		expect(getByRole('navigation')).toHaveAttribute('data-page', '5');
		expect(getByRole('button', { name: 'Page 5' })).toHaveAttribute('data-selected', '');
	});

	it('reflects the disabled state from the field [ngpag-50]', async () => {
		const { getByRole, fixture } = await renderSignalFormsHost(1);
		await fixture.whenStable();

		expect(getByRole('navigation')).not.toHaveAttribute('data-disabled');
		expect(getByRole('button', { name: 'Next Page' })).toHaveAttribute('tabindex', '0');

		fixture.componentInstance.isDisabled.set(true);
		await fixture.whenStable();

		expect(getByRole('navigation')).toHaveAttribute('data-disabled', '');
		expect(getByRole('button', { name: 'Next Page' })).toHaveAttribute('tabindex', '-1');

		fireEvent.click(getByRole('button', { name: 'Page 3' }));
		await fixture.whenStable();
		expect(fixture.componentInstance.model().page).toBe(1);

		fixture.componentInstance.isDisabled.set(false);
		await fixture.whenStable();

		expect(getByRole('navigation')).not.toHaveAttribute('data-disabled');
		expect(getByRole('button', { name: 'Next Page' })).toHaveAttribute('tabindex', '0');

		fireEvent.click(getByRole('button', { name: 'Page 3' }));
		await fixture.whenStable();
		expect(fixture.componentInstance.model().page).toBe(3);
	});

	it('marks the field as touched on focusout [ngpag-51]', async () => {
		const { getByRole, fixture } = await renderSignalFormsHost(1);
		await fixture.whenStable();

		expect(fixture.componentInstance.f.page().touched()).toBe(false);

		getByRole('button', { name: 'Page 2' }).focus();
		fireEvent.focusOut(getByRole('navigation'));
		await fixture.whenStable();

		expect(fixture.componentInstance.f.page().touched()).toBe(true);
	});

	it('reports validation errors from the field [ngpag-52]', async () => {
		const { getByRole, fixture } = await renderSignalFormsHost(1);
		await fixture.whenStable();
		const field = fixture.componentInstance.f.page;

		expect(field().valid()).toBe(true);

		fireEvent.click(getByRole('button', { name: 'Page 5' }));
		await fixture.whenStable();

		expect(field().invalid()).toBe(true);
		expect(field().errors()[0]?.kind).toBe('max');
	});
});
