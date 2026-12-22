import {
	ChangeDetectionStrategy,
	Component,
	Directive,
	inject,
	input,
	type OnInit,
	signal,
	TemplateRef,
	ViewContainerRef,
} from '@angular/core';
import { type BrnFieldFormValues, BrnFieldImports, type BrnFormSubmitDetails } from '@spartan-ng/brain/field-next';
import { itemAt, itemsOf } from '@spartan-ng/brain/testing';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { userEvent as browserUser } from 'vitest/browser';
import { BrnRadioGroupImports } from '../index';
import { group, inputOf, radios, tabIndexes } from './brn-radio-group-testing.test';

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

@Component({
	selector: 'brn-test-quiet-radio',
	imports: [BrnRadioGroupImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-radio value="b" />
	`,
})
class QuietRadio {}

const imports = [...BrnFieldImports, ...BrnRadioGroupImports, TestPortal, QuietRadio];

const DISABLERS = {
	field: (inner: string) => `<div brnField [disabled]="off()" data-testid="field">${inner}</div>`,
	fieldset: (inner: string) =>
		`<fieldset brnFieldset [disabled]="off()"><div brnField data-testid="field">${inner}</div></fieldset>`,
} as const;

function submitSpy() {
	return vi.fn((_details: BrnFormSubmitDetails): void => undefined);
}

function firstValues(spy: ReturnType<typeof submitSpy>): BrnFieldFormValues | undefined {
	return spy.mock.calls[0]?.[0].values;
}

function portalContainer(): HTMLElement {
	const container = document.createElement('div');
	document.body.append(container);
	return container;
}

describe('BrnRadioGroup in the field parts, Base UI RadioGroup', () => {
	describe('Field', () => {
		it('passes the `name` prop to the radio input [rg-51]', async () => {
			const { fixture } = await render(
				`<div brnField name="test" data-testid="field">
					<div brnRadioGroup name="group">
						<div brnFieldItem><brn-radio value="a" /></div>
					</div>
				</div>`,
				{ imports },
			);
			await fixture.whenStable();

			expect(inputOf(itemAt(radios(), 0, 'radios()'))).toHaveAttribute('name', 'test');
		});

		it('is removed when the focused group unmounts [rg-53]', async () => {
			const firstMounted = signal(true);
			const { fixture } = await render(
				`<div brnField data-testid="field">
					@if (firstMounted()) {
						<div brnRadioGroup><brn-radio value="a" /></div>
					}
				</div>`,
				{ imports, componentProperties: { firstMounted } },
			);

			itemAt(radios(), 0, 'radios()').focus();
			await fixture.whenStable();

			expect(screen.getByTestId('field')).toHaveAttribute('data-focused', '');

			firstMounted.set(false);
			await fixture.whenStable();

			expect(screen.queryByRole('radiogroup')).toBe(null);
			expect(screen.getByTestId('field')).not.toHaveAttribute('data-focused');
		});
		describe('Field.Root', () => {
			it('should receive disabled prop from Field.Root [rg-61]', async () => {
				const { fixture } = await render(
					`<div brnField disabled>
						<div brnRadioGroup>
							<div brnFieldItem><brn-radio value="a" /></div>
						</div>
					</div>`,
					{ imports },
				);
				await fixture.whenStable();

				const radioGroup = group();
				const [radio] = radios();

				expect(radioGroup).toHaveAttribute('aria-disabled', 'true');
				expect(radioGroup).toHaveAttribute('data-disabled');
				expect(radio).toHaveAttribute('aria-disabled', 'true');
				expect(radio).toHaveAttribute('data-disabled');
			});

			it('should receive name prop from Field.Root [rg-62]', async () => {
				const { fixture } = await render(
					`<div brnField name="field-radio">
						<div brnRadioGroup value="a">
							<div brnFieldItem><brn-radio value="a" /></div>
						</div>
					</div>`,
					{ imports },
				);
				await fixture.whenStable();

				expect(inputOf(itemAt(radios(), 0, 'radios()'))).toHaveAttribute('name', 'field-radio');
			});

			it('revalidates when the controlled value changes externally [rg-63]', async () => {
				const validateSpy = vi.fn((value: unknown) => (value === 'b' ? 'error' : null));
				const { fixture } = await render(
					`<div brnField validationMode="onChange" [validate]="validateSpy" name="choices">
						<div brnRadioGroup [value]="value()" (valueChange)="value.set($event)">
							<div brnFieldItem><brn-radio value="a" /></div>
							<div brnFieldItem><brn-radio value="b" /></div>
						</div>
					</div>
					<button type="button" (click)="value.set('b')">Select externally</button>`,
					{ imports, componentProperties: { validateSpy, value: signal('a') } },
				);
				await fixture.whenStable();

				const radioGroup = group();
				const toggle = screen.getByText('Select externally');

				expect(radioGroup).not.toHaveAttribute('aria-invalid');
				const initialCallCount = validateSpy.mock.calls.length;

				fireEvent.click(toggle);
				await fixture.whenStable();

				expect(validateSpy.mock.calls.length).toBe(initialCallCount + 1);
				expect(validateSpy.mock.lastCall?.[0]).toBe('b');
				expect(radioGroup).toHaveAttribute('aria-invalid', 'true');
			});
		});

		it('is not acquired when a radio inherits disabled from Field.Item [rg-59]', async () => {
			const { fixture } = await render(
				`<div brnField data-testid="field">
					<div brnRadioGroup>
						<div brnFieldItem disabled><brn-radio value="a" /></div>
						<div brnFieldItem><brn-radio value="b" /></div>
					</div>
				</div>`,
				{ imports },
			);
			await fixture.whenStable();
			const [disabledRadio, enabledRadio] = itemsOf(radios(), 2, 'radios()');
			expect(disabledRadio).toHaveAttribute('aria-disabled', 'true');
			expect(enabledRadio).not.toHaveAttribute('aria-disabled');

			disabledRadio.focus();
			await fixture.whenStable();

			expect(screen.getByTestId('field')).not.toHaveAttribute('data-focused');
		});

		describe('Field.Label', () => {
			it('associates implicitly [rg-64]', async () => {
				const changeSpy = vi.fn((newValue: unknown) => newValue);
				const { fixture } = await render(
					`<div brnField name="options">
						<div brnRadioGroup (valueChange)="changeSpy($event)">
							<div brnFieldItem>
								<label brnFieldLabel data-testid="label"><brn-radio value="apple" />Apple</label>
							</div>
							<div brnFieldItem>
								<label brnFieldLabel data-testid="label"><brn-radio value="banana" />Banana</label>
							</div>
						</div>
					</div>`,
					{ imports, componentProperties: { changeSpy } },
				);
				await fixture.whenStable();

				const labels = screen.getAllByTestId('label');
				expect(labels.length).toBe(2);
				for (const label of labels) expect(label).toHaveAttribute('for');

				fireEvent.click(screen.getByText('Apple'));
				await fixture.whenStable();
				expect(changeSpy.mock.calls.length).toBe(1);
				expect(changeSpy.mock.results.at(-1)?.value).toBe('apple');

				fireEvent.click(screen.getByText('Banana'));
				await fixture.whenStable();
				expect(changeSpy.mock.calls.length).toBe(2);
				expect(changeSpy.mock.results.at(-1)?.value).toBe('banana');
			});

			it('associates explicitly [rg-65]', async () => {
				const changeSpy = vi.fn((newValue: unknown) => newValue);
				const { fixture } = await render(
					`<div brnField name="options">
						<div brnRadioGroup (valueChange)="changeSpy($event)">
							<div brnFieldItem>
								<brn-radio value="apple" />
								<label brnFieldLabel data-testid="label">Apple</label>
								<p brnFieldDescription data-testid="description">
									An apple is the round, edible fruit of an apple tree
								</p>
							</div>
							<div brnFieldItem>
								<brn-radio value="banana" />
								<label brnFieldLabel data-testid="label">Banana</label>
								<p brnFieldDescription data-testid="description">A banana is an elongated, edible fruit</p>
							</div>
						</div>
					</div>`,
					{ imports, componentProperties: { changeSpy } },
				);
				await fixture.whenStable();

				const labels = screen.getAllByTestId('label');
				const descriptions = screen.getAllByTestId('description');
				const all = radios();
				expect(all).toHaveLength(2);

				all.forEach((radio, index) => {
					const label = itemAt(labels, index, 'labels');
					const description = itemAt(descriptions, index, 'descriptions');

					expect(label.getAttribute('for')).not.toBe(null);
					expect(label.getAttribute('for')).toBe(radio.getAttribute('id'));
					expect(description.getAttribute('id')).not.toBe(null);
					expect(description.getAttribute('id')).toBe(radio.getAttribute('aria-describedby'));
				});

				fireEvent.click(screen.getByText('Banana'));
				await fixture.whenStable();
				expect(changeSpy.mock.results.at(-1)?.value).toBe('banana');
			});
		});

		describe('prop: validationMode', () => {
			it('onSubmit [rg-67]', async () => {
				const user = userEvent.setup();
				const validate = (value: unknown): string | null => {
					if (value === 'a') return 'custom error a';
					if (value === 'c') return 'custom error c';
					return null;
				};
				await render(
					`<form brnForm>
						<div brnField [validate]="validate">
							<div brnRadioGroup>
								<brn-radio value="a" />
								<brn-radio value="b" />
								<brn-radio value="c" />
							</div>
						</div>
						<button type="submit">submit</button>
					</form>`,
					{ imports, componentProperties: { validate } },
				);

				const radioGroup = group();
				const [radioA, radioB, radioC] = itemsOf(radios(), 3, 'radios()');
				expect(radioGroup).not.toHaveAttribute('aria-invalid');

				await user.click(radioA);
				expect(radioA).toHaveAttribute('data-checked', '');
				expect(radioGroup).not.toHaveAttribute('aria-invalid');

				await user.click(radioC);
				expect(radioC).toHaveAttribute('data-checked', '');
				expect(radioGroup).not.toHaveAttribute('aria-invalid');

				await user.click(screen.getByText('submit'));
				expect(radioGroup).toHaveAttribute('aria-invalid');

				await user.click(radioB);
				expect(radioB).toHaveAttribute('data-checked', '');
				expect(radioGroup).not.toHaveAttribute('aria-invalid');
			});
		});
	});

	describe('Fieldset', () => {
		it('labels the radio group from the fieldset legend [rg-70]', async () => {
			const { fixture } = await render(
				`<div brnField name="test">
					<div brnFieldset brnRadioGroup>
						<div brnFieldsetLegend>Legend</div>
						<div brnFieldItem><brn-radio value="a" /></div>
					</div>
				</div>`,
				{ imports },
			);
			await fixture.whenStable();

			const legend = screen.getByText('Legend');
			const radioGroup = group();

			expect(legend.getAttribute('id')).not.toBe(null);
			expect(legend.getAttribute('id')).not.toBe('');
			expect(radioGroup.getAttribute('aria-labelledby')).toBe(legend.getAttribute('id'));
		});

		it('updates label precedence without retaining replaced or unmounted IDs [rg-71]', async () => {
			const user = userEvent.setup();
			await render(
				`<span id="explicit-label">Explicit label</span>
				<div brnField name="choice">
					@if (showFieldLabel()) {
						<span brnFieldLabel [nativeLabel]="false" [id]="fieldLabel()">Field label</span>
					}
					<div brnFieldset>
						@if (showLegend()) {
							<div brnFieldsetLegend [id]="legend()">Legend</div>
						}
						<div brnRadioGroup [aria-labelledby]="explicit() ? 'explicit-label' : null">
							<brn-radio value="a" />
						</div>
					</div>
				</div>
				<button type="button" (click)="explicit.set(false)">remove explicit</button>
				<button type="button" (click)="fieldLabel.set('field-label-b'); showFieldLabel.set(true)">
					mount field replacement
				</button>
				<button type="button" (click)="showFieldLabel.set(false)">remove field label</button>
				<button type="button" (click)="legend.set('legend-b'); showLegend.set(true)">mount legend replacement</button>
				<button type="button" (click)="showLegend.set(false)">remove legend</button>`,
				{
					imports,
					componentProperties: {
						explicit: signal(true),
						fieldLabel: signal('field-label-a'),
						showFieldLabel: signal(true),
						legend: signal('legend-a'),
						showLegend: signal(true),
					},
				},
			);
			const radioGroup = group();

			expect(radioGroup).toHaveAttribute('aria-labelledby', 'explicit-label');

			await user.click(screen.getByRole('button', { name: 'remove explicit' }));
			expect(radioGroup).toHaveAttribute('aria-labelledby', 'field-label-a');

			await user.click(screen.getByRole('button', { name: 'remove field label' }));
			expect(radioGroup).toHaveAttribute('aria-labelledby', 'legend-a');

			await user.click(screen.getByRole('button', { name: 'mount field replacement' }));
			expect(radioGroup).toHaveAttribute('aria-labelledby', 'field-label-b');

			await user.click(screen.getByRole('button', { name: 'remove field label' }));
			expect(radioGroup).toHaveAttribute('aria-labelledby', 'legend-a');

			await user.click(screen.getByRole('button', { name: 'remove legend' }));
			expect(radioGroup).not.toHaveAttribute('aria-labelledby');

			await user.click(screen.getByRole('button', { name: 'mount legend replacement' }));
			expect(radioGroup).toHaveAttribute('aria-labelledby', 'legend-b');

			await user.click(screen.getByRole('button', { name: 'remove legend' }));
			expect(radioGroup).not.toHaveAttribute('aria-labelledby');
		});
	});

	describe('Form', () => {
		it('runs the custom validator after every radio in the group unmounts [rg-76]', async () => {
			const user = userEvent.setup();
			const handleSubmit = submitSpy();
			const validate = vi.fn(() => 'always invalid');

			await render(
				`<form brnForm (formSubmit)="handleSubmit($event)">
					<div brnField name="choice" [validate]="validate">
						<div brnRadioGroup>
							@if (mounted()) {
								<brn-radio value="a" />
							}
						</div>
						<div brnFieldError data-testid="error"></div>
					</div>
					<button type="button" (click)="mounted.set(false)">Remove</button>
					<button type="submit">Submit</button>
				</form>`,
				{ imports, componentProperties: { handleSubmit, validate, mounted: signal(true) } },
			);

			await user.click(screen.getByText('Remove'));
			await user.click(screen.getByText('Submit'));

			expect(handleSubmit).not.toHaveBeenCalled();
			expect(screen.getByTestId('error')).not.toHaveAttribute('hidden');
			expect(screen.getByTestId('error')).toHaveTextContent('always invalid');
		});

		it('includes a context-portaled radio without native form association in onFormSubmit [rg-84]', async () => {
			const handleSubmit = submitSpy();
			const container = portalContainer();
			try {
				const { fixture } = await render(
					`<form brnForm (formSubmit)="handleSubmit($event)" data-testid="form">
						<div brnField name="choice">
							<div brnRadioGroup defaultValue="a">
								<ng-template [brnTestPortal]="container"><brn-radio value="a" /></ng-template>
							</div>
						</div>
						<button type="submit">Submit</button>
					</form>`,
					{ imports, componentProperties: { handleSubmit, container } },
				);
				await fixture.whenStable();
				expect(within(container).getByRole('radio')).toHaveAttribute('aria-checked', 'true');

				const form = screen.getByTestId<HTMLFormElement>('form');
				expect(new FormData(form).getAll('choice')).toEqual([]);

				fireEvent.click(screen.getByText('Submit'));
				await fixture.whenStable();

				expect(firstValues(handleSubmit)).toEqual({ choice: 'a' });
			} finally {
				container.remove();
			}
		});

		it('includes a group fully portaled outside the form element in onFormSubmit [rg-85]', async () => {
			const handleSubmit = submitSpy();
			const container = portalContainer();
			try {
				const { fixture } = await render(
					`<form brnForm (formSubmit)="handleSubmit($event)">
						<ng-template [brnTestPortal]="container">
							<div brnField name="choice">
								<div brnRadioGroup defaultValue="a">
									<brn-radio value="a" />
									<brn-radio value="b" />
								</div>
							</div>
						</ng-template>
						<button type="submit">Submit</button>
					</form>`,
					{ imports, componentProperties: { handleSubmit, container } },
				);
				await fixture.whenStable();
				expect(within(container).getAllByRole('radio')).toHaveLength(2);

				fireEvent.click(screen.getByText('Submit'));
				await fixture.whenStable();

				expect(firstValues(handleSubmit)).toEqual({ choice: 'a' });
			} finally {
				container.remove();
			}
		});

		it('focuses the first enabled radio when all radios start disabled [rg-89]', async () => {
			const user = userEvent.setup();
			await render(
				`<form brnForm>
					<div brnField name="test">
						<div brnRadioGroup name="group" required>
							<brn-radio value="a" [disabled]="disabled()" />
							<brn-radio value="b" [disabled]="disabled()" />
						</div>
					</div>
					<button type="button" (click)="disabled.set(false)">Enable</button>
					<button type="submit">Submit</button>
				</form>`,
				{ imports, componentProperties: { disabled: signal(true) } },
			);

			await user.click(screen.getByText('Enable'));

			const [radioA] = radios();

			await user.click(screen.getByText('Submit'));

			expect(document.activeElement).toBe(radioA);
		});

		it('validates and focuses the first radio after its ancestor fieldset is enabled [rg-90]', async () => {
			const user = userEvent.setup();
			await render(
				`<form brnForm>
					<fieldset [disabled]="disabled()">
						<div brnField name="test">
							<div brnRadioGroup required>
								<brn-radio value="a" />
								<brn-radio value="b" />
							</div>
							<div brnFieldError match="valueMissing">required</div>
						</div>
					</fieldset>
					<button type="button" (click)="disabled.set(false)">Enable</button>
					<button type="submit">Submit</button>
				</form>`,
				{ imports, componentProperties: { disabled: signal(true) } },
			);

			await user.click(screen.getByText('Enable'));
			await user.click(screen.getByText('Submit'));

			expect(screen.getByText('required')).toBeVisible();
			expect(radios()[0]).toHaveFocus();
		});

		it('clears external errors on change [rg-91]', async () => {
			const { fixture } = await render(
				`<form brnForm [errors]="errors">
					<div brnField name="test" data-testid="field">
						<div brnRadioGroup>
							<div brnFieldItem><brn-radio value="a" /></div>
							<div brnFieldItem><brn-radio value="b" /></div>
						</div>
						<div brnFieldError data-testid="error"></div>
					</div>
				</form>`,
				{ imports, componentProperties: { errors: { test: 'test' } } },
			);
			await fixture.whenStable();

			const [itemA] = itemsOf(radios(), 1, 'radios()');
			const radioGroup = group();

			expect(screen.getByTestId('error')).not.toHaveAttribute('hidden');
			expect(screen.getByTestId('error')).toHaveTextContent('test');
			expect(radioGroup).toHaveAttribute('aria-invalid', 'true');

			fireEvent.click(itemA);
			await fixture.whenStable();

			await waitFor(() => expect(screen.getByTestId('error')).toHaveAttribute('hidden'));
			expect(radioGroup).not.toHaveAttribute('aria-invalid', 'true');
		});
	});

	describe('disabled by its field after it rendered', () => {
		it.each(['field', 'fieldset'] as const)('follows a %s that is disabled and enabled again', async (by) => {
			const off = signal(false);
			const { fixture } = await render(
				DISABLERS[by](
					'<label for="choice" data-testid="label">Choice</label><div brnRadioGroup id="choice" defaultValue="b"><brn-radio value="a" /><brn-radio value="b" /><brn-radio value="c" /></div>',
				),
				{ imports, componentProperties: { off } },
			);
			const radioGroup = group();
			const [, radioB, radioC] = itemsOf(radios(), 3, 'radios()');

			radioB.focus();
			await fixture.whenStable();
			expect(radioGroup).toHaveAttribute('data-focused', '');

			expect(screen.getByTestId('label')).toHaveAttribute('data-disabled', 'false');

			off.set(true);
			await fixture.whenStable();
			expect(screen.getByTestId('label')).toHaveAttribute('data-disabled', 'true');
			expect(radioGroup).toHaveAttribute('data-disabled', '');
			expect(radioGroup).not.toHaveAttribute('data-focused');

			off.set(false);
			await fixture.whenStable();
			expect(screen.getByTestId('label')).toHaveAttribute('data-disabled', 'false');
			expect(radioGroup).not.toHaveAttribute('data-disabled');
			expect(tabIndexes()).toEqual([-1, 0, -1]);
			radioB.focus();
			fireEvent.keyDown(radioB, { key: 'ArrowRight' });
			await fixture.whenStable();
			expect(radioC).toHaveFocus();
			expect(radioC).toHaveAttribute('aria-checked', 'true');
		});

		it('disables a radio root without a button once its field item is disabled after it rendered', async () => {
			const disabled = signal(false);
			const { fixture } = await render(
				`<div brnField>
					<div brnRadioGroup defaultValue="a">
						<brn-radio value="a" />
						<div brnFieldItem [disabled]="disabled()"><span brnRadioRoot value="b" data-testid="bare"></span></div>
						<brn-radio value="c" />
					</div>
				</div>`,
				{ imports, componentProperties: { disabled } },
			);
			const bare = screen.getByTestId('bare');
			const [radioA, radioC] = itemsOf(radios(), 2, 'radios()');
			expect(bare).not.toHaveAttribute('data-disabled');

			disabled.set(true);
			await fixture.whenStable();

			expect(bare).toHaveAttribute('data-disabled', '');
			radioA.focus();
			fireEvent.keyDown(radioA, { key: 'ArrowRight' });
			await fixture.whenStable();
			expect(radioC).toHaveFocus();

			disabled.set(false);
			await fixture.whenStable();
			expect(bare).not.toHaveAttribute('data-disabled');
		});

		it('leaves a radio in an OnPush child out of the roving focus once its field item is disabled', async () => {
			const disabled = signal(false);
			const { fixture } = await render(
				`<div brnField>
					<div brnRadioGroup defaultValue="b">
						<brn-radio value="a" />
						<div brnFieldItem [disabled]="disabled()"><brn-test-quiet-radio /></div>
						<brn-radio value="c" />
					</div>
				</div>`,
				{ imports, componentProperties: { disabled } },
			);
			const [radioA, , radioC] = itemsOf(radios(), 3, 'radios()');
			expect(tabIndexes()).toEqual([-1, 0, -1]);

			disabled.set(true);
			await fixture.whenStable();

			expect(tabIndexes()).toEqual([0, -1, -1]);
			radioA.focus();
			fireEvent.keyDown(radioA, { key: 'ArrowRight' });
			await fixture.whenStable();
			expect(radioC).toHaveFocus();
		});

		it('leaves a radio out of the roving focus once its field item is disabled', async () => {
			const disabled = signal(false);
			const { fixture } = await render(
				`<div brnField>
					<div brnRadioGroup value="b">
						<brn-radio value="a" />
						<div brnFieldItem [disabled]="disabled()"><brn-radio value="b" /></div>
						<brn-radio value="c" />
					</div>
				</div>`,
				{ imports, componentProperties: { disabled } },
			);
			const [radioA, radioB, radioC] = itemsOf(radios(), 3, 'radios()');
			expect(tabIndexes()).toEqual([-1, 0, -1]);

			disabled.set(true);
			await fixture.whenStable();

			expect(radioB).toHaveAttribute('aria-disabled', 'true');
			expect(tabIndexes()).toEqual([0, -1, -1]);
			radioA.focus();
			fireEvent.keyDown(radioA, { key: 'ArrowRight' });
			await fixture.whenStable();
			expect(radioC).toHaveFocus();
		});
	});
});

describe('BrnRadioRoot state attributes', () => {
	const NAMES = ['touched', 'dirty', 'filled', 'focused', 'valid', 'invalid'] as const;

	function rootMarks(): string[] {
		const root = radios()[0]?.closest('brn-radio');
		if (root === null || root === undefined) throw new Error('the first radio has no root');
		return NAMES.filter((name) => root.getAttribute(`data-${name}`) === '');
	}

	it('marks the root of a radio like the group and the button', async () => {
		const user = userEvent.setup();
		const { fixture } = await render(
			`<div brnField validationMode="onChange" name="choice" [validate]="validate">
				<div brnRadioGroup><brn-radio value="a" /><brn-radio value="b" /></div>
			</div>
			<button>after</button>`,
			{ imports, componentProperties: { validate: (value: unknown) => (value === 'b' ? 'not b' : null) } },
		);
		const [first, second] = radios();
		if (first === undefined || second === undefined) throw new Error('two radios expected');
		expect(rootMarks()).toEqual([]);

		await user.click(first);
		await fixture.whenStable();
		expect(rootMarks()).toEqual(['touched', 'dirty', 'filled', 'focused', 'valid']);

		await user.click(second);
		await fixture.whenStable();
		expect(rootMarks()).toEqual(['touched', 'dirty', 'filled', 'focused', 'invalid']);

		await user.click(screen.getByText('after'));
		await fixture.whenStable();
		expect(rootMarks()).toEqual(['touched', 'dirty', 'filled', 'invalid']);
	});

	it('marks the root while the keyboard focus is on the radio', async () => {
		await render(`<div brnRadioGroup><brn-radio value="a" /></div>`, { imports });
		await browserUser.keyboard('{Tab}');
		expect(radios()[0]?.closest('brn-radio')).toHaveAttribute('data-focus-visible', '');
	});
});
