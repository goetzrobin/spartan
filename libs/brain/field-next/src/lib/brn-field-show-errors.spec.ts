import { ChangeDetectionStrategy, Component, inject, Injectable, signal } from '@angular/core';
import { type AbstractControl, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { form, FormField, FormRoot, required } from '@angular/forms/signals';
import { ErrorStateMatcher, provideErrorStateMatcher } from '@spartan-ng/brain/forms';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { BrnFieldImports } from '../index';
import { type BrnFieldConfig, provideBrnFieldConfig } from './brn-field-config';
import { BRN_FORM } from './brn-field-token';
import type { BrnFieldShowErrors } from './model/brn-field-model';
import { brnShowErrorsOnBlur } from './model/brn-field-views';

const REACTIVE = `
	<form [formGroup]="group">
		<div brnField data-testid="field" FIELD>
			<label brnFieldLabel>Name</label>
			<input brnFieldControl formControlName="name" />
			<div brnFieldError data-testid="error">Required</div>
		</div>
		<button type="submit">Save</button>
	</form>
`;

@Component({
	imports: [BrnFieldImports, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: REACTIVE.replace('FIELD', ''),
})
class ReactiveHost {
	public readonly group = new FormGroup({ name: new FormControl('', [Validators.required]) });
}

const RULE_TEMPLATE = REACTIVE.replace('FIELD', '[showErrors]="rule"');

@Component({
	imports: [BrnFieldImports, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: REACTIVE.replace('FIELD', 'validationMode="onBlur"'),
})
class BlurModeHost {
	public readonly group = new FormGroup({ name: new FormControl('', [Validators.required]) });
}

@Component({
	imports: [BrnFieldImports, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: RULE_TEMPLATE,
})
class RuleHost {
	public readonly group = new FormGroup({ name: new FormControl('', [Validators.required]) });
	public readonly rule: BrnFieldShowErrors = (field) => field.invalid && field.focused;
}

@Component({
	imports: [BrnFieldImports, FormField, FormRoot],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form [formRoot]="tree">
			<div brnField data-testid="field">
				<label brnFieldLabel>Name</label>
				<input brnFieldControl [formField]="tree.name" />
				<div brnFieldError data-testid="error"></div>
			</div>
			<button type="submit">Save</button>
		</form>
	`,
})
class SignalHost {
	public readonly model = signal({ name: '' });
	public readonly tree = form(
		this.model,
		(path) => {
			required(path.name, { message: 'Needed' });
		},
		{ submission: { action: () => Promise.resolve(null) } },
	);
}

@Component({
	imports: [BrnFieldImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form brnForm>
			<div brnField name="email" data-testid="email">
				<label brnFieldLabel>Email</label>
				<input brnFieldControl required />
			</div>
			<div brnField name="phone" data-testid="phone">
				<label brnFieldLabel>Phone</label>
				<input brnFieldControl required />
			</div>
			<button type="submit">Save</button>
		</form>
	`,
})
class NativePairHost {}

@Injectable({ providedIn: 'root' })
class CheckoutStore {
	public readonly triedToContinue = signal(false);
}

@Injectable()
class SubmittedOrDirtyMatcher implements ErrorStateMatcher {
	isInvalid(control: AbstractControl | null): boolean {
		return control !== null && control.invalid && control.dirty;
	}
}

function field(): HTMLElement {
	return screen.getByTestId('field');
}

function config(value: Partial<BrnFieldConfig>) {
	return { providers: [provideBrnFieldConfig(value)] };
}

describe('when a field shows its error', () => {
	it('shows it only after the form was submitted by default, also under Angular forms', async () => {
		const user = userEvent.setup();
		await render(ReactiveHost);
		await user.click(screen.getByLabelText('Name'));
		await user.tab();
		expect(field()).toHaveAttribute('data-touched', '');
		expect(field()).not.toHaveAttribute('data-invalid');
		expect(screen.getByTestId('error')).toHaveAttribute('hidden');
		await user.click(screen.getByRole('button', { name: 'Save' }));
		expect(field()).toHaveAttribute('data-invalid', '');
		expect(screen.getByTestId('error')).not.toHaveAttribute('hidden');
	});

	it('shows it after a signal forms submit by default, though signal forms keep no submitted state', async () => {
		const user = userEvent.setup();
		await render(SignalHost);
		await user.click(screen.getByLabelText('Name'));
		await user.tab();
		expect(field()).not.toHaveAttribute('data-invalid');
		await user.click(screen.getByRole('button', { name: 'Save' }));
		expect(field()).toHaveAttribute('data-invalid', '');
		expect(screen.getByTestId('error')).toHaveTextContent('Needed');
	});

	it('takes the mode from the injected configuration', async () => {
		const user = userEvent.setup();
		await render(ReactiveHost, config({ validationMode: 'onBlur' }));
		await user.click(screen.getByLabelText('Name'));
		await user.tab();
		expect(field()).toHaveAttribute('data-invalid', '');
	});

	it('takes a named rule from the injected configuration, the same as the mode of that name', async () => {
		const user = userEvent.setup();
		await render(ReactiveHost, config({ showErrors: brnShowErrorsOnBlur }));
		expect(field()).not.toHaveAttribute('data-invalid');
		await user.click(screen.getByLabelText('Name'));
		await user.tab();
		expect(field()).toHaveAttribute('data-invalid', '');
	});

	it('takes the mode given on the field over a rule from the injected configuration', async () => {
		const user = userEvent.setup();
		await render(BlurModeHost, config({ showErrors: () => false }));
		expect(field()).not.toHaveAttribute('data-invalid');
		await user.click(screen.getByLabelText('Name'));
		await user.tab();
		expect(field()).toHaveAttribute('data-invalid', '');
		expect(screen.getByTestId('error')).not.toHaveAttribute('hidden');
	});

	it('follows a rule over its own state given on the field', async () => {
		const user = userEvent.setup();
		await render(RuleHost);
		expect(field()).not.toHaveAttribute('data-invalid');
		await user.click(screen.getByLabelText('Name'));
		expect(field()).toHaveAttribute('data-invalid', '');
		await user.tab();
		expect(field()).not.toHaveAttribute('data-invalid');
	});

	it('runs a rule factory once in an injection context, and follows the signals the rule reads', async () => {
		const made = vi.fn();
		const view = await render(
			ReactiveHost,
			config({
				showErrorsFactory: () => {
					made();
					const store = inject(CheckoutStore);
					return (state) => state.invalid && (state.touched || store.triedToContinue());
				},
			}),
		);
		expect(made).toHaveBeenCalledTimes(1);
		expect(field()).not.toHaveAttribute('data-invalid');
		view.fixture.debugElement.injector.get(CheckoutStore).triedToContinue.set(true);
		await view.fixture.whenStable();
		expect(field()).toHaveAttribute('data-invalid', '');
		expect(made).toHaveBeenCalledTimes(1);
	});

	it('applies a rule to a field without a forms library too', async () => {
		const user = userEvent.setup();
		await render(NativePairHost, config({ showErrors: (state) => state.invalid && state.focused }));
		await user.type(screen.getByLabelText('Email'), 'a');
		await user.clear(screen.getByLabelText('Email'));
		await expect.element(screen.getByTestId('email')).toHaveAttribute('data-invalid', '');
		expect(screen.getByTestId('phone')).not.toHaveAttribute('data-invalid');
		await user.tab();
		expect(screen.getByTestId('email')).not.toHaveAttribute('data-invalid');
	});

	it('lets a rule read the state of another field through the form', async () => {
		const user = userEvent.setup();
		await render(
			NativePairHost,
			config({
				showErrorsFactory: () => {
					const owner = inject(BRN_FORM);
					return (state) => state.invalid && owner.snapshotOf('email')?.filled === true;
				},
			}),
		);
		await user.type(screen.getByLabelText('Phone'), 'a');
		await user.clear(screen.getByLabelText('Phone'));
		expect(screen.getByTestId('phone')).not.toHaveAttribute('data-invalid');
		await user.type(screen.getByLabelText('Email'), 'a@b.co');
		await expect.element(screen.getByTestId('phone')).toHaveAttribute('data-invalid', '');
	});

	it('still follows a 1.x ErrorStateMatcher class under reactive forms', async () => {
		const user = userEvent.setup();
		await render(ReactiveHost, { providers: [provideErrorStateMatcher(SubmittedOrDirtyMatcher)] });
		await user.click(screen.getByLabelText('Name'));
		await user.tab();
		expect(field()).not.toHaveAttribute('data-invalid');
		await user.type(screen.getByLabelText('Name'), 'a');
		await user.clear(screen.getByLabelText('Name'));
		expect(field()).toHaveAttribute('data-invalid', '');
	});
});
