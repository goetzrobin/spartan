import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { BrnSwitchImports } from '@spartan-ng/brain/switch-next';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { BrnFieldImports, type BrnFieldShowErrors, type BrnFieldSnapshot } from '../index';

@Component({
	selector: 'brn-test-quiet-error',
	imports: [BrnFieldImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnFieldError data-testid="error"></div>
	`,
})
class QuietError {}

@Component({
	selector: 'brn-test-quiet-switch',
	imports: [BrnSwitchImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<label data-testid="label">
			<brn-switch />
			Notifications
		</label>
	`,
})
class QuietSwitch {}

@Component({
	selector: 'brn-test-quiet-input',
	imports: [BrnFieldImports, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<input brnFieldControl [formControl]="control()" />
	`,
})
class QuietInput {
	public readonly control = input.required<FormControl<string | null>>();
}

const imports = [...BrnFieldImports, ...BrnSwitchImports, QuietError, QuietSwitch, QuietInput];

describe('field parts inside an OnPush child whose own inputs do not change', () => {
	it('shows the new message of a field that stays invalid while it is typed into', async () => {
		const user = userEvent.setup();
		const validate = (value: unknown) => `too short: ${String(value)}`;
		await render(
			`<div brnField validationMode="onChange" [validate]="validate">
				<input brnFieldControl />
				<brn-test-quiet-error />
			</div>`,
			{ imports, componentProperties: { validate } },
		);
		const input = screen.getByRole('textbox');

		await user.type(input, 'a');
		await expect.element(screen.getByTestId('error')).toHaveTextContent('too short: a');

		await user.type(input, 'b');
		await expect.element(screen.getByTestId('error')).toHaveTextContent('too short: ab');
	});

	it('shows the new error the form gives a field that already has one', async () => {
		const errors = signal<Record<string, string>>({ email: 'first' });
		const { fixture } = await render(
			`<form brnForm [errors]="errors()">
				<div brnField name="email">
					<input brnFieldControl />
					<brn-test-quiet-error />
				</div>
			</form>`,
			{ imports, componentProperties: { errors } },
		);
		await fixture.whenStable();
		expect(screen.getByTestId('error')).toHaveTextContent('first');

		errors.set({ email: 'second' });
		await fixture.whenStable();
		expect(screen.getByTestId('error')).toHaveTextContent('second');
	});

	it.each([
		['field', `<div brnField [disabled]="off()"><brn-test-quiet-switch /></div>`],
		['fieldset', `<fieldset brnFieldset [disabled]="off()"><div brnField><brn-test-quiet-switch /></div></fieldset>`],
	])('tells a control that its %s was disabled and enabled', async (_by, template) => {
		const off = signal(false);
		const { fixture } = await render(template, { imports, componentProperties: { off } });
		await fixture.whenStable();
		const label = screen.getByTestId('label');
		expect(label).toHaveAttribute('data-disabled', 'false');

		off.set(true);
		await fixture.whenStable();
		expect(label).toHaveAttribute('data-disabled', 'true');

		off.set(false);
		await fixture.whenStable();
		expect(label).toHaveAttribute('data-disabled', 'false');
	});
});

describe('the focus a field reports', () => {
	it('is gone once a fieldset disables the focused control, also after it is enabled again', async () => {
		const off = signal(false);
		const { fixture } = await render(
			`<fieldset brnFieldset [disabled]="off()">
				<div brnField data-testid="field"><brn-switch /></div>
			</fieldset>`,
			{ imports, componentProperties: { off } },
		);
		const field = screen.getByTestId('field');
		screen.getByRole('switch').focus();
		await fixture.whenStable();
		expect(field).toHaveAttribute('data-focused', '');

		off.set(true);
		await fixture.whenStable();
		expect(field).not.toHaveAttribute('data-focused');

		off.set(false);
		await fixture.whenStable();
		expect(field).not.toHaveAttribute('data-focused');
	});
});

describe('an error shown by a showErrors rule', () => {
	it('switches its presence and the aria-describedby of the control together', async () => {
		const user = userEvent.setup();
		const rule = (field: BrnFieldSnapshot) => field.invalid && field.focused;
		await render(
			`<div brnField [showErrors]="rule" [validate]="validate">
				<input brnFieldControl />
				<div brnFieldError data-testid="error"></div>
			</div>
			<button type="button">elsewhere</button>`,
			{ imports, componentProperties: { rule, validate: () => 'bad' } },
		);
		const input = screen.getByRole('textbox');
		const error = screen.getByTestId('error');

		await user.type(input, 'a');
		await expect.element(error).not.toHaveAttribute('hidden');
		expect(input.getAttribute('aria-describedby') ?? '').toContain(error.id);

		await user.click(screen.getByText('elsewhere'));
		await expect.element(error).toHaveAttribute('hidden');
		expect(input.getAttribute('aria-describedby') ?? '').not.toContain(error.id);
	});

	it('shows again when the showErrors input itself changes', async () => {
		const user = userEvent.setup();
		const rule = signal<BrnFieldShowErrors>(() => false);
		await render(
			`<div brnField [showErrors]="rule()" [validate]="validate">
				<input brnFieldControl />
				<div brnFieldError data-testid="error"></div>
			</div>`,
			{ imports, componentProperties: { rule, validate: () => 'bad' } },
		);
		const input = screen.getByRole('textbox');
		const error = screen.getByTestId('error');

		await user.type(input, 'a');
		expect(error).toHaveAttribute('hidden');
		expect(input.getAttribute('aria-describedby') ?? '').not.toContain(error.id);

		rule.set((field) => field.invalid);
		await expect.element(error).not.toHaveAttribute('hidden');
		expect(input.getAttribute('aria-describedby') ?? '').toContain(error.id);
	});
});

describe('a reactive control inside an OnPush child', () => {
	it('shows the error once the form marks the control touched, without the child being checked', async () => {
		const control = new FormControl<string | null>('', Validators.required);
		const { fixture } = await render(
			`<div brnField validationMode="onBlur">
				<brn-test-quiet-input [control]="control" />
				<div brnFieldError data-testid="error">Required</div>
			</div>`,
			{ imports, componentProperties: { control } },
		);
		await fixture.whenStable();
		expect(screen.getByTestId('error')).toHaveAttribute('hidden');

		control.markAsTouched();
		await fixture.whenStable();

		expect(screen.getByTestId('error')).not.toHaveAttribute('hidden');
		expect(screen.getByRole('textbox')).toHaveAttribute('aria-invalid', 'true');
	});
});
