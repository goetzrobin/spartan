import type { ComponentFixture } from '@angular/core/testing';
import { fireEvent, render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { BrnFieldImports, type BrnFormSubmitDetails } from '../index';

const imports = [...BrnFieldImports];
const MODES = ['onSubmit', 'onChange', 'onBlur'] as const;
const LIVE_MODES = ['onChange', 'onBlur'] as const;

type Resolve = (value: string | null) => void;

function change(control: HTMLElement, value: string): void {
	fireEvent.input(control, { target: { value } });
}

function submitSpy() {
	return vi.fn((_details: BrnFormSubmitDetails): void => undefined);
}

function deferredValidator() {
	const resolvers: Resolve[] = [];
	const validate = vi.fn(
		(_value: unknown) =>
			new Promise<string | null>((resolve) => {
				resolvers.push(resolve);
			}),
	);
	return { resolvers, validate };
}

async function settled(fixture: ComponentFixture<unknown>): Promise<void> {
	await new Promise<void>((resolve) => {
		setTimeout(resolve);
	});
	await fixture.whenStable();
}

async function resolveWith(
	fixture: ComponentFixture<unknown>,
	resolve: Resolve | undefined,
	value: string | null,
): Promise<void> {
	expect(resolve).toBeDefined();
	resolve?.(value);
	await settled(fixture);
}

const FORM_FIELD = `
	<form brnForm (formSubmit)="onSubmit($event)">
		<div brnField data-testid="root" name="username" [validationMode]="mode" [validate]="validate">
			<input brnFieldControl data-testid="control" />
			<div brnFieldError data-testid="error"></div>
		</div>
		<button type="submit">submit</button>
	</form>
`;

describe('BrnField, Base UI FieldRoot: prop validate', () => {
	it('when not in <Form> the function does not run by default [fld-101]', async () => {
		const validateSpy = vi.fn(() => 'error');
		await render(
			`<div brnField [validate]="validateSpy">
				<input brnFieldControl />
				<div brnFieldError data-testid="error"></div>
			</div>`,
			{ imports, componentProperties: { validateSpy } },
		);
		const control = screen.getByRole('textbox');
		const error = screen.getByTestId('error');
		expect(error).toHaveAttribute('hidden');

		fireEvent.focus(control);
		change(control, 'abc');
		expect(validateSpy.mock.calls.length).toBe(0);
		expect(error).toHaveAttribute('hidden');
		expect(error).not.toHaveTextContent('error');

		fireEvent.blur(control);
		expect(validateSpy.mock.calls.length).toBe(0);
		expect(error).toHaveAttribute('hidden');
		expect(error).not.toHaveTextContent('error');
	});

	it('runs after native validations [fld-102]', async () => {
		const validate = (value: unknown) => (value === 'ab' ? 'custom error' : null);
		await render(
			`<form brnForm>
				<div brnField [validate]="validate">
					<input brnFieldControl required />
					<div brnFieldError match="valueMissing" data-testid="missing">value missing</div>
					<div brnFieldError match="customError" data-testid="custom"></div>
				</div>
				<button type="submit">submit</button>
			</form>`,
			{ imports, componentProperties: { validate } },
		);
		const missing = screen.getByTestId('missing');
		const custom = screen.getByTestId('custom');
		expect(missing).toHaveAttribute('hidden');
		expect(custom).toHaveAttribute('hidden');

		const input = screen.getByRole<HTMLInputElement>('textbox');

		fireEvent.click(screen.getByText('submit'));
		expect(missing).not.toHaveAttribute('hidden');
		expect(missing).toHaveTextContent('value missing');
		expect(custom).toHaveAttribute('hidden');

		fireEvent.focus(input);
		change(input, 'ab');
		expect(missing).toHaveAttribute('hidden');
		expect(custom).not.toHaveAttribute('hidden');
		expect(custom).toHaveTextContent('custom error');

		change(input, '');
		expect(missing).not.toHaveAttribute('hidden');
		expect(missing).toHaveTextContent('value missing');
	});

	it.each([
		{ label: 'an empty array', validate: (): string[] => [] },
		{ label: 'an undefined', validate: (): undefined => undefined },
		{ label: 'an empty string', validate: (): string => '' },
		{ label: 'an array of empty strings', validate: (): string[] => ['', ''] },
	])('treats $label result as valid [fld-103]', async ({ validate }) => {
		const onSubmit = submitSpy();
		const spy = vi.fn(validate);
		await render(
			`<form brnForm (formSubmit)="onSubmit($event)">
				<div brnField name="field" validationMode="onChange" [validate]="spy">
					<input brnFieldControl data-testid="control" />
					<div brnFieldError data-testid="error"></div>
				</div>
				<button type="submit">submit</button>
			</form>`,
			{ imports, componentProperties: { onSubmit, spy } },
		);
		const control = screen.getByTestId('control');

		change(control, 'abc');

		expect(spy).toHaveBeenCalled();
		expect(control).not.toHaveAttribute('aria-invalid');
		expect(control).not.toHaveAttribute('data-invalid');
		expect(screen.getByTestId('error')).toHaveAttribute('hidden');
		expect(control).toHaveProperty('validationMessage', '');

		fireEvent.click(screen.getByText('submit'));

		expect(onSubmit).toHaveBeenCalledTimes(1);
	});

	describe('async validation pending state', () => {
		it.each(MODES)('publishes neutral validity while a validator is in flight in %s mode [fld-104]', async (mode) => {
			const { resolvers, validate } = deferredValidator();
			const onSubmit = submitSpy();
			const { fixture } = await render(FORM_FIELD, {
				imports,
				componentProperties: { mode, validate, onSubmit },
			});
			const root = screen.getByTestId('root');
			const control = screen.getByTestId('control');
			const error = screen.getByTestId('error');

			change(control, 'taken');
			if (mode === 'onBlur') fireEvent.blur(control);
			else if (mode === 'onSubmit') fireEvent.click(screen.getByText('submit'));

			expect(validate).toHaveBeenCalledTimes(1);
			expect(root).not.toHaveAttribute('data-valid');
			expect(root).not.toHaveAttribute('data-invalid');
			expect(control).not.toHaveAttribute('aria-invalid');
			expect(error).toHaveAttribute('hidden');

			await resolveWith(fixture, resolvers[0], 'Username is taken');

			expect(root).toHaveAttribute('data-invalid', '');
			expect(control).toHaveAttribute('aria-invalid', 'true');
			expect(error).not.toHaveAttribute('hidden');
			expect(error).toHaveTextContent('Username is taken');
		});

		it.each(LIVE_MODES)(
			'retires a previously valid result to neutral while revalidating in %s mode [fld-105]',
			async (mode) => {
				const { resolvers, validate } = deferredValidator();
				const { fixture } = await render(
					`<div brnField data-testid="root" [validationMode]="mode" [validate]="validate">
						<input brnFieldControl data-testid="control" />
						<div brnFieldError data-testid="error"></div>
					</div>`,
					{ imports, componentProperties: { mode, validate } },
				);
				const root = screen.getByTestId('root');
				const control = screen.getByTestId('control');

				change(control, 'good');
				if (mode === 'onBlur') fireEvent.blur(control);

				await resolveWith(fixture, resolvers[0], null);
				expect(root).toHaveAttribute('data-valid', '');

				if (mode === 'onBlur') {
					fireEvent.focus(control);
					fireEvent.blur(control);
				} else {
					change(control, 'taken');
				}

				expect(root).not.toHaveAttribute('data-valid');
				expect(root).not.toHaveAttribute('data-invalid');

				await resolveWith(fixture, resolvers[1], 'Username is taken');

				expect(root).toHaveAttribute('data-invalid', '');
				expect(screen.getByTestId('error')).not.toHaveAttribute('hidden');
				expect(screen.getByTestId('error')).toHaveTextContent('Username is taken');
			},
		);

		it.each(LIVE_MODES)('keeps a previously resolved error while revalidating in %s mode [fld-106]', async (mode) => {
			const { resolvers, validate } = deferredValidator();
			const onSubmit = submitSpy();
			const { fixture } = await render(FORM_FIELD, {
				imports,
				componentProperties: { mode, validate, onSubmit },
			});
			const root = screen.getByTestId('root');
			const control = screen.getByTestId('control');
			const error = screen.getByTestId('error');

			change(control, 'taken');
			if (mode === 'onBlur') fireEvent.blur(control);

			await resolveWith(fixture, resolvers[0], 'Username is taken');
			expect(root).toHaveAttribute('data-invalid', '');

			if (mode === 'onBlur') {
				fireEvent.focus(control);
				fireEvent.blur(control);
			} else {
				change(control, 'taken2');
			}

			expect(root).toHaveAttribute('data-invalid', '');
			expect(error).not.toHaveAttribute('hidden');
			expect(error).toHaveTextContent('Username is taken');

			fireEvent.click(screen.getByText('submit'));
			expect(onSubmit).not.toHaveBeenCalled();

			await resolveWith(fixture, resolvers.at(-1), null);

			expect(root).not.toHaveAttribute('data-invalid');
			expect(error).toHaveAttribute('hidden');
		});

		it('retires a stale native error to neutral once the constraint passes again [fld-107]', async () => {
			const { resolvers, validate } = deferredValidator();
			const onSubmit = submitSpy();
			const { fixture } = await render(
				`<form brnForm (formSubmit)="onSubmit($event)">
					<div brnField data-testid="root" name="email" validationMode="onChange" [validate]="validate">
						<input brnFieldControl data-testid="control" type="email" />
						<div brnFieldError data-testid="error"></div>
					</div>
					<button type="submit">submit</button>
				</form>`,
				{ imports, componentProperties: { validate, onSubmit } },
			);
			const root = screen.getByTestId('root');
			const control = screen.getByTestId('control');

			change(control, 'nope');
			await resolveWith(fixture, resolvers.at(-1), null);
			expect(root).toHaveAttribute('data-invalid', '');

			change(control, 'name@example.com');

			expect(root).not.toHaveAttribute('data-invalid');
			expect(root).not.toHaveAttribute('data-valid');
			expect(screen.getByTestId('error')).toHaveAttribute('hidden');

			fireEvent.click(screen.getByText('submit'));
			expect(onSubmit).toHaveBeenCalledTimes(1);

			await resolveWith(fixture, resolvers.at(-1), null);
			expect(root).toHaveAttribute('data-valid', '');
		});

		it.each(MODES)(
			'keeps a native constraint failure published while the validator is in flight in %s mode [fld-108]',
			async (mode) => {
				const onSubmit = submitSpy();
				const validate = vi.fn(() => new Promise<string | null>(() => undefined));
				const { fixture } = await render(
					`<form brnForm (formSubmit)="onSubmit($event)">
						<div brnField data-testid="root" name="username" [validationMode]="mode" [validate]="validate">
							<input brnFieldControl data-testid="control" required />
							<div brnFieldError data-testid="error"></div>
						</div>
						<button type="submit">submit</button>
					</form>`,
					{ imports, componentProperties: { mode, validate, onSubmit } },
				);

				fireEvent.click(screen.getByText('submit'));

				expect(validate).toHaveBeenCalledTimes(mode === 'onBlur' ? 0 : 1);
				expect(onSubmit).not.toHaveBeenCalled();
				expect(screen.getByTestId('root')).toHaveAttribute('data-invalid', '');
				expect(screen.getByTestId('control')).toHaveAttribute('aria-invalid', 'true');

				await settled(fixture);
			},
		);

		it('retires a resolved async error to neutral while revalidating in onSubmit mode [fld-109]', async () => {
			const { resolvers, validate } = deferredValidator();
			const onSubmit = submitSpy();
			const { fixture } = await render(
				`<form brnForm (formSubmit)="onSubmit($event)">
					<div brnField data-testid="root" name="username" [validate]="validate">
						<input brnFieldControl data-testid="control" />
						<div brnFieldError data-testid="error"></div>
					</div>
					<button type="submit">submit</button>
				</form>`,
				{ imports, componentProperties: { validate, onSubmit } },
			);
			const root = screen.getByTestId('root');
			const control = screen.getByTestId('control');
			const error = screen.getByTestId('error');

			fireEvent.click(screen.getByText('submit'));
			await resolveWith(fixture, resolvers[0], 'Username is taken');
			expect(root).toHaveAttribute('data-invalid', '');

			fireEvent.click(screen.getByText('submit'));

			expect(onSubmit).toHaveBeenCalledTimes(2);
			expect(root).not.toHaveAttribute('data-valid');
			expect(root).not.toHaveAttribute('data-invalid');
			expect(control).not.toHaveAttribute('aria-invalid');
			expect(error).toHaveAttribute('hidden');

			await resolveWith(fixture, resolvers[1], null);

			expect(root).toHaveAttribute('data-valid', '');
			expect(error).toHaveAttribute('hidden');
		});
	});

	it('accepts synchronous and async validators with no return value [fld-110]', async () => {
		const sync = vi.fn((): void => undefined);
		const deferred = vi.fn(async (): Promise<void> => undefined);
		const { fixture } = await render(
			`<div brnField data-testid="sync" [validate]="sync" #first="brnField"></div>
			<div brnField data-testid="async" [validate]="deferred" #second="brnField"></div>
			<button type="button" (click)="first.validateNow(); second.validateNow()">validate</button>`,
			{ imports, componentProperties: { sync, deferred } },
		);

		expect(screen.getByTestId('sync')).toBeInTheDocument();
		expect(screen.getByTestId('async')).toBeInTheDocument();

		fireEvent.click(screen.getByText('validate'));
		await settled(fixture);

		expect(sync).toHaveBeenCalledTimes(1);
		expect(deferred).toHaveBeenCalledTimes(1);
		expect(screen.getByTestId('sync')).not.toHaveAttribute('data-invalid');
		expect(screen.getByTestId('async')).not.toHaveAttribute('data-invalid');
	});

	it('should apply aria-invalid prop to control once validation finishes [fld-111]', async () => {
		const validate = () => 'error';
		await render(
			`<form brnForm>
				<div brnField [validate]="validate">
					<input brnFieldControl />
					<div brnFieldError></div>
				</div>
				<button type="submit">submit</button>
			</form>`,
			{ imports, componentProperties: { validate } },
		);
		const control = screen.getByRole('textbox');
		expect(control).not.toHaveAttribute('aria-invalid');

		fireEvent.click(screen.getByText('submit'));
		expect(control).toHaveAttribute('aria-invalid', 'true');
	});

	it('drops an in-flight async validation when the control unmounts [fld-142]', async () => {
		const { resolvers, validate } = deferredValidator();
		const { fixture } = await render(
			`<div brnField data-testid="root" validationMode="onChange" [validate]="validate">
				@if (mounted) {
					<input brnFieldControl data-testid="control" />
				}
				<div brnFieldError data-testid="error"></div>
			</div>
			<button type="button" (click)="mounted = false">unmount</button>`,
			{ imports, componentProperties: { validate, mounted: true } },
		);

		change(screen.getByTestId('control'), 'abc');
		expect(validate).toHaveBeenCalledTimes(1);

		fireEvent.click(screen.getByText('unmount'));
		await settled(fixture);
		expect(screen.queryByTestId('control')).toBeNull();

		await resolveWith(fixture, resolvers[0], 'error');

		expect(screen.getByTestId('error')).toHaveAttribute('hidden');
		expect(screen.getByTestId('root')).not.toHaveAttribute('data-invalid');
	});

	it('keeps the published error when async validation rejects [fld-143]', async () => {
		const onSubmit = submitSpy();
		const calls = { count: 0 };
		const validate = async (): Promise<string> => {
			calls.count += 1;
			if (calls.count === 2) throw new Error('network');
			return 'Username is taken';
		};
		const { fixture } = await render(
			`<form brnForm (formSubmit)="onSubmit($event)">
				<div brnField name="username" validationMode="onBlur" [validate]="validate" #field="brnField">
					<input brnFieldControl data-testid="control" />
					<div brnFieldError data-testid="error"></div>
				</div>
				<button type="button" (click)="field.validateNow()">validate</button>
				<button type="submit">submit</button>
			</form>`,
			{ imports, componentProperties: { onSubmit, validate } },
		);
		const control = screen.getByTestId('control');
		const error = screen.getByTestId('error');

		fireEvent.focus(control);
		change(control, 'taken');
		fireEvent.blur(control);
		await settled(fixture);

		expect(error).not.toHaveAttribute('hidden');
		expect(error).toHaveTextContent('Username is taken');

		fireEvent.click(screen.getByText('validate'));
		await settled(fixture);
		expect(calls.count).toBe(2);

		expect(error).not.toHaveAttribute('hidden');
		expect(error).toHaveTextContent('Username is taken');
		expect(control).toHaveAttribute('aria-invalid', 'true');

		fireEvent.click(screen.getByText('submit'));
		await settled(fixture);

		expect(onSubmit).not.toHaveBeenCalled();
	});

	describe('validateNow, Base UI prop: actionsRef', () => {
		it('validates the field when the `validate` method is called [fld-177]', async () => {
			const user = userEvent.setup();
			await render(
				`<div brnField name="username" #field="brnField">
					<input brnFieldControl value="" required />
					<div brnFieldError data-testid="error"></div>
				</div>
				<button type="button" (click)="field.validateNow()">validate</button>`,
				{ imports },
			);
			expect(screen.getByTestId('error')).toHaveAttribute('hidden');

			await user.click(screen.getByText('validate'));

			expect(screen.getByTestId('error')).not.toHaveAttribute('hidden');
			expect(screen.getByTestId('error').textContent?.trim()).not.toBe('');
		});

		it('validates a logical field without a mounted control [fld-178]', async () => {
			const user = userEvent.setup();
			const validate = () => 'Logical field error';
			await render(
				`<div brnField [validate]="validate" #field="brnField">
					<div brnFieldError></div>
				</div>
				<button type="button" (click)="field.validateNow()">validate</button>`,
				{ imports, componentProperties: { validate } },
			);

			await user.click(screen.getByRole('button', { name: 'validate' }));

			expect(screen.getByText('Logical field error')).toBeVisible();
		});

		it('validates the current control value when the `validate` method is called [fld-179]', async () => {
			const user = userEvent.setup();
			const validate = vi.fn((value: unknown) => (value === 'valid' ? null : 'error'));
			await render(
				`<div brnField [validate]="validate" #field="brnField">
					<input brnFieldControl />
					<div brnFieldError data-testid="error"></div>
				</div>
				<button type="button" (click)="field.validateNow()">validate</button>`,
				{ imports, componentProperties: { validate } },
			);
			const control = screen.getByRole('textbox');

			change(control, 'valid');
			await user.click(screen.getByText('validate'));

			expect(validate.mock.lastCall?.[0]).toBe('valid');
			expect(screen.getByTestId('error')).toHaveAttribute('hidden');
		});
	});
});
