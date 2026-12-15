import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { disabled, form, FormField, required } from '@angular/forms/signals';
import { BrnFieldImports } from '@spartan-ng/brain/field-next';
import { fireEvent, render, screen } from '@testing-library/angular';
import { BrnTextarea } from './brn-textarea';

@Component({
	imports: [BrnTextarea, BrnFieldImports, FormField],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField validationMode="onBlur" data-testid="field">
			<label id="bio-label" brnFieldLabel>Bio</label>
			<textarea id="bio-textarea" [formField]="f.bio" brnTextarea data-testid="textarea"></textarea>
		</div>
	`,
})
class Host {
	public readonly isDisabled = signal(false);
	public readonly model = signal({ bio: '' });
	public readonly f = form(this.model, (path) => {
		disabled(path.bio, () => this.isDisabled());
		required(path.bio);
	});
}

describe('BrnTextarea, ng-primitives textarea-signal-forms', () => {
	it('should mirror the field status [ngta-22]', async () => {
		const { fixture } = await render(Host);
		const control = screen.getByTestId('textarea');

		expect(fixture.componentInstance.f.bio().invalid()).toBe(true);
		expect(control).not.toHaveAttribute('data-invalid');
		expect(control).not.toHaveAttribute('data-valid');
		expect(control).not.toHaveAttribute('data-touched');
		expect(control).not.toHaveAttribute('data-dirty');

		fireEvent.blur(control);
		await fixture.whenStable();

		expect(control).toHaveAttribute('data-touched', '');
		expect(control).toHaveAttribute('data-invalid', '');
		expect(control).not.toHaveAttribute('data-valid');

		fixture.componentInstance.model.set({ bio: 'Hello' });
		await fixture.whenStable();

		expect(control).toHaveAttribute('data-valid', '');
		expect(control).not.toHaveAttribute('data-invalid');
	});

	it('should propagate the status to the surrounding form field [ngta-23]', async () => {
		const { fixture } = await render(Host);
		const field = screen.getByTestId('field');

		expect(field).not.toHaveAttribute('data-invalid');

		fireEvent.blur(screen.getByTestId('textarea'));
		await fixture.whenStable();

		expect(field).toHaveAttribute('data-touched', '');
		expect(field).toHaveAttribute('data-invalid', '');
	});

	it('should label the textarea from the form field [ngta-24]', async () => {
		await render(Host);
		expect(screen.getByTestId('textarea')).toHaveAttribute('aria-labelledby', 'bio-label');
	});

	it('should only advertise aria-invalid once touched [ngta-26]', async () => {
		const { fixture } = await render(Host);
		const control = screen.getByTestId('textarea');

		expect(control).not.toHaveAttribute('aria-invalid');

		fireEvent.blur(control);
		await fixture.whenStable();

		expect(control).toHaveAttribute('aria-invalid', 'true');
	});

	it('should update the model as the user types [ngta-25]', async () => {
		const { fixture } = await render(Host);

		fireEvent.input(screen.getByTestId('textarea'), { target: { value: 'Hello' } });
		await fixture.whenStable();

		expect(fixture.componentInstance.model().bio).toBe('Hello');
	});

	it('should disable the textarea when the field is disabled [ngta-27]', async () => {
		const { fixture } = await render(Host);
		const control = screen.getByTestId('textarea');
		expect(control).not.toBeDisabled();

		fixture.componentInstance.isDisabled.set(true);
		await fixture.whenStable();

		expect(control).toBeDisabled();
		expect(control).toHaveAttribute('data-disabled', '');
	});
});
