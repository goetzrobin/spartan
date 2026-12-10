import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { disabled, form, FormField, validate } from '@angular/forms/signals';
import { fireEvent, render } from '@testing-library/angular';
import { HlmToggle } from './hlm-toggle';

const START = { bold: false };

@Component({
	imports: [HlmToggle, FormField],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button [formField]="f.bold" hlmToggle>Toggle</button>
	`,
})
class Host {
	public readonly isDisabled = signal(false);
	public readonly model = signal({ bold: START.bold });
	public readonly f = form(this.model, (path) => {
		disabled(path.bold, () => this.isDisabled());
		validate(path.bold, ({ value }) => (value() ? undefined : { kind: 'mustSelect' }));
	});
}

function renderHost(bold = false) {
	START.bold = bold;
	return render(Host);
}

describe('HlmToggle in signal forms', () => {
	it('reflects the initial field value [ngtgl-27]', async () => {
		const { getByRole, fixture } = await renderHost(true);
		const button = getByRole('button');

		expect(button).toHaveAttribute('aria-pressed', 'true');
		expect(button).toHaveAttribute('data-pressed', '');
		expect(fixture.componentInstance.f.bold().value()).toBe(true);
	});

	it('updates the model on click and the DOM on a model change [ngtgl-28]', async () => {
		const { getByRole, fixture } = await renderHost();
		const button = getByRole('button');

		fireEvent.click(button);
		await fixture.whenStable();
		expect(fixture.componentInstance.model().bold).toBe(true);
		expect(button).toHaveAttribute('aria-pressed', 'true');

		fixture.componentInstance.model.set({ bold: false });
		await fixture.whenStable();
		expect(button).toHaveAttribute('aria-pressed', 'false');
	});

	it('reflects the disabled state from the field [ngtgl-29]', async () => {
		const { getByRole, fixture } = await renderHost();
		const button = getByRole('button');

		expect(button).not.toHaveAttribute('data-disabled');

		fixture.componentInstance.isDisabled.set(true);
		await fixture.whenStable();

		expect(button).toHaveAttribute('data-disabled', '');
		expect(button).toBeDisabled();
	});

	it('does not toggle while the field is disabled [ngtgl-30]', async () => {
		const { getByRole, fixture } = await renderHost();
		const button = getByRole('button');

		fixture.componentInstance.isDisabled.set(true);
		await fixture.whenStable();

		fireEvent.click(button);
		await fixture.whenStable();

		expect(fixture.componentInstance.model().bold).toBe(false);
		expect(button).toHaveAttribute('aria-pressed', 'false');
	});

	it('marks the field as touched on focusout [ngtgl-31]', async () => {
		const { getByRole, fixture } = await renderHost();

		expect(fixture.componentInstance.f.bold().touched()).toBe(false);

		getByRole('button').focus();
		fireEvent.focusOut(getByRole('button'));
		await fixture.whenStable();

		expect(fixture.componentInstance.f.bold().touched()).toBe(true);
	});

	it('reports validation errors from the field [ngtgl-32]', async () => {
		const { getByRole, fixture } = await renderHost();
		const field = fixture.componentInstance.f.bold;

		expect(field().invalid()).toBe(true);
		expect(field().errors().at(0)?.kind).toBe('mustSelect');

		fireEvent.click(getByRole('button'));
		await fixture.whenStable();

		expect(field().valid()).toBe(true);
	});
});
