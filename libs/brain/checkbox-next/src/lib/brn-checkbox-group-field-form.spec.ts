import { Directive, inject, input, type OnInit, signal, TemplateRef, ViewContainerRef } from '@angular/core';
import { type BrnFieldFormValues, BrnFieldImports, type BrnFormSubmitDetails } from '@spartan-ng/brain/field-next';
import { itemAt, itemsOf } from '@spartan-ng/brain/testing';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { BrnCheckboxImports } from '../index';

@Directive({ selector: '[brnTestPortal]' })
class TestPortal implements OnInit {
	private readonly _template = inject<TemplateRef<unknown>>(TemplateRef);
	private readonly _views = inject(ViewContainerRef);

	public readonly container = input.required<HTMLElement>({ alias: 'brnTestPortal' });

	ngOnInit(): void {
		const view = this._views.createEmbeddedView(this._template);
		view.detectChanges();
		this.container().append(...(view.rootNodes as Node[]));
	}
}

const imports = [...BrnFieldImports, ...BrnCheckboxImports, TestPortal];

type Errors = Record<string, string>;

function box(testId: string): HTMLElement {
	return within(screen.getByTestId(testId)).getByRole('checkbox');
}

function submitSpy() {
	return vi.fn((_details: BrnFormSubmitDetails): void => undefined);
}

function requiredValues(value: unknown): string | null {
	return (value as string[]).length > 0 ? null : 'required';
}

function alwaysInvalid() {
	return vi.fn((_value: unknown, _formValues: BrnFieldFormValues): string | null => 'invalid');
}

function serverErrors() {
	const errors = signal<Errors>({});
	return {
		errors,
		fail: (): void => {
			errors.set({ group: 'server error' });
		},
	};
}

describe('BrnCheckboxGroup in a brnForm, Base UI CheckboxGroup: Form', () => {
	it('is validated as a group upon form submission [cbg-49]', async () => {
		const validateSpy = vi.fn((_value: unknown) => null);

		const { fixture } = await render(
			`<form brnForm>
				<div brnField name="apple" [validate]="validateSpy">
					<div brnCheckboxGroup [defaultValue]="['fuji-apple', 'gala-apple']">
						<div brnFieldItem><brn-checkbox value="fuji-apple" /></div>
						<div brnFieldItem><brn-checkbox value="gala-apple" /></div>
						<div brnFieldItem><brn-checkbox value="granny-smith-apple" /></div>
					</div>
				</div>
				<button type="submit">Submit</button>
			</form>`,
			{ imports, componentProperties: { validateSpy } },
		);
		await fixture.whenStable();

		fireEvent.click(screen.getByRole('button'));
		await fixture.whenStable();
		expect(validateSpy.mock.calls.length).toBe(1);
		expect(itemAt(validateSpy.mock.calls, 0, 'validateSpy.mock.calls')[0]).toEqual(['fuji-apple', 'gala-apple']);
	});

	it('focuses the first checkbox when the field receives an error from Form [cbg-50]', async () => {
		const user = userEvent.setup();
		const server = serverErrors();
		const { fixture } = await render(
			`<form brnForm [errors]="errors()" (submit)="fail()">
				<div brnField name="group" data-testid="field">
					<div brnCheckboxGroup [defaultValue]="['one']">
						<div brnFieldItem><brn-checkbox value="one" /></div>
						<div brnFieldItem><brn-checkbox value="two" /></div>
					</div>
					<div brnFieldError data-testid="error"></div>
				</div>
				<button type="submit">Submit</button>
			</form>`,
			{ imports, componentProperties: server },
		);
		await waitFor(() => expect(screen.getByTestId('error')).toHaveAttribute('hidden'));
		await user.click(screen.getByText('Submit'));
		await fixture.whenStable();

		const [checkbox1] = screen.getAllByRole('checkbox');
		expect(checkbox1).toHaveFocus();
		expect(checkbox1).toHaveAttribute('aria-invalid', 'true');
		expect(screen.getByTestId('error')).not.toHaveAttribute('hidden');
		expect(screen.getByTestId('error')).toHaveTextContent('server error');
	});

	it('focuses the invalid checkbox when a later checkbox in the group fails validation [cbg-51]', async () => {
		const user = userEvent.setup();
		await render(
			`<form brnForm>
				<div brnField name="group">
					<div brnCheckboxGroup [defaultValue]="['one']">
						<div brnFieldItem><brn-checkbox value="one" /></div>
						<div brnFieldItem><brn-checkbox value="two" required /></div>
					</div>
					<div brnFieldError match="valueMissing" data-testid="error">required</div>
				</div>
				<button type="submit">Submit</button>
			</form>`,
			{ imports },
		);

		const checkboxes = screen.getAllByRole('checkbox');

		await user.click(screen.getByText('Submit'));

		expect(screen.getByTestId('error')).not.toHaveAttribute('hidden');
		expect(screen.getByTestId('error')).toHaveTextContent('required');
		expect(checkboxes[1]).toHaveFocus();
	});

	it('ignores required checkboxes associated with a different form [cbg-52]', async () => {
		const user = userEvent.setup();
		const handleSubmit = submitSpy();

		await render(
			`<form id="external-form"></form>
			<form brnForm (formSubmit)="handleSubmit($event)">
				<div brnField name="group">
					<div brnCheckboxGroup [defaultValue]="[]">
						<brn-checkbox value="external" form="external-form" required />
						<brn-checkbox value="current" />
					</div>
				</div>
				<button type="submit">Submit</button>
			</form>`,
			{ imports, componentProperties: { handleSubmit } },
		);

		await user.click(screen.getByText('Submit'));

		expect(handleSubmit).toHaveBeenCalledOnce();
	});

	it('stops validating a checkbox after it changes form owner [cbg-53]', async () => {
		const user = userEvent.setup();
		const handleSubmit = submitSpy();

		await render(
			`<form id="external-form"></form>
			<form brnForm (formSubmit)="handleSubmit($event)">
				<div brnField name="group">
					<div brnCheckboxGroup [defaultValue]="[]">
						<brn-checkbox value="checkbox" [form]="external() ? 'external-form' : null" required />
					</div>
				</div>
				<button type="button" (click)="external.set(true)">Move</button>
				<button type="submit">Submit</button>
			</form>`,
			{ imports, componentProperties: { handleSubmit, external: signal(false) } },
		);

		await user.click(screen.getByText('Submit'));
		expect(handleSubmit).not.toHaveBeenCalled();

		await user.click(screen.getByText('Move'));
		await user.click(screen.getByText('Submit'));

		expect(handleSubmit).toHaveBeenCalledOnce();
	});

	it('ignores a checkbox portaled into another form without a form attribute [cbg-55]', async () => {
		const user = userEvent.setup();
		const handleSubmit = submitSpy();
		const externalForm = document.createElement('form');
		document.body.append(externalForm);
		try {
			const { fixture } = await render(
				`<form brnForm (formSubmit)="handleSubmit($event)">
					<div brnField name="group">
						<div brnCheckboxGroup [defaultValue]="[]">
							<ng-template [brnTestPortal]="externalForm"><brn-checkbox value="external" required /></ng-template>
						</div>
					</div>
					<button type="submit">Submit</button>
				</form>`,
				{ imports, componentProperties: { handleSubmit, externalForm } },
			);
			await fixture.whenStable();
			expect(within(externalForm).getByRole('checkbox')).toHaveAttribute('aria-required', 'true');

			await user.click(screen.getByText('Submit'));

			expect(handleSubmit).toHaveBeenCalledOnce();
		} finally {
			externalForm.remove();
		}
	});

	it('unblocks submission after every checkbox in the group unmounts [cbg-58]', async () => {
		const user = userEvent.setup();
		const handleSubmit = submitSpy();

		await render(
			`<form brnForm (formSubmit)="handleSubmit($event)">
				<div brnField name="group">
					<div brnCheckboxGroup [defaultValue]="[]">
						@if (mounted()) {
							<brn-checkbox value="one" required />
						}
					</div>
				</div>
				<button type="button" (click)="mounted.set(false)">Remove</button>
				<button type="submit">Submit</button>
			</form>`,
			{ imports, componentProperties: { handleSubmit, mounted: signal(true) } },
		);

		await user.click(screen.getByText('Submit'));
		expect(handleSubmit).not.toHaveBeenCalled();

		await user.click(screen.getByText('Remove'));
		await user.click(screen.getByText('Submit'));

		expect(handleSubmit).toHaveBeenCalledOnce();
	});

	it('still runs custom validation after every checkbox in the group unmounts [cbg-59]', async () => {
		const user = userEvent.setup();
		const handleSubmit = submitSpy();
		const validate = vi.fn(requiredValues);

		await render(
			`<form brnForm (formSubmit)="handleSubmit($event)">
				<div brnField name="group" [validate]="validate">
					<div brnCheckboxGroup [defaultValue]="[]">
						@if (mounted()) {
							<brn-checkbox value="one" />
						}
					</div>
				</div>
				<button type="button" (click)="mounted.set(false)">Remove</button>
				<button type="submit">Submit</button>
			</form>`,
			{ imports, componentProperties: { handleSubmit, validate, mounted: signal(true) } },
		);

		await user.click(screen.getByText('Remove'));

		validate.mockClear();
		await user.click(screen.getByText('Submit'));

		expect(validate).toHaveBeenCalled();
		expect(handleSubmit).not.toHaveBeenCalled();
	});

	it('clears a custom error when an inputless group becomes valid after submission [cbg-60]', async () => {
		const user = userEvent.setup();
		const handleSubmit = submitSpy();
		const validate = vi.fn(requiredValues);

		await render(
			`<form brnForm (formSubmit)="handleSubmit($event)">
				<div brnField name="group" [validate]="validate">
					<div brnCheckboxGroup [value]="value()">
						@if (mounted()) {
							<brn-checkbox value="one" />
						}
					</div>
					<div brnFieldError data-testid="error"></div>
				</div>
				<button type="button" (click)="mounted.set(false)">Remove</button>
				<button type="button" (click)="value.set(['one'])">Select</button>
				<button type="submit">Submit</button>
			</form>`,
			{
				imports,
				componentProperties: {
					handleSubmit,
					validate,
					mounted: signal(true),
					value: signal<readonly string[]>([]),
				},
			},
		);
		const error = screen.getByTestId('error');

		await user.click(screen.getByText('Submit'));
		expect(error).not.toHaveAttribute('hidden');
		expect(error).toHaveTextContent('required');

		await user.click(screen.getByText('Remove'));
		await user.click(screen.getByText('Select'));

		await waitFor(() => expect(error).toHaveAttribute('hidden'));

		await user.click(screen.getByText('Submit'));
		expect(handleSubmit).toHaveBeenCalledOnce();
	});

	it('validates an inputless controlled group on change with validationMode=onChange [cbg-63]', async () => {
		const user = userEvent.setup();
		const validate = vi.fn((_value: unknown, _formValues: BrnFieldFormValues): string | null => null);

		await render(
			`<div brnField name="group" validationMode="onChange" [validate]="validate">
				<div brnCheckboxGroup [value]="value()"></div>
				<button type="button" (click)="value.set(['one'])">Select</button>
			</div>`,
			{ imports, componentProperties: { validate, value: signal<readonly string[]>([]) } },
		);
		validate.mockClear();

		await user.click(screen.getByText('Select'));

		expect(validate).toHaveBeenCalledExactlyOnceWith(['one'], { group: ['one'] });
	});

	it('validates an initially empty group through the imperative action [cbg-64]', async () => {
		const user = userEvent.setup();
		const validate = alwaysInvalid();

		await render(
			`<div brnField #field="brnField" name="group" [validate]="validate">
				<div brnCheckboxGroup [defaultValue]="[]"></div>
				<button type="button" (click)="field.validateNow()">Validate</button>
			</div>`,
			{ imports, componentProperties: { validate } },
		);
		validate.mockClear();

		await user.click(screen.getByText('Validate'));

		expect(validate).toHaveBeenCalledExactlyOnceWith([], { group: [] });
	});

	it('skips a disabled representative checkbox on a later focus attempt [cbg-65]', async () => {
		const user = userEvent.setup();
		const server = serverErrors();
		const { fixture } = await render(
			`<form brnForm [errors]="errors()" (submit)="fail()">
				<div brnField name="group">
					<div brnCheckboxGroup [defaultValue]="[]">
						<brn-checkbox value="one" data-testid="first" [disabled]="firstDisabled()" />
						<brn-checkbox value="two" data-testid="second" />
					</div>
					<div brnFieldError></div>
				</div>
				<button type="button" (click)="firstDisabled.set(true)">Disable first</button>
				<button type="submit">Submit</button>
			</form>`,
			{ imports, componentProperties: { ...server, firstDisabled: signal(false) } },
		);

		await user.click(screen.getByText('Submit'));
		await fixture.whenStable();
		expect(box('first')).toHaveFocus();

		await user.click(screen.getByText('Disable first'));
		await user.click(screen.getByText('Submit'));
		await fixture.whenStable();

		expect(box('second')).toHaveFocus();
	});

	it('focuses a later invalid field when an inputless group is invalid without a control [cbg-67]', async () => {
		const user = userEvent.setup();
		await render(
			`<form brnForm>
				<div brnField name="group" [validate]="validate">
					<div brnCheckboxGroup [value]="[]"></div>
				</div>
				<div brnField name="email">
					<input brnFieldControl required data-testid="email" />
				</div>
				<button type="submit">Submit</button>
			</form>`,
			{ imports, componentProperties: { validate: () => 'Invalid group' } },
		);

		await user.click(screen.getByText('Submit'));

		expect(screen.getByTestId('email')).toHaveFocus();
	});

	it('focuses a later invalid field when every checkbox in an invalid group is disabled [cbg-68]', async () => {
		const user = userEvent.setup();
		await render(
			`<form brnForm>
				<div brnField name="group" [validate]="validate">
					<div brnCheckboxGroup [defaultValue]="[]">
						<brn-checkbox value="one" disabled />
					</div>
				</div>
				<div brnField name="email">
					<input brnFieldControl required data-testid="email" />
				</div>
				<button type="submit">Submit</button>
			</form>`,
			{ imports, componentProperties: { validate: () => 'Invalid group' } },
		);

		await user.click(screen.getByText('Submit'));

		expect(screen.getByTestId('email')).toHaveFocus();
	});

	it('appends the id attribute of the error to aria-describedby of individual checkboxes [cbg-70]', async () => {
		const { fixture } = await render(
			`<form brnForm [errors]="errors">
				<div brnField name="group">
					<div brnCheckboxGroup [defaultValue]="['one']">
						<div brnFieldItem>
							<brn-checkbox value="one" />
							<p brnFieldDescription>Description</p>
						</div>
						<div brnFieldItem><brn-checkbox value="two" /></div>
					</div>
					<div brnFieldError data-testid="error"></div>
				</div>
				<button type="submit">Submit</button>
			</form>`,
			{ imports, componentProperties: { errors: { group: 'error' } } },
		);
		await fixture.whenStable();
		const error = screen.getByTestId('error');
		expect(error).not.toHaveAttribute('hidden');
		expect(error.id).not.toBe('');

		const [checkbox1] = itemsOf(screen.getAllByRole('checkbox'), 1, 'screen.getAllByRole("checkbox")');
		const describedBy = (checkbox1.getAttribute('aria-describedby') ?? '').split(' ');
		expect(describedBy).toContain(error.id);
		expect(screen.getByText('Description').id).not.toBe('');
		expect(describedBy).toContain(screen.getByText('Description').id);
	});

	it('validates and focuses required portaled checkboxes within the form [cbg-54]', async () => {
		const user = userEvent.setup();
		const handleSubmit = submitSpy();
		const container = document.createElement('div');
		try {
			const { fixture } = await render(
				`<form brnForm (formSubmit)="handleSubmit($event)" data-testid="form">
					<div brnField name="group">
						<div brnCheckboxGroup [defaultValue]="[]">
							<ng-template [brnTestPortal]="container"><brn-checkbox value="portaled" required /></ng-template>
							<brn-checkbox value="current" />
						</div>
					</div>
					<div data-testid="portal-slot"></div>
					<button type="submit">Submit</button>
				</form>`,
				{ imports, componentProperties: { handleSubmit, container } },
			);
			screen.getByTestId('portal-slot').append(container);
			await fixture.whenStable();
			const portaled = within(container).getByRole('checkbox');

			await user.click(screen.getByText('Submit'));

			expect(handleSubmit).not.toHaveBeenCalled();
			expect(portaled).toHaveFocus();

			await user.click(portaled);
			await user.click(screen.getByText('Submit'));

			expect(handleSubmit).toHaveBeenCalledOnce();
		} finally {
			container.remove();
		}
	});

	it('skips a checkbox disabled by a fieldset when focusing Form errors [cbg-56]', async () => {
		const user = userEvent.setup();
		const server = serverErrors();
		const { fixture } = await render(
			`<form brnForm [errors]="errors()" (submit)="fail()">
				<div brnField name="group">
					<div brnCheckboxGroup [defaultValue]="[]">
						<fieldset disabled>
							<brn-checkbox value="disabled" data-testid="disabled" />
						</fieldset>
						<brn-checkbox value="enabled" data-testid="enabled" />
					</div>
					<div brnFieldError></div>
				</div>
				<button type="submit">Submit</button>
			</form>`,
			{ imports, componentProperties: server },
		);

		await user.click(screen.getByText('Submit'));
		await fixture.whenStable();

		expect(box('enabled')).toHaveFocus();
		expect(within(screen.getByTestId('disabled')).getByRole('checkbox')).not.toHaveFocus();
	});

	it('focuses a remaining checkbox when Form errors unmount the first checkbox [cbg-57]', async () => {
		const user = userEvent.setup();
		const errors = signal<Errors>({});
		const showFirst = signal(true);
		const fail = (): void => {
			showFirst.set(false);
			errors.set({ group: 'server error' });
		};
		const { fixture } = await render(
			`<form brnForm [errors]="errors()" (submit)="fail()">
				<div brnField name="group">
					<div brnCheckboxGroup [defaultValue]="[]">
						@if (showFirst()) {
							<brn-checkbox value="one" data-testid="first" />
						}
						<brn-checkbox value="two" data-testid="second" />
					</div>
					<div brnFieldError></div>
				</div>
				<button type="submit">Submit</button>
			</form>`,
			{ imports, componentProperties: { errors, showFirst, fail } },
		);

		await user.click(screen.getByText('Submit'));
		await fixture.whenStable();

		expect(screen.queryByTestId('first')).toBe(null);
		expect(box('second')).toHaveFocus();
	});

	it.each(['onSubmit', 'onBlur'] as const)(
		'does not validate on change with validationMode=%s after the final checkbox unmounts [cbg-61]',
		async (validationMode) => {
			const user = userEvent.setup();
			const validate = alwaysInvalid();

			await render(
				`<form brnForm>
					<div brnField name="group" [validationMode]="validationMode" [validate]="validate">
						<div brnCheckboxGroup [value]="value()">
							@if (mounted()) {
								<brn-checkbox value="one" />
							}
						</div>
					</div>
					<button type="button" (click)="mounted.set(false)">Remove</button>
					<button type="button" (click)="value.set(['one'])">Select</button>
					<button type="submit">Submit</button>
				</form>`,
				{
					imports,
					componentProperties: {
						validationMode,
						validate,
						mounted: signal(true),
						value: signal<readonly string[]>([]),
					},
				},
			);

			await user.click(screen.getByText('Remove'));
			validate.mockClear();
			await user.click(screen.getByText('Select'));

			expect(validate).not.toHaveBeenCalled();

			await user.click(screen.getByText('Submit'));

			expect(validate).toHaveBeenCalledExactlyOnceWith(['one'], { group: [] });
		},
	);

	it.each(['onSubmit', 'onBlur'] as const)(
		'respects validationMode=%s when a controlled group starts without inputs [cbg-62]',
		async (validationMode) => {
			const user = userEvent.setup();
			const validate = alwaysInvalid();

			await render(
				`<form brnForm>
					<div brnField name="group" [validationMode]="validationMode" [validate]="validate">
						<div brnCheckboxGroup [value]="value()"></div>
					</div>
					<button type="button" (click)="value.set(['one'])">Select one</button>
					<button type="button" (click)="value.set(['two'])">Select two</button>
					<button type="submit">Submit</button>
				</form>`,
				{ imports, componentProperties: { validationMode, validate, value: signal<readonly string[]>([]) } },
			);

			validate.mockClear();
			await user.click(screen.getByText('Select one'));

			expect(validate).not.toHaveBeenCalled();

			await user.click(screen.getByText('Submit'));

			expect(validate).toHaveBeenCalledExactlyOnceWith(['one'], { group: [] });

			await user.click(screen.getByText('Select two'));

			expect(validate).toHaveBeenCalledTimes(validationMode === 'onSubmit' ? 2 : 1);
		},
	);

	it('focuses the first child checkbox instead of a parent checkbox for Form errors [cbg-66]', async () => {
		const user = userEvent.setup();
		const server = serverErrors();
		const { fixture } = await render(
			`<form brnForm [errors]="errors()" (submit)="fail()">
				<div brnField name="group">
					<div brnCheckboxGroup [defaultValue]="[]" [allValues]="['one', 'two']">
						<brn-checkbox parent data-testid="parent" />
						<brn-checkbox value="one" data-testid="first" />
						<brn-checkbox value="two" />
					</div>
					<div brnFieldError></div>
				</div>
				<button type="submit">Submit</button>
			</form>`,
			{ imports, componentProperties: server },
		);

		await user.click(screen.getByText('Submit'));
		await fixture.whenStable();

		expect(box('first')).toHaveFocus();
		expect(box('parent')).not.toHaveFocus();
	});
});
