import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { disabled, form, FormField, required } from '@angular/forms/signals';
import { BrnFieldImports } from '@spartan-ng/brain/field-next';
import { fireEvent, render, screen } from '@testing-library/angular';
import { BrnInput } from './brn-input';

@Component({
	imports: [BrnInput, BrnFieldImports, FormField],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField validationMode="onBlur" data-testid="field">
			<label id="name-label" brnFieldLabel>Name</label>
			<input id="name-input" [formField]="f.name" brnInput data-testid="input" />
		</div>
	`,
})
class Host {
	public readonly model = signal({ name: '' });
	public readonly f = form(this.model, (path) => {
		required(path.name);
	});
}

@Component({
	imports: [BrnInput, FormField],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<input [formField]="f.name" brnInput data-testid="input" />
	`,
})
class DisabledHost {
	public readonly model = signal({ name: 'Ada' });
	public readonly f = form(this.model, (path) => {
		disabled(path.name);
	});
}

describe('BrnInput, ng-primitives input-signal-forms', () => {
	it('should mirror the field status [nginp-26]', async () => {
		const { fixture } = await render(Host);
		const control = screen.getByTestId('input');

		expect(fixture.componentInstance.f.name().invalid()).toBe(true);
		expect(control).not.toHaveAttribute('data-invalid');
		expect(control).not.toHaveAttribute('data-valid');
		expect(control).not.toHaveAttribute('data-touched');
		expect(control).not.toHaveAttribute('data-dirty');

		fireEvent.blur(control);
		await fixture.whenStable();

		expect(control).toHaveAttribute('data-touched', '');
		expect(control).toHaveAttribute('data-invalid', '');
		expect(control).not.toHaveAttribute('data-valid');

		fixture.componentInstance.model.set({ name: 'Ada' });
		await fixture.whenStable();

		expect(control).toHaveAttribute('data-valid', '');
		expect(control).not.toHaveAttribute('data-invalid');
	});

	it('should propagate the status to the surrounding form field [nginp-27]', async () => {
		const { fixture } = await render(Host);
		const field = screen.getByTestId('field');

		expect(field).not.toHaveAttribute('data-invalid');

		fireEvent.blur(screen.getByTestId('input'));
		await fixture.whenStable();

		expect(field).toHaveAttribute('data-touched', '');
		expect(field).toHaveAttribute('data-invalid', '');
	});

	it('should label the input from the form field [nginp-28]', async () => {
		await render(Host);
		expect(screen.getByTestId('input')).toHaveAttribute('aria-labelledby', 'name-label');
	});

	it('should only advertise aria-invalid once touched [nginp-29]', async () => {
		const { fixture } = await render(Host);
		const control = screen.getByTestId('input');

		expect(control).not.toHaveAttribute('aria-invalid');

		fireEvent.blur(control);
		await fixture.whenStable();

		expect(control).toHaveAttribute('aria-invalid', 'true');
	});

	it('should disable the input when the field is disabled [nginp-30]', async () => {
		await render(DisabledHost);
		expect(screen.getByTestId('input')).toBeDisabled();
		expect(screen.getByTestId('input')).toHaveAttribute('data-disabled', '');
	});
});
