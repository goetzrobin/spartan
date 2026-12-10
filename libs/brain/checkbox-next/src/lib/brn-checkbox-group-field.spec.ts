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

function box(testId: string): HTMLElement {
	return within(screen.getByTestId(testId)).getByRole('checkbox');
}

function boxes(): HTMLElement[] {
	return screen.getAllByRole('checkbox');
}

function submitSpy() {
	return vi.fn((_details: BrnFormSubmitDetails): void => undefined);
}

function lastValues(spy: ReturnType<typeof submitSpy>): BrnFieldFormValues | undefined {
	return spy.mock.lastCall?.[0].values;
}

function valuesValidator() {
	return vi.fn((_value: unknown, _formValues: BrnFieldFormValues): string | null => null);
}

function pickTwo(value: unknown): string | null {
	return (value as string[]).length < 2 ? 'pick two' : null;
}

function errorWithOne(value: unknown): string | null {
	return (value as string[]).includes('one') ? 'error' : null;
}

function portalContainer(): HTMLElement {
	const container = document.createElement('div');
	document.body.append(container);
	return container;
}

describe('BrnCheckboxGroup in the field parts, Base UI CheckboxGroup', () => {
	describe('Field', () => {
		it('keeps a required error while another required checkbox in the group is unchecked [cbg-17]', async () => {
			const user = userEvent.setup();
			await render(
				`<form brnForm>
					<div brnField name="protocols">
						<div brnCheckboxGroup [defaultValue]="[]">
							<div brnFieldItem><brn-checkbox value="http" required /></div>
							<div brnFieldItem><brn-checkbox value="https" required /></div>
						</div>
						<div brnFieldError match="valueMissing" data-testid="error">required</div>
					</div>
					<button type="submit">submit</button>
				</form>`,
				{ imports },
			);

			const checkboxes = boxes();
			const error = screen.getByTestId('error');

			await user.click(screen.getByText('submit'));
			expect(error).not.toHaveAttribute('hidden');
			expect(error).toHaveTextContent('required');

			await user.click(itemAt(checkboxes, 1, 'checkboxes'));
			await user.click(screen.getByText('submit'));
			expect(error).not.toHaveAttribute('hidden');
			expect(error).toHaveTextContent('required');

			await user.click(itemAt(checkboxes, 0, 'checkboxes'));
			await user.click(screen.getByText('submit'));
			await waitFor(() => expect(error).toHaveAttribute('hidden'));
		});

		it('ignores a disabled required checkbox when validating the group [cbg-18]', async () => {
			const user = userEvent.setup();
			await render(
				`<form brnForm>
					<div brnField name="protocols">
						<div brnCheckboxGroup [defaultValue]="[]">
							<div brnFieldItem><brn-checkbox value="https" data-testid="cb-enabled" required /></div>
							<div brnFieldItem><brn-checkbox value="http" data-testid="cb-disabled" required disabled /></div>
						</div>
						<div brnFieldError match="valueMissing" data-testid="error">required</div>
					</div>
					<button type="submit">submit</button>
				</form>`,
				{ imports },
			);
			const error = screen.getByTestId('error');

			await user.click(screen.getByText('submit'));
			expect(error).not.toHaveAttribute('hidden');
			expect(error).toHaveTextContent('required');

			await user.click(box('cb-enabled'));
			await user.click(screen.getByText('submit'));
			await waitFor(() => expect(error).toHaveAttribute('hidden'));
		});

		it('keeps validating the remaining required checkbox after a checked sibling unmounts [cbg-19]', async () => {
			const user = userEvent.setup();
			await render(
				`<form brnForm>
					<div brnField name="protocols">
						<div brnCheckboxGroup [defaultValue]="[]">
							<div brnFieldItem><brn-checkbox value="http" data-testid="checkbox-http" required /></div>
							@if (showHttps()) {
								<div brnFieldItem><brn-checkbox value="https" data-testid="checkbox-https" required /></div>
							}
						</div>
						<div brnFieldError match="valueMissing" data-testid="error">required</div>
					</div>
					<button type="button" (click)="showHttps.set(false)">remove</button>
					<button type="submit">submit</button>
				</form>`,
				{ imports, componentProperties: { showHttps: signal(true) } },
			);
			const error = screen.getByTestId('error');

			await user.click(screen.getByText('submit'));
			expect(error).not.toHaveAttribute('hidden');
			expect(error).toHaveTextContent('required');

			await user.click(box('checkbox-https'));
			await user.click(screen.getByText('remove'));
			await user.click(screen.getByText('submit'));
			expect(error).not.toHaveAttribute('hidden');
			expect(error).toHaveTextContent('required');

			await user.click(box('checkbox-http'));
			await user.click(screen.getByText('submit'));
			await waitFor(() => expect(error).toHaveAttribute('hidden'));
		});

		it('validationMode=onChange keeps the error until every required checkbox is ticked [cbg-20]', async () => {
			const user = userEvent.setup();
			await render(
				`<div brnField name="protocols" validationMode="onChange">
					<div brnCheckboxGroup [defaultValue]="[]">
						<div brnFieldItem><brn-checkbox value="http" data-testid="cb-http" required /></div>
						<div brnFieldItem><brn-checkbox value="https" data-testid="cb-https" required /></div>
					</div>
					<div brnFieldError match="valueMissing" data-testid="error">required</div>
				</div>`,
				{ imports },
			);
			const error = screen.getByTestId('error');

			await waitFor(() => expect(error).toHaveAttribute('hidden'));

			await user.click(box('cb-https'));
			expect(error).not.toHaveAttribute('hidden');
			expect(error).toHaveTextContent('required');

			await user.click(box('cb-http'));
			await waitFor(() => expect(error).toHaveAttribute('hidden'));
		});

		it('validationMode=onBlur keeps the error until every required checkbox is ticked [cbg-21]', async () => {
			const user = userEvent.setup();
			const { fixture } = await render(
				`<div brnField name="protocols" validationMode="onBlur">
					<div brnCheckboxGroup [defaultValue]="[]">
						<div brnFieldItem><brn-checkbox value="http" data-testid="cb-http" required /></div>
						<div brnFieldItem><brn-checkbox value="https" data-testid="cb-https" required /></div>
					</div>
					<div brnFieldError match="valueMissing" data-testid="error">required</div>
				</div>`,
				{ imports },
			);
			const error = screen.getByTestId('error');

			await user.click(box('cb-https'));
			await waitFor(() => expect(error).toHaveAttribute('hidden'));

			box('cb-https').blur();
			await fixture.whenStable();
			expect(error).not.toHaveAttribute('hidden');
			expect(error).toHaveTextContent('required');

			await user.click(box('cb-http'));
			await waitFor(() => expect(error).toHaveAttribute('hidden'));
		});

		it('does not leave a stale custom error when toggling checkboxes in a group [cbg-22]', async () => {
			const validateSpy = vi.fn(pickTwo);
			const { fixture } = await render(
				`<div brnField name="protocols" validationMode="onChange" [validate]="validateSpy">
					<div brnCheckboxGroup [defaultValue]="[]">
						<div brnFieldItem><brn-checkbox value="http" data-testid="cb-http" /></div>
						<div brnFieldItem><brn-checkbox value="https" data-testid="cb-https" /></div>
					</div>
				</div>`,
				{ imports, componentProperties: { validateSpy } },
			);

			const http = box('cb-http');
			const https = box('cb-https');

			fireEvent.click(http);
			await fixture.whenStable();
			expect(http).toHaveAttribute('aria-invalid', 'true');

			fireEvent.click(https);
			await fixture.whenStable();
			expect(http).not.toHaveAttribute('aria-invalid');
			expect(https).not.toHaveAttribute('aria-invalid');

			fireEvent.click(http);
			await fixture.whenStable();
			expect(https).toHaveAttribute('aria-invalid', 'true');
		});

		it('clears custom validity from disabled registered inputs when the group becomes valid [cbg-23]', async () => {
			const user = userEvent.setup();
			await render(
				`<div brnField name="protocols" validationMode="onChange" [validate]="validate">
					<div brnCheckboxGroup [value]="value()" (valueChange)="value.set($event)">
						<div brnFieldItem><brn-checkbox value="http" data-testid="cb-http" [disabled]="disabled()" /></div>
						<div brnFieldItem><brn-checkbox value="https" data-testid="cb-https" /></div>
					</div>
					<button type="button" (click)="disabled.set(true)">disable</button>
				</div>`,
				{
					imports,
					componentProperties: {
						validate: pickTwo,
						disabled: signal(false),
						value: signal<readonly string[]>([]),
					},
				},
			);

			await user.click(box('cb-http'));

			const httpInput = document.querySelector<HTMLInputElement>('input[type="checkbox"][value="http"]');
			expect(httpInput?.validity.customError).toBe(true);

			await user.click(screen.getByText('disable'));
			await user.click(box('cb-https'));

			expect(httpInput?.validity.customError).toBe(false);
		});

		it('prop: validationMode=onSubmit [cbg-24]', async () => {
			const user = userEvent.setup();
			const validateSpy = vi.fn((value: unknown) => {
				const v = value as string[];
				if (v.length === 0) return 'custom error 1';
				if (v.length < 2) return 'custom error 2';
				if (v.includes('two')) return 'custom error 3';
				return null;
			});
			await render(
				`<form brnForm>
					<div brnField [validate]="validateSpy" name="test">
						<div brnCheckboxGroup [defaultValue]="[]">
							<div brnFieldItem><brn-checkbox value="one" /></div>
							<div brnFieldItem><brn-checkbox value="two" /></div>
							<div brnFieldItem><brn-checkbox value="three" /></div>
						</div>
					</div>
					<button type="submit">submit</button>
				</form>`,
				{ imports, componentProperties: { validateSpy } },
			);

			const checkboxes = boxes();
			const [checkbox1, checkbox2, checkbox3] = itemsOf(checkboxes, 3, 'checkboxes');
			for (const checkbox of checkboxes) expect(checkbox).not.toHaveAttribute('aria-invalid');

			await user.click(checkbox2);
			for (const checkbox of checkboxes) expect(checkbox).not.toHaveAttribute('aria-invalid');

			await user.click(screen.getByText('submit'));
			for (const checkbox of checkboxes) expect(checkbox).toHaveAttribute('aria-invalid');

			await user.click(checkbox1);
			expect(validateSpy.mock.lastCall?.[0]).toEqual(['two', 'one']);
			for (const checkbox of checkboxes) expect(checkbox).toHaveAttribute('aria-invalid');
			await user.click(checkbox2);
			await user.click(checkbox3);
			expect(validateSpy.mock.lastCall?.[0]).toEqual(['one', 'three']);
			for (const checkbox of checkboxes) expect(checkbox).not.toHaveAttribute('aria-invalid');
		});

		it('prop: validationMode=onChange [cbg-25]', async () => {
			const validateSpy = vi.fn(errorWithOne);
			const { fixture } = await render(
				`<div brnField validationMode="onChange" [validate]="validateSpy" name="apple">
					<div brnCheckboxGroup [defaultValue]="['one']">
						<div brnFieldItem><brn-checkbox value="one" /></div>
						<div brnFieldItem><brn-checkbox value="two" /></div>
						<div brnFieldItem><brn-checkbox value="three" /></div>
					</div>
				</div>`,
				{ imports, componentProperties: { validateSpy } },
			);

			const checkboxes = boxes();
			const [checkbox1, checkbox2, checkbox3] = itemsOf(checkboxes, 3, 'checkboxes');

			for (const checkbox of checkboxes) expect(checkbox).not.toHaveAttribute('aria-invalid');

			fireEvent.click(checkbox1);
			await fixture.whenStable();
			for (const checkbox of checkboxes) expect(checkbox).not.toHaveAttribute('aria-invalid');
			expect(validateSpy.mock.calls.length).toBe(1);
			expect(validateSpy.mock.lastCall?.[0]).toEqual([]);

			fireEvent.click(checkbox2);
			await fixture.whenStable();
			for (const checkbox of checkboxes) expect(checkbox).not.toHaveAttribute('aria-invalid');
			expect(validateSpy.mock.calls.length).toBe(2);
			expect(validateSpy.mock.lastCall?.[0]).toEqual(['two']);

			fireEvent.click(checkbox1);
			await fixture.whenStable();
			for (const checkbox of checkboxes) expect(checkbox).toHaveAttribute('aria-invalid', 'true');
			expect(validateSpy.mock.calls.length).toBe(3);
			expect(validateSpy.mock.lastCall?.[0]).toEqual(['two', 'one']);

			fireEvent.click(checkbox3);
			await fixture.whenStable();
			for (const checkbox of checkboxes) expect(checkbox).toHaveAttribute('aria-invalid', 'true');
		});

		it('validates with the group value when toggling the parent checkbox [cbg-26]', async () => {
			const user = userEvent.setup();
			const validateSpy = vi.fn((_value: unknown) => null);

			await render(
				`<div brnField validationMode="onChange" [validate]="validateSpy" name="fruits">
					<div brnCheckboxGroup [allValues]="['apple', 'orange']">
						<brn-checkbox parent data-testid="parent" />
						<brn-checkbox value="apple" />
						<brn-checkbox value="orange" />
					</div>
				</div>`,
				{ imports, componentProperties: { validateSpy } },
			);

			const parent = box('parent');

			await user.click(parent);
			expect(validateSpy).toHaveBeenCalledTimes(1);
			expect(validateSpy.mock.lastCall?.[0]).toEqual(['apple', 'orange']);

			await user.click(parent);
			expect(validateSpy).toHaveBeenCalledTimes(2);
			expect(validateSpy.mock.lastCall?.[0]).toEqual([]);
		});

		it('revalidates when the controlled value changes externally [cbg-27]', async () => {
			const validateSpy = vi.fn(errorWithOne);
			const { fixture } = await render(
				`<div brnField validationMode="onChange" [validate]="validateSpy" name="apple">
					<div brnCheckboxGroup [value]="selected()">
						<div brnFieldItem><brn-checkbox value="one" /></div>
						<div brnFieldItem><brn-checkbox value="two" /></div>
					</div>
				</div>
				<button type="button" (click)="selected.set(['one'])">Select externally</button>`,
				{ imports, componentProperties: { validateSpy, selected: signal<readonly string[]>([]) } },
			);
			await fixture.whenStable();

			const checkboxes = boxes();
			const toggle = screen.getByText('Select externally');

			for (const checkbox of checkboxes) expect(checkbox).not.toHaveAttribute('aria-invalid');
			const initialCallCount = validateSpy.mock.calls.length;

			fireEvent.click(toggle);
			await fixture.whenStable();

			expect(validateSpy.mock.calls.length).toBe(initialCallCount + 1);
			expect(validateSpy.mock.lastCall?.[0]).toEqual(['one']);
			for (const checkbox of checkboxes) expect(checkbox).toHaveAttribute('aria-invalid', 'true');
		});

		it('prop: validationMode=onBlur [cbg-28]', async () => {
			const validateSpy = vi.fn(errorWithOne);
			const { fixture } = await render(
				`<div brnField validationMode="onBlur" [validate]="validateSpy" name="apple">
					<div brnCheckboxGroup [defaultValue]="['one']">
						<div brnFieldItem><brn-checkbox value="one" /></div>
						<div brnFieldItem><brn-checkbox value="two" /></div>
						<div brnFieldItem><brn-checkbox value="three" /></div>
					</div>
					<div brnFieldError data-testid="error"></div>
				</div>`,
				{ imports, componentProperties: { validateSpy } },
			);

			const checkboxes = boxes();
			const [checkbox1, , checkbox3] = itemsOf(checkboxes, 3, 'checkboxes');

			for (const checkbox of checkboxes) expect(checkbox).not.toHaveAttribute('aria-invalid');

			checkbox1.focus();
			fireEvent.click(checkbox1);
			await fixture.whenStable();
			expect(validateSpy.mock.calls.length).toBe(0);
			checkbox1.blur();
			await fixture.whenStable();
			expect(validateSpy.mock.calls.length).toBe(1);
			expect(validateSpy.mock.lastCall?.[0]).toEqual([]);

			for (const checkbox of checkboxes) expect(checkbox).not.toHaveAttribute('aria-invalid');

			checkbox3.focus();
			fireEvent.click(checkbox3);
			await fixture.whenStable();
			expect(validateSpy.mock.calls.length).toBe(1);
			checkbox3.blur();
			await fixture.whenStable();
			expect(validateSpy.mock.calls.length).toBe(2);
			expect(validateSpy.mock.lastCall?.[0]).toEqual(['three']);

			for (const checkbox of checkboxes) expect(checkbox).not.toHaveAttribute('aria-invalid');

			checkbox1.focus();
			fireEvent.click(checkbox1);
			await fixture.whenStable();
			expect(validateSpy.mock.calls.length).toBe(2);
			checkbox1.blur();
			await fixture.whenStable();
			expect(validateSpy.mock.calls.length).toBe(3);
			expect(validateSpy.mock.lastCall?.[0]).toEqual(['three', 'one']);

			for (const checkbox of checkboxes) expect(checkbox).toHaveAttribute('aria-invalid', 'true');
		});
	});

	describe('Field.Label', () => {
		it('labels the group rather than pointing Field.Label at one checkbox inside it [cbg-32]', async () => {
			const { fixture } = await render(
				`<div brnField name="apples">
					<label brnFieldLabel>Apples</label>
					<div brnCheckboxGroup [allValues]="['fuji', 'gala']">
						<brn-checkbox parent />
						<brn-checkbox value="fuji" />
						<brn-checkbox value="gala" />
					</div>
				</div>`,
				{ imports },
			);
			await fixture.whenStable();

			const label = screen.getByText('Apples');
			expect(label).not.toHaveAttribute('for');
			expect(label.id).not.toBe('');
			expect(screen.getByRole('group')).toHaveAttribute('aria-labelledby', label.id);
		});

		it('explicit association [cbg-37]', async () => {
			const changeSpy = vi.fn();

			const { fixture } = await render(
				`<div brnField name="apple">
					<div brnCheckboxGroup [defaultValue]="['fuji-apple', 'gala-apple']">
						<div brnFieldItem>
							<brn-checkbox value="fuji-apple" />
							<label brnFieldLabel data-testid="label">Fuji</label>
							<p brnFieldDescription data-testid="description">
								A fuji apple is the round, edible fruit of an apple tree
							</p>
						</div>
						<div brnFieldItem>
							<brn-checkbox value="gala-apple" (checkedChange)="changeSpy($event)" />
							<label brnFieldLabel data-testid="label">Gala</label>
							<p brnFieldDescription data-testid="description">
								A gala apple is the round, edible fruit of an apple tree
							</p>
						</div>
					</div>
				</div>`,
				{ imports, componentProperties: { changeSpy } },
			);
			await fixture.whenStable();

			const checkboxes = boxes();
			const labels = screen.getAllByTestId('label');
			const descriptions = screen.getAllByTestId('description');
			expect(checkboxes).toHaveLength(2);

			checkboxes.forEach((checkbox, index) => {
				const label = itemAt(labels, index, 'labels');
				const description = itemAt(descriptions, index, 'descriptions');

				expect(label.getAttribute('for')).not.toBe(null);
				expect(label.getAttribute('for')).toBe(checkbox.getAttribute('id'));
				expect(label.getAttribute('id')).not.toBe(null);
				expect(label.getAttribute('id')).toBe(checkbox.getAttribute('aria-labelledby'));
				expect(description.getAttribute('id')).not.toBe(null);
				expect(description.getAttribute('id')).toBe(checkbox.getAttribute('aria-describedby'));
			});

			fireEvent.click(screen.getByText('Gala'));
			await fixture.whenStable();
			expect(changeSpy.mock.calls.length).toBe(1);
		});
	});

	describe('Form values', () => {
		it('preserves the logical field-name value when Checkbox.Root has no value prop [cbg-41]', async () => {
			const handleSubmit = submitSpy();

			const { fixture } = await render(
				`<form brnForm (formSubmit)="handleSubmit($event)">
					<div brnField name="fruits">
						<div brnCheckboxGroup [defaultValue]="['fruits']">
							<brn-checkbox />
						</div>
					</div>
					<button type="submit">Submit</button>
				</form>`,
				{ imports, componentProperties: { handleSubmit } },
			);
			await fixture.whenStable();

			fireEvent.click(screen.getByText('Submit'));
			await fixture.whenStable();

			expect(lastValues(handleSubmit)).toEqual({ fruits: ['fruits'] });
		});

		it('includes a context-portaled checkbox without native form association [cbg-44]', async () => {
			const handleSubmit = submitSpy();
			const container = portalContainer();
			try {
				const { fixture } = await render(
					`<form brnForm (formSubmit)="handleSubmit($event)">
						<div brnField name="fruits">
							<div brnCheckboxGroup [defaultValue]="['apple']">
								<ng-template [brnTestPortal]="container"><brn-checkbox value="apple" /></ng-template>
							</div>
						</div>
						<button type="submit">Submit</button>
					</form>`,
					{ imports, componentProperties: { handleSubmit, container } },
				);
				await fixture.whenStable();
				expect(within(container).getByRole('checkbox')).toHaveAttribute('aria-checked', 'true');

				fireEvent.click(screen.getByText('Submit'));
				await fixture.whenStable();

				expect(lastValues(handleSubmit)).toEqual({ fruits: ['apple'] });
			} finally {
				container.remove();
			}
		});

		it('includes a portaled checkbox explicitly associated with the Form [cbg-46]', async () => {
			const handleSubmit = submitSpy();
			const container = portalContainer();
			try {
				const { fixture } = await render(
					`<form brnForm id="current-form" (formSubmit)="handleSubmit($event)">
						<div brnField name="fruits">
							<div brnCheckboxGroup [defaultValue]="['apple']">
								<ng-template [brnTestPortal]="container">
									<brn-checkbox value="apple" form="current-form" />
								</ng-template>
							</div>
						</div>
						<button type="submit">Submit</button>
					</form>`,
					{ imports, componentProperties: { handleSubmit, container } },
				);
				await fixture.whenStable();
				expect(within(container).getByRole('checkbox')).toHaveAttribute('aria-checked', 'true');

				fireEvent.click(screen.getByText('Submit'));
				await fixture.whenStable();

				expect(lastValues(handleSubmit)).toEqual({ fruits: ['apple'] });
			} finally {
				container.remove();
			}
		});

		it('projects selected enabled checkboxes while preserving the logical validation value [cbg-39]', async () => {
			const handleSubmit = submitSpy();
			const validateGroup = valuesValidator();
			const validateOther = valuesValidator();

			const { fixture } = await render(
				`<form brnForm (formSubmit)="handleSubmit($event)" data-testid="form">
					<div brnField name="fruits" [validate]="validateGroup">
						<div brnCheckboxGroup [defaultValue]="['apple', 'banana']">
							<brn-checkbox value="apple" />
							<brn-checkbox value="banana" [disabled]="disabled()" />
						</div>
					</div>
					<div brnField name="other" [validate]="validateOther">
						<input brnFieldControl value="value" />
					</div>
					<button type="button" (click)="disabled.set(false)">Enable</button>
					<button type="submit">Submit</button>
				</form>`,
				{
					imports,
					componentProperties: { handleSubmit, validateGroup, validateOther, disabled: signal(true) },
				},
			);
			await fixture.whenStable();

			fireEvent.click(screen.getByText('Submit'));
			await fixture.whenStable();

			expect(validateGroup).toHaveBeenLastCalledWith(['apple', 'banana'], { fruits: ['apple'], other: 'value' });
			expect(validateOther.mock.lastCall?.[1]['fruits']).toEqual(['apple']);
			expect(lastValues(handleSubmit)?.['fruits']).toEqual(['apple']);

			fireEvent.click(screen.getByText('Enable'));
			await fixture.whenStable();
			fireEvent.click(screen.getByText('Submit'));
			await fixture.whenStable();

			expect(validateGroup).toHaveBeenLastCalledWith(['apple', 'banana'], {
				fruits: ['apple', 'banana'],
				other: 'value',
			});
			expect(validateOther.mock.lastCall?.[1]['fruits']).toEqual(['apple', 'banana']);
			expect(lastValues(handleSubmit)?.['fruits']).toEqual(['apple', 'banana']);
		});

		it('omits selected unmounted checkboxes while retaining group state across remounts [cbg-40]', async () => {
			const handleSubmit = submitSpy();

			const { fixture } = await render(
				`<form brnForm (formSubmit)="handleSubmit($event)">
					<div brnField name="fruits">
						<div brnCheckboxGroup [defaultValue]="['apple', 'banana']">
							<brn-checkbox value="apple" />
							@if (mounted()) {
								<brn-checkbox value="banana" data-testid="banana" />
							}
						</div>
					</div>
					<button type="button" (click)="mounted.set(!mounted())">Toggle</button>
					<button type="submit">Submit</button>
				</form>`,
				{ imports, componentProperties: { handleSubmit, mounted: signal(true) } },
			);
			await fixture.whenStable();

			fireEvent.click(screen.getByText('Toggle'));
			await fixture.whenStable();
			fireEvent.click(screen.getByText('Submit'));
			await fixture.whenStable();
			expect(lastValues(handleSubmit)).toEqual({ fruits: ['apple'] });

			fireEvent.click(screen.getByText('Toggle'));
			await fixture.whenStable();
			expect(box('banana')).toHaveAttribute('aria-checked', 'true');

			fireEvent.click(screen.getByText('Submit'));
			await fixture.whenStable();
			expect(lastValues(handleSubmit)).toEqual({ fruits: ['apple', 'banana'] });
		});

		it('omits selected checkboxes associated with another form [cbg-43]', async () => {
			const handleSubmit = submitSpy();

			const { fixture } = await render(
				`<form id="external-form"></form>
				<form brnForm (formSubmit)="handleSubmit($event)">
					<div brnField name="fruits">
						<div brnCheckboxGroup [defaultValue]="['apple', 'banana']">
							<brn-checkbox value="apple" />
							<brn-checkbox value="banana" form="external-form" />
						</div>
					</div>
					<button type="submit">Submit</button>
				</form>`,
				{ imports, componentProperties: { handleSubmit } },
			);
			await fixture.whenStable();

			fireEvent.click(screen.getByText('Submit'));
			await fixture.whenStable();

			expect(lastValues(handleSubmit)).toEqual({ fruits: ['apple'] });
		});

		it('includes a group fully portaled outside the form element [cbg-45]', async () => {
			const handleSubmit = submitSpy();
			const container = portalContainer();
			try {
				const { fixture } = await render(
					`<form brnForm (formSubmit)="handleSubmit($event)">
						<ng-template [brnTestPortal]="container">
							<div brnField name="fruits">
								<div brnCheckboxGroup [defaultValue]="['apple', 'banana']">
									<brn-checkbox value="apple" />
									<brn-checkbox value="banana" disabled />
								</div>
							</div>
						</ng-template>
						<button type="submit">Submit</button>
					</form>`,
					{ imports, componentProperties: { handleSubmit, container } },
				);
				await fixture.whenStable();
				expect(within(container).getAllByRole('checkbox')).toHaveLength(2);

				fireEvent.click(screen.getByText('Submit'));
				await fixture.whenStable();

				expect(lastValues(handleSubmit)).toEqual({ fruits: ['apple'] });
			} finally {
				container.remove();
			}
		});

		it('omits checkboxes disabled by a fieldset [cbg-47]', async () => {
			const handleSubmit = submitSpy();
			const validate = valuesValidator();

			const { fixture } = await render(
				`<form brnForm (formSubmit)="handleSubmit($event)">
					<div brnField name="fruits">
						<div brnCheckboxGroup [defaultValue]="['apple', 'banana']">
							<brn-checkbox value="apple" />
							<fieldset disabled>
								<brn-checkbox value="banana" />
							</fieldset>
						</div>
					</div>
					<div brnField name="other" [validate]="validate">
						<input brnFieldControl value="value" />
					</div>
					<button type="submit">Submit</button>
				</form>`,
				{ imports, componentProperties: { handleSubmit, validate } },
			);
			await fixture.whenStable();

			fireEvent.click(screen.getByText('Submit'));
			await fixture.whenStable();

			expect(validate.mock.lastCall?.[1]['fruits']).toEqual(['apple']);
			expect(lastValues(handleSubmit)?.['fruits']).toEqual(['apple']);
		});

		it('submits a value the program set just before the submit', async () => {
			const handleSubmit = submitSpy();

			const { fixture } = await render(
				`<form brnForm #form (formSubmit)="handleSubmit($event)">
					<div brnField name="fruits">
						<div brnCheckboxGroup #group="brnCheckboxGroup" [defaultValue]="['apple']">
							<brn-checkbox value="apple" />
							<brn-checkbox value="banana" />
						</div>
					</div>
					<button type="button" (click)="group.setValue(['apple', 'banana']); form.requestSubmit()">
						Select and submit
					</button>
				</form>`,
				{ imports, componentProperties: { handleSubmit } },
			);
			await fixture.whenStable();

			fireEvent.click(screen.getByText('Select and submit'));
			await fixture.whenStable();

			expect(lastValues(handleSubmit)).toEqual({ fruits: ['apple', 'banana'] });
		});
	});
});
