import { ChangeDetectionStrategy, Component, Directive, resource, signal, type Type, viewChild } from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import {
	type AbstractControl,
	type AsyncValidator,
	FormControl,
	FormGroup,
	FormsModule,
	NG_ASYNC_VALIDATORS,
	NgForm,
	ReactiveFormsModule,
	type ValidationErrors,
	Validators,
} from '@angular/forms';
import { disabled, form, FormField, FormRoot, required, validateAsync } from '@angular/forms/signals';
import { By } from '@angular/platform-browser';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { BrnFieldImports } from '../index';
import { BrnField } from './brn-field';
import { BrnFieldBinding } from './brn-field-binding';

const TAKEN = 'taken@x.co';
const FREE = 'free@x.co';
const TAKEN_MESSAGE = 'Already taken';
const REQUIRED_MESSAGE = 'Email is needed';

interface Deferred {
	readonly promise: Promise<boolean>;
	resolve(taken: boolean): void;
}

function deferred(): Deferred {
	// The executor runs synchronously, so `settle` is the promise's resolver by the time it is returned.
	let settle: (taken: boolean) => void = () => undefined;
	const promise = new Promise<boolean>((resolve) => (settle = resolve));
	return { promise, resolve: settle };
}

interface Row {
	readonly field: BrnField;
	readonly submitted: () => unknown;
	value(): string;
	setValue(value: string): void;
	setDisabled(disabled: boolean): void;
	touched(): boolean | null;
	dirty(): boolean | null;
	reset(): void;
	settle(taken: boolean): void;
}

const FIELD = `
	<div brnField name="email" validationMode="onBlur" #field="brnField" data-testid="field" FIELD_INPUTS>
		<label brnFieldLabel>Email</label>
		<input brnFieldControl CONTROL_ATTRIBUTES />
		<p brnFieldDescription>We never share it</p>
		<div brnFieldError data-testid="error"></div>
		<div brnFieldError match="valueMissing" data-testid="missing-error">Missing</div>
		<div brnFieldError match="required" data-testid="required-error">Required key</div>
	</div>
	<button type="submit">Save</button>
	<button type="reset">Clear</button>
`;

function fieldWith(control: string, fieldInputs = ''): string {
	return FIELD.replace('CONTROL_ATTRIBUTES', control).replace('FIELD_INPUTS', fieldInputs);
}

const NATIVE_TEMPLATE = `
		<form brnForm (formSubmit)="submitted.set($event.values)">
			${fieldWith('required [attr.value]="initial"', '[disabled]="off()" [validate]="validate"')}
		</form>
	`;
const REACTIVE_TEMPLATE = `
		<form [formGroup]="group" (ngSubmit)="group.valid && submitted.set(group.value)">
			${fieldWith('formControlName="email"')}
		</form>
	`;
const TEMPLATE_TEMPLATE = `
		<form #ngForm="ngForm" (ngSubmit)="ngForm.valid && submitted.set(ngForm.value)">
			${fieldWith('name="email" [(ngModel)]="value" [disabled]="off()" required brnTestTaken')}
		</form>
	`;
const SIGNAL_TEMPLATE = `
		<form [formRoot]="tree">${fieldWith('[formField]="tree.email"')}</form>
	`;

@Component({
	imports: [BrnFieldImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: NATIVE_TEMPLATE,
})
class NativeHost {
	public readonly initial = '';
	public readonly off = signal(false);
	public readonly submitted = signal<unknown>(null);
	public readonly pending = signal<Deferred | null>(null);
	public readonly field = viewChild.required<BrnField>('field');
	public readonly validate = (value: unknown): Promise<string | null> | null => {
		if (value !== TAKEN && value !== FREE) return null;
		const wait = deferred();
		this.pending.set(wait);
		return wait.promise.then((taken) => (taken ? TAKEN_MESSAGE : null));
	};
}

@Component({
	imports: [BrnFieldImports, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: REACTIVE_TEMPLATE,
})
class ReactiveHost {
	public readonly submitted = signal<unknown>(null);
	public readonly pending = signal<Deferred | null>(null);
	public readonly field = viewChild.required<BrnField>('field');
	public readonly control = new FormControl('', {
		nonNullable: true,
		validators: [Validators.required],
		asyncValidators: [
			(control: AbstractControl<string>): Promise<ValidationErrors | null> => {
				if (control.value !== TAKEN && control.value !== FREE) return Promise.resolve(null);
				const wait = deferred();
				this.pending.set(wait);
				return wait.promise.then((taken) => (taken ? { taken: TAKEN_MESSAGE } : null));
			},
		],
	});
	public readonly group = new FormGroup({ email: this.control });
}

@Directive({
	selector: '[brnTestTaken]',
	providers: [{ provide: NG_ASYNC_VALIDATORS, useExisting: TakenValidator, multi: true }],
})
class TakenValidator implements AsyncValidator {
	public readonly pending = signal<Deferred | null>(null);

	public validate(control: AbstractControl<string | null>): Promise<ValidationErrors | null> {
		if (control.value !== TAKEN && control.value !== FREE) return Promise.resolve(null);
		const wait = deferred();
		this.pending.set(wait);
		return wait.promise.then((taken) => (taken ? { taken: TAKEN_MESSAGE } : null));
	}
}

@Component({
	imports: [BrnFieldImports, FormsModule, TakenValidator],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: TEMPLATE_TEMPLATE,
})
class TemplateHost {
	public readonly value = signal('');
	public readonly off = signal(false);
	public readonly submitted = signal<unknown>(null);
	public readonly field = viewChild.required<BrnField>('field');
	public readonly ngForm = viewChild.required(NgForm);
	public readonly taken = viewChild.required(TakenValidator);
}

@Component({
	imports: [BrnFieldImports, FormField, FormRoot],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: SIGNAL_TEMPLATE,
})
class SignalHost {
	public readonly model = signal({ email: '' });
	public readonly off = signal(false);
	public readonly submitted = signal<unknown>(null);
	public readonly pending = signal<Deferred | null>(null);
	public readonly field = viewChild.required<BrnField>('field');
	public readonly tree = form(
		this.model,
		(path) => {
			required(path.email, { message: REQUIRED_MESSAGE });
			disabled(path.email, () => this.off());
			validateAsync(path.email, {
				params: ({ value }) => value(),
				factory: (params) =>
					resource({
						params,
						loader: ({ params: email }) => {
							if (email !== TAKEN && email !== FREE) return Promise.resolve(false);
							const wait = deferred();
							this.pending.set(wait);
							return wait.promise;
						},
					}),
				onSuccess: (taken) => (taken === true ? { kind: 'taken', message: TAKEN_MESSAGE } : null),
				onError: () => null,
			});
		},
		{
			submission: {
				action: () => {
					this.submitted.set(this.model());
					return Promise.resolve(null);
				},
			},
		},
	);
}

function input(): HTMLInputElement {
	return screen.getByLabelText<HTMLInputElement>('Email');
}

function nativeRow(fixture: ComponentFixture<NativeHost>): Row {
	const host = fixture.componentInstance;
	return {
		field: host.field(),
		submitted: host.submitted,
		value: () => input().value,
		setValue: (value) => {
			input().value = value;
			input().dispatchEvent(new Event('input', { bubbles: true }));
		},
		setDisabled: (off) => {
			host.off.set(off);
		},
		touched: () => null,
		dirty: () => null,
		reset: () => {
			input().form?.reset();
		},
		settle: (taken) => {
			host.pending()?.resolve(taken);
		},
	};
}

function reactiveRow(fixture: ComponentFixture<ReactiveHost>): Row {
	const host = fixture.componentInstance;
	return {
		field: host.field(),
		submitted: host.submitted,
		value: () => host.control.value,
		setValue: (value) => {
			host.control.setValue(value);
		},
		setDisabled: (off) => {
			if (off) host.control.disable();
			else host.control.enable();
		},
		touched: () => host.control.touched,
		dirty: () => host.control.dirty,
		reset: () => {
			host.group.reset();
		},
		settle: (taken) => {
			host.pending()?.resolve(taken);
		},
	};
}

function templateRow(fixture: ComponentFixture<TemplateHost>): Row {
	const host = fixture.componentInstance;
	return {
		field: host.field(),
		submitted: host.submitted,
		value: () => host.value(),
		setValue: (value) => {
			host.value.set(value);
		},
		setDisabled: (off) => {
			host.off.set(off);
		},
		touched: () => host.ngForm().controls['email']?.touched ?? null,
		dirty: () => host.ngForm().controls['email']?.dirty ?? null,
		reset: () => {
			host.ngForm().resetForm({ email: '' });
		},
		settle: (taken) => {
			host.taken().pending()?.resolve(taken);
		},
	};
}

function signalRow(fixture: ComponentFixture<SignalHost>): Row {
	const host = fixture.componentInstance;
	return {
		field: host.field(),
		submitted: host.submitted,
		value: () => host.model().email,
		setValue: (value) => {
			host.model.set({ email: value });
		},
		setDisabled: (off) => {
			host.off.set(off);
		},
		touched: () => host.tree.email().touched(),
		dirty: () => host.tree.email().dirty(),
		reset: () => {
			host.tree().reset({ email: '' });
		},
		settle: (taken) => {
			host.pending()?.resolve(taken);
		},
	};
}

interface Style<Host> {
	readonly name: string;
	readonly host: Type<Host>;
	readonly forms: boolean;
	readonly requiredKey: boolean;
	row(fixture: ComponentFixture<Host>): Row;
}

const styles: readonly Style<unknown>[] = [
	{ name: 'no forms library', host: NativeHost, forms: false, requiredKey: false, row: nativeRow },
	{ name: 'reactive forms', host: ReactiveHost, forms: true, requiredKey: true, row: reactiveRow },
	{ name: 'template-driven forms', host: TemplateHost, forms: true, requiredKey: true, row: templateRow },
	{ name: 'signal forms', host: SignalHost, forms: true, requiredKey: true, row: signalRow },
];

describe.each(styles)('field with $name', (style) => {
	async function setup() {
		const user = userEvent.setup();
		const view = await render(style.host);
		await view.fixture.whenStable();
		const row = style.row(view.fixture as ComponentFixture<never>);
		const stable = async () => {
			view.fixture.detectChanges();
			await view.fixture.whenStable();
			view.fixture.detectChanges();
		};
		const tick = async () => {
			view.fixture.detectChanges();
			await new Promise<void>((resolve) => {
				setTimeout(resolve);
			});
			view.fixture.detectChanges();
		};
		return { user, view, row, stable, tick, field: screen.getByTestId('field') };
	}

	it('shows a value that is set from outside, and marks the field filled', async () => {
		const { row, stable, field } = await setup();
		expect(input().value).toBe('');
		expect(field).not.toHaveAttribute('data-filled');
		row.setValue('ada@x.co');
		await stable();
		expect(input().value).toBe('ada@x.co');
		await userEvent.setup().type(input(), 'm');
		expect(field).toHaveAttribute('data-filled', '');
	});

	it('writes what the user types back to the owner of the value', async () => {
		const { user, row, stable } = await setup();
		await user.type(input(), 'ada@x.co');
		await stable();
		expect(row.value()).toBe('ada@x.co');
	});

	it('disables the control and marks the field when the owner disables it', async () => {
		const { row, stable, field } = await setup();
		expect(input()).toBeEnabled();
		row.setDisabled(true);
		await stable();
		expect(input()).toBeDisabled();
		expect(field).toHaveAttribute('data-disabled', '');
		expect(input()).toHaveAttribute('data-disabled', '');
		row.setDisabled(false);
		await stable();
		expect(input()).toBeEnabled();
		expect(field).not.toHaveAttribute('data-disabled');
	});

	it('reports a missing required value as valueMissing once the control was left', async () => {
		const { user, stable, field } = await setup();
		expect(field).not.toHaveAttribute('data-invalid');
		await user.type(input(), 'a');
		await user.clear(input());
		await user.tab();
		await stable();
		expect(field).toHaveAttribute('data-invalid', '');
		expect(screen.getByTestId('missing-error')).not.toHaveAttribute('hidden');
		expect(screen.getByTestId('missing-error')).toHaveTextContent('Missing');
		if (style.requiredKey) expect(screen.getByTestId('required-error')).not.toHaveAttribute('hidden');
		else expect(screen.getByTestId('required-error')).toHaveAttribute('hidden');
	});

	it('is touched after the control was focused and left', async () => {
		const { user, row, stable, field } = await setup();
		expect(field).not.toHaveAttribute('data-touched');
		await user.click(input());
		expect(field).toHaveAttribute('data-focused', '');
		await user.tab();
		await stable();
		expect(field).toHaveAttribute('data-touched', '');
		expect(field).not.toHaveAttribute('data-focused');
		expect(input()).toHaveAttribute('data-touched', '');
		if (style.forms) expect(row.touched()).toBe(true);
	});

	it('is dirty after the user changed the value', async () => {
		const { user, row, stable, field } = await setup();
		expect(field).not.toHaveAttribute('data-dirty');
		await user.type(input(), 'a');
		await stable();
		expect(field).toHaveAttribute('data-dirty', '');
		expect(input()).toHaveAttribute('data-dirty', '');
		if (style.forms) expect(row.dirty()).toBe(true);
	});

	it('marks the control invalid, describes it by the error and shows a message', async () => {
		const { user, stable, field } = await setup();
		const error = screen.getByTestId('error');
		expect(error).toHaveAttribute('hidden');
		expect(input()).not.toHaveAttribute('aria-invalid');
		await user.type(input(), 'a');
		await user.clear(input());
		await user.tab();
		await stable();
		expect(input()).toHaveAttribute('aria-invalid', 'true');
		expect(input()).toHaveAttribute('data-invalid', '');
		expect(error).not.toHaveAttribute('hidden');
		expect(input().getAttribute('aria-describedby')?.split(' ')).toContain(error.id);
		await user.type(input(), 'ada@x.co');
		await user.tab();
		await stable();
		expect(field).toHaveAttribute('data-valid', '');
		expect(input()).not.toHaveAttribute('aria-invalid');
		expect(error).toHaveAttribute('hidden');
		expect(input().getAttribute('aria-describedby')?.split(' ')).not.toContain(error.id);
	});

	it('is neither valid nor invalid while an async validator runs, then takes its verdict and message', async () => {
		const { user, row, stable, tick, field } = await setup();
		await user.type(input(), TAKEN);
		await user.tab();
		await tick();
		expect(row.field.validity().kind).toBe('pending');
		expect(field).not.toHaveAttribute('data-valid');
		expect(field).not.toHaveAttribute('data-invalid');
		row.settle(true);
		await stable();
		await expect.element(field).toHaveAttribute('data-invalid', '');
		expect(screen.getByTestId('error')).toHaveTextContent(TAKEN_MESSAGE);
		await user.clear(input());
		await user.type(input(), FREE);
		await user.tab();
		await tick();
		row.settle(false);
		await stable();
		await expect.element(field).toHaveAttribute('data-valid', '');
	});

	it('goes back to untouched, pristine and unchecked when the form is reset', async () => {
		const { user, row, stable, field } = await setup();
		await user.type(input(), 'a');
		await user.clear(input());
		await user.tab();
		await stable();
		expect(field).toHaveAttribute('data-invalid', '');
		row.reset();
		await stable();
		await expect.element(field).not.toHaveAttribute('data-invalid');
		expect(field).not.toHaveAttribute('data-touched');
		expect(field).not.toHaveAttribute('data-dirty');
		expect(field).not.toHaveAttribute('data-filled');
		expect(screen.getByTestId('error')).toHaveAttribute('hidden');
		expect(row.field.validity().kind).toBe('unchecked');
	});

	it('shows the error of an untouched field on submit, and submits the value once it is valid', async () => {
		const { user, row, stable, field } = await setup();
		await user.click(screen.getByRole('button', { name: 'Save' }));
		await stable();
		expect(field).toHaveAttribute('data-invalid', '');
		expect(screen.getByTestId('error')).not.toHaveAttribute('hidden');
		expect(row.submitted()).toBeNull();
		await user.type(input(), 'ada@x.co');
		await user.click(screen.getByRole('button', { name: 'Save' }));
		await stable();
		expect(row.submitted()).toEqual({ email: 'ada@x.co' });
	});
});

describe('the adapter a field uses', () => {
	it.each([
		['reactive forms', ReactiveHost, 'reactive'],
		['template-driven forms', TemplateHost, 'template'],
		['signal forms', SignalHost, 'signal'],
	] as const)('is the %s adapter', async (_name, host, expected) => {
		const view = await render(host as Type<unknown>);
		await view.fixture.whenStable();
		const binding = view.fixture.debugElement.query(By.directive(BrnFieldBinding)).injector.get(BrnFieldBinding);
		expect(binding.formsStyle()).toBe(expected);
		expect(binding.field.state()).toMatchObject({ source: { kind: 'forms' } });
	});

	it('has no forms source without a forms library', async () => {
		const view = await render(NativeHost);
		await view.fixture.whenStable();
		const binding = view.fixture.debugElement.query(By.directive(BrnFieldBinding)).injector.get(BrnFieldBinding);
		expect(binding.formsStyle()).toBeNull();
		expect(view.fixture.componentInstance.field().state()).toMatchObject({ source: { kind: 'native' } });
	});

	it('shows the message of a signal forms error', async () => {
		const user = userEvent.setup();
		await render(SignalHost);
		await user.click(input());
		await user.tab();
		expect(screen.getByTestId('error')).toHaveTextContent(REQUIRED_MESSAGE);
	});
});
