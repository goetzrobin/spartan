import {
	type AfterViewInit,
	ChangeDetectionStrategy,
	Component,
	signal,
	type TemplateRef,
	viewChild,
	ViewContainerRef,
} from '@angular/core';
import { BrnCheckboxImports } from '@spartan-ng/brain/checkbox-next';
import { BrnSwitchImports } from '@spartan-ng/brain/switch-next';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { type BrnFieldFormValues, BrnFieldImports } from '../index';

const imports = [...BrnFieldImports, ...BrnSwitchImports, ...BrnCheckboxImports];

function preventingSpy() {
	return vi.fn((event: Event) => {
		event.preventDefault();
	});
}

function valuesSpy() {
	return vi.fn((values: BrnFieldFormValues) => values);
}

@Component({
	imports: [BrnFieldImports, BrnCheckboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form brnForm data-testid="form">
			<ng-template #first>
				<div brnField name="a"><brn-checkbox required aria-label="a" /></div>
			</ng-template>
			<ng-template #second>
				<div brnField name="b"><brn-checkbox required aria-label="b" /></div>
			</ng-template>
			<button type="submit">Submit</button>
		</form>
	`,
})
class DisconnectedTreesHost implements AfterViewInit {
	private readonly _views = viewChild.required('first', { read: ViewContainerRef });
	private readonly _first = viewChild.required<TemplateRef<unknown>>('first');
	private readonly _second = viewChild.required<TemplateRef<unknown>>('second');

	public readonly firstHost = document.createElement('div');
	public readonly secondHost = document.createElement('div');
	public readonly firstContainer = document.createElement('div');
	public readonly secondContainer = document.createElement('div');
	public readonly firstRoot = this.firstHost.attachShadow({ mode: 'open' });
	public readonly secondRoot = this.secondHost.attachShadow({ mode: 'open' });

	constructor() {
		this.firstRoot.append(this.firstContainer);
		this.secondRoot.append(this.secondContainer);
		document.body.append(this.firstHost, this.secondHost);
	}

	ngAfterViewInit(): void {
		const views = this._views();
		this.firstContainer.append(...(views.createEmbeddedView(this._first()).rootNodes as Node[]));
		this.secondContainer.append(...(views.createEmbeddedView(this._second()).rootNodes as Node[]));
	}
}

@Component({
	imports: [BrnFieldImports, BrnCheckboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button type="button" (click)="names.set(['b', 'a'])">Reorder</button>
		<form brnForm>
			@for (name of names(); track name) {
				<div brnField [name]="name"><brn-checkbox required [aria-label]="name" /></div>
			}
			<button type="submit">Submit</button>
		</form>
	`,
})
class ReorderHost {
	public readonly names = signal(['a', 'b']);
}

@Component({
	imports: [BrnFieldImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form brnForm (submit)="submitSpy($event)">
			<div brnField name="name"><input brnFieldControl value="Alice" /></div>
			<input type="checkbox" [checked]="checked()" (change)="checked.set(!checked())" />
			@if (checked()) {
				<div brnField name="email"><input brnFieldControl value="" required data-testid="email" /></div>
			}
			<button>Submit</button>
		</form>
	`,
})
class UnmountHost {
	public readonly checked = signal(true);
	public readonly submitSpy = preventingSpy();
}

@Component({
	imports: [BrnFieldImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form brnForm (formSubmit)="handleSubmit($event.values)">
			<fieldset brnFieldset [disabled]="disabled()">
				<div brnField name="disabled">
					<input brnFieldControl required data-testid="control" />
					<div brnFieldError data-testid="error"></div>
				</div>
			</fieldset>
			<button type="button" (click)="disabled.set(true)">Disable</button>
			<button type="button" (click)="disabled.set(false)">Enable</button>
			<button type="submit">Submit</button>
		</form>
	`,
})
class FieldsetDisableHost {
	public readonly disabled = signal(false);
	public readonly handleSubmit = valuesSpy();
}

@Component({
	imports: [BrnFieldImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form brnForm (formSubmit)="handleSubmit($event.values)">
			<div brnField [name]="name">
				<input brnFieldControl [disabled]="disabled()" required data-testid="control" />
			</div>
			<button type="button" (click)="disabled.set(true)">Disable</button>
			<button type="button" (click)="disabled.set(false)">Enable</button>
			<button type="submit">Submit</button>
		</form>
	`,
})
class ControlDisableHost {
	public name = 'disabled';
	public readonly disabled = signal(false);
	public readonly handleSubmit = valuesSpy();
}

describe('BrnForm, Base UI Form', () => {
	it('does not submit if there are errors [frm-2]', async () => {
		const user = userEvent.setup();
		const onSubmit = vi.fn();
		await render(
			`<form brnForm (submit)="onSubmit($event)">
				<div brnField>
					<input brnFieldControl required />
					<div brnFieldError data-testid="error"></div>
				</div>
				<button>Submit</button>
			</form>`,
			{ imports, componentProperties: { onSubmit } },
		);
		await user.click(screen.getByRole('button'));
		expect(screen.getByTestId('error')).not.toHaveAttribute('hidden');
		expect(onSubmit.mock.calls.length > 0).toBe(false);
	});

	it('blocks submit and focuses the first invalid field across custom and native validation [frm-3]', async () => {
		const user = userEvent.setup();
		const onFormSubmit = vi.fn();
		const select = vi.spyOn(HTMLInputElement.prototype, 'select');
		try {
			await render(
				`<form brnForm (formSubmit)="onFormSubmit($event)">
					<div brnField name="custom" [validate]="validate"><input brnFieldControl data-testid="custom" /></div>
					<div brnField name="native"><input brnFieldControl data-testid="native" required /></div>
					<button type="submit">Submit</button>
				</form>`,
				{ imports, componentProperties: { onFormSubmit, validate: () => 'custom error' } },
			);
			await user.click(screen.getByRole('button', { name: 'Submit' }));
			expect(onFormSubmit).not.toHaveBeenCalled();
			expect(screen.getByTestId('custom')).toHaveFocus();
			expect(select).toHaveBeenCalledTimes(1);
		} finally {
			select.mockRestore();
		}
	});

	it('keeps focusing the first invalid field after a control value changes [frm-4]', async () => {
		const user = userEvent.setup();
		await render(
			`<form brnForm>
				<div brnField name="a"><brn-checkbox required aria-label="a" /></div>
				<div brnField name="b"><brn-checkbox required aria-label="b" /></div>
				<button type="submit">Submit</button>
			</form>`,
			{ imports },
		);
		const checkboxA = screen.getByRole('checkbox', { name: 'a' });
		const submit = screen.getByRole('button', { name: 'Submit' });

		await user.click(submit);
		expect(checkboxA).toHaveFocus();

		await user.click(checkboxA);
		await user.click(checkboxA);

		await user.click(submit);
		expect(checkboxA).toHaveFocus();
	});

	it('keeps the registration-order focus fallback stable across disconnected trees [frm-5]', async () => {
		const { fixture } = await render(DisconnectedTreesHost);
		const host = fixture.componentInstance;
		try {
			await fixture.whenStable();
			const checkboxA = within(host.firstContainer).getByRole('checkbox', { name: 'a' });
			const form = screen.getByTestId('form');

			fireEvent.submit(form);
			expect(host.firstRoot.activeElement).toBe(checkboxA);

			fireEvent.click(checkboxA);
			fireEvent.click(checkboxA);
			fireEvent.submit(form);

			expect(host.firstRoot.activeElement).toBe(checkboxA);
		} finally {
			fixture.destroy();
			host.firstHost.remove();
			host.secondHost.remove();
		}
	});

	it('focuses the first invalid field in document order when keyed fields are reordered [frm-6]', async () => {
		const user = userEvent.setup();
		await render(ReorderHost);
		const first = screen.getByRole('checkbox', { name: 'a' });
		const second = screen.getByRole('checkbox', { name: 'b' });
		expect(first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING).not.toBe(0);

		await user.click(screen.getByRole('button', { name: 'Reorder' }));
		expect(screen.getByRole('checkbox', { name: 'a' })).toBe(first);
		expect(second.compareDocumentPosition(first) & Node.DOCUMENT_POSITION_FOLLOWING).not.toBe(0);

		await user.click(screen.getByRole('button', { name: 'Submit' }));
		expect(second).toHaveFocus();
	});

	it('submits when a valid async validator is pending [frm-7]', async () => {
		const onSubmit = preventingSpy();
		const validate = vi.fn(() => new Promise<null>(() => undefined));
		await render(
			`<form brnForm (submit)="onSubmit($event)">
				<div brnField [validate]="validate"><input brnFieldControl /></div>
				<button type="submit">Submit</button>
			</form>`,
			{ imports, componentProperties: { onSubmit, validate } },
		);
		fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
		expect(validate).toHaveBeenCalledTimes(1);
		expect(onSubmit).toHaveBeenCalledTimes(1);
	});

	it('re-runs an onBlur cross-field validator on submit [frm-8]', async () => {
		const onFormSubmit = vi.fn();
		const validate = vi.fn((value: unknown, formValues: BrnFieldFormValues) =>
			value !== formValues['password'] ? 'Passwords do not match' : null,
		);
		const { fixture } = await render(
			`<form brnForm (formSubmit)="onFormSubmit($event)">
				<div brnField name="password" validationMode="onBlur">
					<input brnFieldControl data-testid="password" />
				</div>
				<div brnField name="confirmPassword" validationMode="onBlur" [validate]="validate">
					<input brnFieldControl data-testid="confirm" />
					<div brnFieldError data-testid="confirm-error"></div>
				</div>
				<button type="submit">Submit</button>
			</form>`,
			{ imports, componentProperties: { onFormSubmit, validate } },
		);
		const password = screen.getByTestId('password');
		const confirm = screen.getByTestId('confirm');

		fireEvent.input(password, { target: { value: 'secret' } });
		fireEvent.input(confirm, { target: { value: 'typo' } });
		fireEvent.blur(confirm);
		await fixture.whenStable();

		expect(validate).toHaveBeenCalledTimes(1);
		expect(screen.getByTestId('confirm-error')).toHaveTextContent('Passwords do not match');

		fireEvent.input(password, { target: { value: 'typo' } });
		fireEvent.blur(password);

		fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
		await fixture.whenStable();

		expect(validate).toHaveBeenCalledTimes(2);
		expect(screen.getByTestId('confirm-error')).toHaveAttribute('hidden');
		expect(onFormSubmit).toHaveBeenCalledTimes(1);
	});

	it('retires a stale async validation result on the next submit [frm-9]', async () => {
		const onFormSubmit = vi.fn();
		const validate = vi.fn((value: unknown) => Promise.resolve(value === 'bad' ? 'async error' : null));
		const { fixture } = await render(
			`<form brnForm (formSubmit)="onFormSubmit($event)">
				<div brnField name="field" validationMode="onSubmit" [validate]="validate">
					<input brnFieldControl data-testid="control" value="bad" />
					<div brnFieldError data-testid="error"></div>
				</div>
				<button type="submit">Submit</button>
			</form>`,
			{ imports, componentProperties: { onFormSubmit, validate } },
		);
		const control = screen.getByTestId('control');
		const submit = screen.getByRole('button', { name: 'Submit' });

		fireEvent.click(submit);

		expect(onFormSubmit).toHaveBeenCalledTimes(1);

		await waitFor(() => {
			expect(screen.getByTestId('error')).toHaveTextContent('async error');
		});

		fireEvent.input(control, { target: { value: 'good' } });
		fireEvent.click(submit);
		await fixture.whenStable();

		expect(onFormSubmit).toHaveBeenCalledTimes(2);
		expect(screen.getByTestId('error')).toHaveAttribute('hidden');
	});

	it.each([{ validationMode: 'onBlur' as const }, { validationMode: 'onChange' as const }])(
		'blocks submission on a resolved async error in $validationMode mode [frm-10]',
		async ({ validationMode }) => {
			const onFormSubmit = vi.fn();
			const validate = vi.fn((value: unknown) => Promise.resolve(value === 'taken' ? 'Username is taken' : null));
			const { fixture } = await render(
				`<form brnForm (formSubmit)="onFormSubmit($event)">
					<div brnField name="username" [validationMode]="validationMode" [validate]="validate">
						<input brnFieldControl data-testid="control" />
						<div brnFieldError data-testid="error"></div>
					</div>
					<button type="submit">Submit</button>
				</form>`,
				{ imports, componentProperties: { onFormSubmit, validate, validationMode } },
			);
			const control = screen.getByTestId('control');

			fireEvent.input(control, { target: { value: 'taken' } });
			fireEvent.blur(control);

			await waitFor(() => {
				expect(screen.getByTestId('error')).toHaveTextContent('Username is taken');
			});

			fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
			await fixture.whenStable();

			expect(onFormSubmit).not.toHaveBeenCalled();
			expect(screen.getByTestId('error')).toHaveTextContent('Username is taken');
			expect(screen.getByTestId('error')).not.toHaveAttribute('hidden');
		},
	);

	it('does not submit if an unnamed registered field control is invalid [frm-11]', async () => {
		const user = userEvent.setup();
		const onSubmit = preventingSpy();
		await render(
			`<form brnForm (submit)="onSubmit($event)">
				<div brnField>
					<brn-switch required />
					<div brnFieldError data-testid="error"></div>
				</div>
				<button type="submit">Submit</button>
			</form>`,
			{ imports, componentProperties: { onSubmit } },
		);
		await user.click(screen.getByRole('button', { name: 'Submit' }));

		expect(onSubmit).not.toHaveBeenCalled();
		expect(screen.getByRole('switch')).toHaveAttribute('aria-invalid', 'true');
		expect(screen.getByTestId('error')).not.toHaveAttribute('hidden');
	});

	it('clears invalid state for an unnamed registered field control on change [frm-12]', async () => {
		const user = userEvent.setup();
		const onSubmit = preventingSpy();
		await render(
			`<form brnForm (submit)="onSubmit($event)">
				<div brnField>
					<brn-switch required />
					<div brnFieldError data-testid="error"></div>
				</div>
				<button type="submit">Submit</button>
			</form>`,
			{ imports, componentProperties: { onSubmit } },
		);
		const submit = screen.getByRole('button', { name: 'Submit' });
		const switchControl = screen.getByRole('switch');

		await user.click(submit);

		expect(onSubmit).not.toHaveBeenCalled();
		expect(switchControl).toHaveAttribute('aria-invalid', 'true');
		expect(screen.getByTestId('error')).not.toHaveAttribute('hidden');

		await user.click(switchControl);

		expect(switchControl).not.toHaveAttribute('aria-invalid');
		expect(screen.getByTestId('error')).toHaveAttribute('hidden');

		await user.click(submit);

		expect(onSubmit).toHaveBeenCalledTimes(1);
	});

	it('keeps same-name field validity scoped on submit [frm-13]', async () => {
		const user = userEvent.setup();
		const onSubmit = preventingSpy();
		await render(
			`<form brnForm (submit)="onSubmit($event)">
				<div brnField name="shared">
					<brn-switch required aria-label="first" />
					<div brnFieldError data-testid="first-error"></div>
				</div>
				<div brnField name="shared">
					<brn-switch required defaultChecked aria-label="second" />
					<div brnFieldError data-testid="second-error"></div>
				</div>
				<button type="submit">Submit</button>
			</form>`,
			{ imports, componentProperties: { onSubmit } },
		);
		await user.click(screen.getByRole('button', { name: 'Submit' }));

		expect(onSubmit).not.toHaveBeenCalled();
		expect(screen.getByRole('switch', { name: 'first' })).toHaveAttribute('aria-invalid', 'true');
		expect(screen.getByTestId('first-error')).not.toHaveAttribute('hidden');
		expect(screen.getByRole('switch', { name: 'second' })).not.toHaveAttribute('aria-invalid');
		expect(screen.getByTestId('second-error')).toHaveAttribute('hidden');
	});

	it('removes the previous registered field id when another control takes over [frm-14]', async () => {
		const user = userEvent.setup();
		const onSubmit = preventingSpy();
		await render(
			`<form brnForm (submit)="onSubmit($event)">
				<div brnField>
					<brn-switch required aria-label="first" />
					<brn-switch required defaultChecked aria-label="second" />
					<div brnFieldError data-testid="error"></div>
				</div>
				<button type="submit">Submit</button>
			</form>`,
			{ imports, componentProperties: { onSubmit } },
		);
		await user.click(screen.getByRole('button', { name: 'Submit' }));

		expect(onSubmit).toHaveBeenCalledTimes(1);
		expect(screen.getByTestId('error')).toHaveAttribute('hidden');
		expect(screen.getByRole('switch', { name: 'first' })).not.toHaveAttribute('aria-invalid');
		expect(screen.getByRole('switch', { name: 'second' })).not.toHaveAttribute('aria-invalid');
	});

	it('unmounted fields should be removed from the form [frm-15]', async () => {
		const user = userEvent.setup();
		const { fixture } = await render(UnmountHost);
		const submitSpy = fixture.componentInstance.submitSpy;
		const submit = screen.getByText('Submit');

		await user.click(submit);
		expect(submitSpy.mock.calls.length).toBe(0);
		expect(screen.getByTestId('email')).toHaveAttribute('aria-invalid', 'true');

		await user.click(screen.getByRole('checkbox'));
		expect(screen.queryByTestId('email')).toBeNull();
		await user.click(submit);
		expect(submitSpy.mock.calls.length).toBe(1);
	});

	it('excludes disabled fieldset fields from validation and onFormSubmit values [frm-16]', async () => {
		const handleSubmit = valuesSpy();
		const { fixture } = await render(
			`<form brnForm (formSubmit)="handleSubmit($event.values)">
				<fieldset brnFieldset disabled>
					<div brnField name="disabled"><input brnFieldControl required data-testid="disabled" /></div>
				</fieldset>
				<div brnField name="enabled"><input brnFieldControl value="sent" /></div>
				<button type="submit">Submit</button>
			</form>`,
			{ imports, componentProperties: { handleSubmit } },
		);
		fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
		await fixture.whenStable();

		expect(handleSubmit).toHaveBeenCalledTimes(1);
		expect(handleSubmit.mock.lastCall?.[0]).toEqual({ enabled: 'sent' });
		expect(screen.getByTestId('disabled')).not.toHaveAttribute('aria-invalid');
	});

	it('clears invalid UI when a fieldset field becomes disabled [frm-17]', async () => {
		const user = userEvent.setup();
		const { fixture } = await render(FieldsetDisableHost);
		const handleSubmit = fixture.componentInstance.handleSubmit;

		await user.click(screen.getByRole('button', { name: 'Submit' }));

		expect(handleSubmit).not.toHaveBeenCalled();
		expect(screen.getByTestId('control')).toHaveAttribute('aria-invalid', 'true');
		expect(screen.getByTestId('error')).not.toHaveAttribute('hidden');

		await user.click(screen.getByRole('button', { name: 'Disable' }));

		expect(screen.getByTestId('control')).toBeDisabled();
		expect(screen.getByTestId('control')).not.toHaveAttribute('aria-invalid');
		expect(screen.getByTestId('error')).toHaveAttribute('hidden');

		await user.click(screen.getByRole('button', { name: 'Submit' }));

		expect(handleSubmit).toHaveBeenCalledTimes(1);
		expect(handleSubmit.mock.lastCall?.[0]).toEqual({});

		await user.click(screen.getByRole('button', { name: 'Enable' }));
		await user.click(screen.getByRole('button', { name: 'Submit' }));

		expect(handleSubmit).toHaveBeenCalledTimes(1);
		expect(screen.getByTestId('control')).toHaveAttribute('aria-invalid', 'true');
		expect(screen.getByTestId('error')).not.toHaveAttribute('hidden');
	});

	it('clears invalid attributes when a field control becomes disabled [frm-18]', async () => {
		const user = userEvent.setup();
		const { fixture } = await render(ControlDisableHost);
		const handleSubmit = fixture.componentInstance.handleSubmit;

		await user.click(screen.getByRole('button', { name: 'Submit' }));

		expect(screen.getByTestId('control')).toHaveAttribute('aria-invalid', 'true');

		await user.click(screen.getByRole('button', { name: 'Disable' }));

		expect(screen.getByTestId('control')).toBeDisabled();
		expect(screen.getByTestId('control')).not.toHaveAttribute('aria-invalid');

		await user.click(screen.getByRole('button', { name: 'Submit' }));

		expect(handleSubmit).toHaveBeenCalledTimes(1);
		expect(handleSubmit.mock.lastCall?.[0]).toEqual({});
	});

	it('re-registers field controls when they become enabled again [frm-19]', async () => {
		const user = userEvent.setup();
		const { fixture } = await render(ControlDisableHost, { componentProperties: { name: 'control' } });
		const handleSubmit = fixture.componentInstance.handleSubmit;
		const submit = screen.getByRole('button', { name: 'Submit' });

		await user.click(submit);

		expect(handleSubmit).not.toHaveBeenCalled();
		expect(screen.getByTestId('control')).toHaveAttribute('aria-invalid', 'true');

		await user.click(screen.getByRole('button', { name: 'Disable' }));
		await user.click(submit);

		expect(handleSubmit).toHaveBeenCalledTimes(1);
		expect(handleSubmit.mock.lastCall?.[0]).toEqual({});

		await user.click(screen.getByRole('button', { name: 'Enable' }));
		await user.click(submit);

		expect(handleSubmit).toHaveBeenCalledTimes(1);
		expect(screen.getByTestId('control')).toHaveAttribute('aria-invalid', 'true');

		await user.type(screen.getByTestId('control'), 'sent');
		await user.click(submit);

		expect(handleSubmit).toHaveBeenCalledTimes(2);
		expect(handleSubmit.mock.lastCall?.[0]).toEqual({ control: 'sent' });
	});
});
