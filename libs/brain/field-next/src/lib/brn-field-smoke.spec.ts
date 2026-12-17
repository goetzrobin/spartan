import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { form, FormField, required } from '@angular/forms/signals';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { BrnFieldImports } from '../index';

@Component({
	imports: [BrnFieldImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form brnForm (formSubmit)="submitted.set($event.values)">
			<div brnField name="email" data-testid="field">
				<label brnFieldLabel>Email</label>
				<input brnFieldControl required type="email" />
				<p brnFieldDescription>We never share it</p>
				<div brnFieldError data-testid="error"></div>
			</div>
			<button type="submit">Save</button>
		</form>
	`,
})
class NativeHost {
	public readonly submitted = signal<unknown>(null);
}

@Component({
	imports: [BrnFieldImports, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField validationMode="onBlur" data-testid="field">
			<label brnFieldLabel>Name</label>
			<input brnFieldControl [formControl]="control" />
			<div brnFieldError match="required" data-testid="error">Required</div>
		</div>
	`,
})
class ReactiveHost {
	public readonly control = new FormControl('', [Validators.required]);
}

@Component({
	imports: [BrnFieldImports, FormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField validationMode="onBlur" data-testid="field">
			<label brnFieldLabel>Name</label>
			<input brnFieldControl [(ngModel)]="value" required name="name" />
			<div brnFieldError match="required" data-testid="error">Required</div>
		</div>
	`,
})
class TemplateHost {
	public readonly value = signal('');
}

@Component({
	imports: [BrnFieldImports, FormField],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField validationMode="onBlur" data-testid="field">
			<label brnFieldLabel>Name</label>
			<input brnFieldControl [formField]="f.name" />
			<div brnFieldError match="required" data-testid="error"></div>
		</div>
	`,
})
class SignalHost {
	public readonly model = signal({ name: '' });
	public readonly f = form(this.model, (path) => {
		required(path.name, { message: 'Name is needed' });
	});
}

describe('field smoke', () => {
	it('labels and describes the control, and validates natively on submit', async () => {
		const user = userEvent.setup();
		const { fixture } = await render(NativeHost);
		const input = screen.getByLabelText('Email');
		const field = screen.getByTestId('field');
		const error = screen.getByTestId('error');
		expect(input).toHaveAttribute('aria-describedby', screen.getByText('We never share it').id);
		expect(error).toHaveAttribute('hidden');
		await user.click(screen.getByRole('button', { name: 'Save' }));
		expect(field).toHaveAttribute('data-invalid', '');
		expect(input).toHaveAttribute('aria-invalid', 'true');
		expect(error).not.toHaveAttribute('hidden');
		expect(error.textContent?.trim().length).toBeGreaterThan(0);
		expect(input).toHaveFocus();
		expect(fixture.componentInstance.submitted()).toBeNull();
		await user.type(input, 'a@b.co');
		expect(field).toHaveAttribute('data-valid', '');
		expect(field).toHaveAttribute('data-dirty', '');
		expect(field).toHaveAttribute('data-filled', '');
		await user.click(screen.getByRole('button', { name: 'Save' }));
		expect(fixture.componentInstance.submitted()).toEqual({ email: 'a@b.co' });
	});

	it('mirrors a reactive control once it is touched', async () => {
		const user = userEvent.setup();
		await render(ReactiveHost);
		const input = screen.getByLabelText('Name');
		const field = screen.getByTestId('field');
		expect(field).not.toHaveAttribute('data-invalid');
		await user.click(input);
		await user.tab();
		expect(field).toHaveAttribute('data-touched', '');
		expect(field).toHaveAttribute('data-invalid', '');
		expect(screen.getByTestId('error')).not.toHaveAttribute('hidden');
		await user.type(input, 'x');
		expect(field).toHaveAttribute('data-valid', '');
		expect(screen.getByTestId('error')).toHaveAttribute('hidden');
	});

	it('mirrors a template-driven control once it is touched', async () => {
		const user = userEvent.setup();
		await render(TemplateHost);
		const input = screen.getByLabelText('Name');
		await user.click(input);
		await user.tab();
		expect(screen.getByTestId('field')).toHaveAttribute('data-invalid', '');
		expect(screen.getByTestId('error')).not.toHaveAttribute('hidden');
	});

	it('mirrors a signal forms field once it is touched, with its message', async () => {
		const user = userEvent.setup();
		await render(SignalHost);
		const input = screen.getByLabelText('Name');
		await user.click(input);
		await user.tab();
		expect(screen.getByTestId('field')).toHaveAttribute('data-invalid', '');
		expect(screen.getByTestId('error')).toHaveTextContent('Name is needed');
	});
});
