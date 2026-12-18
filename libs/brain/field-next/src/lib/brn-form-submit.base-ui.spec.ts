import { signal } from '@angular/core';
import { fireEvent, render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { BrnFieldImports, type BrnFormSubmitDetails } from '../index';

const imports = [...BrnFieldImports];

describe('BrnForm, Base UI Form: prop: onFormSubmit', () => {
	it('runs when the form is submitted, with the values of two text fields', async () => {
		const submitSpy = vi.fn((details: BrnFormSubmitDetails) => details);
		const { fixture } = await render(
			`<form brnForm (formSubmit)="submitSpy($event)">
				<div brnField name="username"><input brnFieldControl value="alice132" /></div>
				<div brnField name="quantity"><input brnFieldControl value="5" /></div>
				<button type="submit">submit</button>
			</form>`,
			{ imports, componentProperties: { submitSpy } },
		);
		fireEvent.click(screen.getByText('submit'));
		await fixture.whenStable();

		expect(submitSpy.mock.calls.length).toBe(1);
		const details = submitSpy.mock.results.at(-1)?.value as BrnFormSubmitDetails;
		expect(details.values).toEqual({ username: 'alice132', quantity: '5' });
		expect(details.reason).toBe('none');
		expect(details.event.defaultPrevented).toBe(true);
	});

	it('does not run when the form is invalid [frm-31]', async () => {
		const submitSpy = vi.fn();
		const { fixture } = await render(
			`<form brnForm (formSubmit)="submitSpy($event)">
				<div brnField name="username">
					<input brnFieldControl value="" required />
					<div brnFieldError data-testid="error"></div>
				</div>
				<button type="submit">submit</button>
			</form>`,
			{ imports, componentProperties: { submitSpy } },
		);
		expect(screen.getByTestId('error')).toHaveAttribute('hidden');
		fireEvent.click(screen.getByText('submit'));
		await fixture.whenStable();
		expect(submitSpy.mock.calls.length).toBe(0);
		expect(screen.getByTestId('error')).not.toHaveAttribute('hidden');
	});
});

describe('BrnForm, Base UI Form', () => {
	it('does not submit when invalid prop remains true even if validate returns null [frm-32]', async () => {
		const user = userEvent.setup();
		const submitSpy = vi.fn();
		const validateSpy = vi.fn(() => null);
		await render(
			`<form brnForm (submit)="submitSpy($event)">
				<div brnField name="name" invalid [validate]="validateSpy" validationMode="onChange">
					<input brnFieldControl data-testid="name" />
					<div brnFieldError data-testid="name-error"></div>
				</div>
				<button type="submit">submit</button>
			</form>`,
			{ imports, componentProperties: { submitSpy, validateSpy } },
		);
		const input = screen.getByTestId('name');
		await user.click(input);
		await user.keyboard('o');

		expect(validateSpy.mock.calls.length).toBe(1);

		await user.click(screen.getByText('submit'));

		expect(submitSpy.mock.calls.length).toBe(0);
		expect(input).toHaveAttribute('aria-invalid', 'true');
	});
});

describe('BrnForm, Base UI Form: prop: noValidate', () => {
	it('should disable native validation if set to true (default) [frm-33]', async () => {
		await render(`<form brnForm data-testid="form"></form>`, { imports });
		expect(screen.getByTestId('form')).toHaveAttribute('novalidate');
		expect(screen.getByTestId<HTMLFormElement>('form').noValidate).toBe(true);
	});

	it('should enable native validation if set to false [frm-34]', async () => {
		await render(`<form brnForm [noValidate]="false" data-testid="form"></form>`, { imports });
		expect(screen.getByTestId('form')).not.toHaveAttribute('novalidate');
	});
});

describe('BrnForm, Base UI Form: prop: actionsRef', () => {
	it('validates the form when the `validate` method is called, with two text fields', async () => {
		const user = userEvent.setup();
		await render(
			`<div>
				<form brnForm #form="brnForm">
					<div brnField name="username">
						<input brnFieldControl value="" required />
						<div brnFieldError data-testid="error"></div>
					</div>
					<div brnField name="quantity" [validate]="validate">
						<input brnFieldControl value="5" />
						<div brnFieldError data-testid="error"></div>
					</div>
					<button type="submit">submit</button>
				</form>
				<button type="button" (click)="form.validate()">validate</button>
			</div>`,
			{ imports, componentProperties: { validate: () => 'error' } },
		);
		const shown = () => screen.getAllByTestId('error').filter((error) => !error.hasAttribute('hidden'));
		expect(shown().length).toBe(0);

		await user.click(screen.getByText('validate'));

		expect(shown().length).toBe(2);
	});

	it('validates a field when the `validate` method is called with the field name, with two text fields', async () => {
		const user = userEvent.setup();
		await render(
			`<div>
				<form brnForm #form="brnForm">
					<div brnField name="username">
						<input brnFieldControl value="" required />
						<div brnFieldError data-testid="error"></div>
					</div>
					<div brnField name="quantity" [validate]="validate">
						<input brnFieldControl value="5" />
						<div brnFieldError data-testid="error"></div>
					</div>
					<button type="submit">submit</button>
				</form>
				<button type="button" (click)="form.validate('quantity')">validate</button>
			</div>`,
			{ imports, componentProperties: { validate: () => 'number field error' } },
		);
		const shown = () => screen.getAllByTestId('error').filter((error) => !error.hasAttribute('hidden'));
		expect(shown().length).toBe(0);

		await user.click(screen.getByText('validate'));

		expect(shown().length).toBe(1);
		expect(shown()[0]).toHaveTextContent('number field error');
	});

	it('validates a field by the name its control was given after it rendered', async () => {
		const user = userEvent.setup();
		const name = signal('quantity');
		const handleSubmit = vi.fn();
		const validate = vi.fn(() => null);
		await render(
			`<div>
				<form brnForm #form="brnForm" (formSubmit)="handleSubmit($event.values)">
					<div brnField [validate]="validate">
						<input brnFieldControl [name]="name()" value="5" />
						<div brnFieldError data-testid="error"></div>
					</div>
					<button type="submit">submit</button>
				</form>
				<button type="button" (click)="name.set('amount')">rename</button>
				<button type="button" (click)="form.validate('amount')">validate amount</button>
			</div>`,
			{ imports, componentProperties: { name, handleSubmit, validate } },
		);

		await user.click(screen.getByText('rename'));
		validate.mockClear();
		await user.click(screen.getByText('validate amount'));
		expect(validate).toHaveBeenCalledOnce();

		await user.click(screen.getByText('submit'));
		expect(handleSubmit).toHaveBeenLastCalledWith({ amount: '5' });
	});

	it('validates a field by the name it was given after it rendered', async () => {
		const user = userEvent.setup();
		const name = signal('quantity');
		await render(
			`<div>
				<form brnForm #form="brnForm">
					<div brnField [name]="name()" [validate]="validate">
						<input brnFieldControl value="5" />
						<div brnFieldError data-testid="error"></div>
					</div>
				</form>
				<button type="button" (click)="name.set('amount')">rename</button>
				<button type="button" (click)="form.validate('quantity')">validate quantity</button>
				<button type="button" (click)="form.validate('amount')">validate amount</button>
			</div>`,
			{ imports, componentProperties: { name, validate: () => 'amount error' } },
		);
		const error = screen.getByTestId('error');

		await user.click(screen.getByText('rename'));
		await user.click(screen.getByText('validate quantity'));
		expect(error).toHaveAttribute('hidden');

		await user.click(screen.getByText('validate amount'));
		expect(error).not.toHaveAttribute('hidden');
		expect(error).toHaveTextContent('amount error');
	});
});

describe('BrnForm, a (submit) listener beside the directive', () => {
	it('does not reach a (submit) listener on an ancestor when the form is invalid', async () => {
		const user = userEvent.setup();
		const onSubmit = vi.fn();
		await render(
			`<div (submit)="onSubmit($event)">
				<form brnForm>
					<div brnField name="name"><input brnFieldControl required /></div>
					<button type="submit">Submit</button>
				</form>
			</div>`,
			{ imports, componentProperties: { onSubmit } },
		);
		await user.click(screen.getByRole('button', { name: 'Submit' }));
		expect(onSubmit).not.toHaveBeenCalled();
	});

	it('runs formSubmit before a (submit) listener on the form element when the form is valid, with the default already prevented', async () => {
		const user = userEvent.setup();
		const order: string[] = [];
		const onSubmit = vi.fn((event: Event) => {
			order.push(`submit:${event.defaultPrevented}`);
		});
		const onFormSubmit = vi.fn(() => {
			order.push('formSubmit');
		});
		await render(
			`<form brnForm (submit)="onSubmit($event)" (formSubmit)="onFormSubmit()">
				<div brnField name="name"><input brnFieldControl value="x" required /></div>
				<button type="submit">Submit</button>
			</form>`,
			{ imports, componentProperties: { onSubmit, onFormSubmit } },
		);
		await user.click(screen.getByRole('button', { name: 'Submit' }));
		expect(order).toEqual(['formSubmit', 'submit:true']);
	});

	it.each([
		['preventsDefault="false"', false],
		['preventsDefault', true],
	])('reads %s as a boolean attribute', async (attribute, prevented) => {
		const user = userEvent.setup();
		const seen: boolean[] = [];
		const onSubmit = (event: Event) => {
			seen.push(event.defaultPrevented);
			event.preventDefault();
		};
		await render(
			`<form brnForm ${attribute} (submit)="onSubmit($event)"><button type="submit">Submit</button></form>`,
			{ imports, componentProperties: { onSubmit } },
		);
		await user.click(screen.getByRole('button', { name: 'Submit' }));
		expect(seen).toEqual([prevented]);
	});
});

describe('BrnForm with a disabled field the application marks invalid', () => {
	it('submits, and neither focuses nor marks the disabled control', async () => {
		const user = userEvent.setup();
		const handleSubmit = vi.fn();
		await render(
			`<form brnForm (formSubmit)="handleSubmit($event.values)">
				<div brnField name="locked" invalid disabled data-testid="locked-field">
					<input brnFieldControl value="kept" data-testid="locked" />
				</div>
				<div brnField name="name"><input brnFieldControl value="x" /></div>
				<button type="submit">submit</button>
			</form>`,
			{ imports, componentProperties: { handleSubmit } },
		);

		await user.click(screen.getByText('submit'));

		expect(handleSubmit).toHaveBeenCalledOnce();
		expect(screen.getByTestId('locked')).not.toHaveFocus();
		expect(screen.getByTestId('locked')).not.toHaveAttribute('aria-invalid');
		expect(screen.getByTestId('locked-field')).toHaveAttribute('data-invalid', '');
	});
});
