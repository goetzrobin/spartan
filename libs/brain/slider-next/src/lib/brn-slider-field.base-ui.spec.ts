import { signal } from '@angular/core';
import { BrnFieldImports } from '@spartan-ng/brain/field-next';
import { fireEvent, render, screen } from '@testing-library/angular';
import { userEvent } from 'vitest/browser';
import { BrnSliderImports } from '../index';
import { renderSlider } from './brn-slider-host.test';
import { byTestId, inputs, pointer, thumbInput, x } from './brn-slider-testing.test';

const imports = [...BrnFieldImports, ...BrnSliderImports];
const USD: Intl.NumberFormatOptions = { style: 'currency', currency: 'USD' };
const usd = (value: number) => new Intl.NumberFormat(undefined, USD).format(value);
const THUMB = '<div brnSliderThumb style="display: block; width: 10px; height: 10px"></div>';
const CONTROL = (thumbs: string) =>
	`<div brnSliderControl data-testid="control" style="position: relative; display: block; width: 100px; height: 20px">${thumbs}</div>`;

function changeInput(input: HTMLInputElement, value: number | string): void {
	input.value = String(value);
	input.dispatchEvent(new Event('input', { bubbles: true }));
}

describe('BrnSlider format and locale (Base UI)', () => {
	it('formats the value [sld-122]', async () => {
		await renderSlider((h) => {
			h.defaultValue.set(50);
			h.format.set(USD);
		});
		expect(byTestId('value').textContent).toBe(usd(50));
		expect(thumbInput()).toHaveAttribute('aria-valuetext', usd(50));
	});

	it('recomputes the thumb aria text when the format option changes [sld-123]', async () => {
		const { host, update } = await renderSlider((h) => h.defaultValue.set(50));
		expect(thumbInput()).not.toHaveAttribute('aria-valuetext');
		host.format.set(USD);
		await update();
		expect(thumbInput()).toHaveAttribute('aria-valuetext', usd(50));
	});

	it('formats range values [sld-124]', async () => {
		await renderSlider((h) => {
			h.thumbCount.set(2);
			h.defaultValue.set([50, 75]);
			h.format.set(USD);
		});
		expect(byTestId('value').textContent).toBe(`${usd(50)} – ${usd(75)}`);
		expect(thumbInput(0)).toHaveAttribute('aria-valuetext', `${usd(50)} start range`);
		expect(thumbInput(1)).toHaveAttribute('aria-valuetext', `${usd(75)} end range`);
	});

	const DECIMAL: Intl.NumberFormatOptions = { style: 'decimal', minimumFractionDigits: 2, maximumFractionDigits: 2 };
	const de = (value: number) => new Intl.NumberFormat('de-DE', DECIMAL).format(value);

	it('sets the locale when formatting a single value [sld-125]', async () => {
		await renderSlider((h) => {
			h.value.set(70.51);
			h.format.set(DECIMAL);
			h.step.set(0.01);
			h.locale.set('de-DE');
		});
		expect(byTestId('value')).toHaveTextContent(de(70.51));
	});

	it('sets the locale when formatting a range value [sld-126]', async () => {
		await renderSlider((h) => {
			h.thumbCount.set(2);
			h.value.set([24.8, 70.51]);
			h.format.set(DECIMAL);
			h.step.set(0.01);
			h.locale.set('de-DE');
		});
		expect(byTestId('value')).toHaveTextContent(`${de(24.8)} – ${de(70.51)}`);
	});
});

describe('BrnSlider in a form (Base UI)', () => {
	it('clears external errors on change [sld-127]', async () => {
		await render(
			`<form brnForm [errors]="errors">
				<div brnField name="test">
					<div brnSliderRoot [defaultValue]="50">${CONTROL(THUMB)}</div>
					<div brnFieldError data-testid="error"></div>
				</div>
			</form>`,
			{ imports, componentProperties: { errors: { test: 'test' } } },
		);
		const slider = thumbInput();
		expect(slider).toHaveAttribute('aria-invalid', 'true');
		expect(screen.getByTestId('error')).toHaveTextContent('test');
		await userEvent.keyboard('{Tab}');
		expect(slider).toHaveFocus();
		await userEvent.keyboard('{Shift>}{ArrowRight}{/Shift}');
		expect(slider).not.toHaveAttribute('aria-invalid');
		expect(screen.getByTestId('error')).toHaveAttribute('hidden');
	});

	it('should include the slider value [sld-128]', async () => {
		const submitted: (string | null)[] = [];
		await render(
			`<form (submit)="submit($event)">
				<div brnField name="slider"><div brnSliderRoot [defaultValue]="25" [format]="usd">${CONTROL(THUMB)}</div></div>
				<button type="submit">Submit</button>
			</form>`,
			{
				imports,
				componentProperties: {
					usd: USD,
					submit: (event: SubmitEvent) => {
						event.preventDefault();
						submitted.push(new FormData(event.target as HTMLFormElement).get('slider') as string | null);
					},
				},
			},
		);
		fireEvent.click(screen.getByRole('button'));
		expect(submitted).toEqual(['25']);
	});

	it('should include range slider value [sld-129]', async () => {
		const submitted: FormDataEntryValue[][] = [];
		await render(
			`<form (submit)="submit($event)">
				<div brnField name="slider"><div brnSliderRoot [defaultValue]="[25, 50]">${CONTROL(THUMB + THUMB)}</div></div>
				<button type="submit">Submit</button>
			</form>`,
			{
				imports,
				componentProperties: {
					submit: (event: SubmitEvent) => {
						event.preventDefault();
						submitted.push(new FormData(event.target as HTMLFormElement).getAll('slider'));
					},
				},
			},
		);
		fireEvent.click(screen.getByRole('button'));
		expect(submitted).toEqual([['25', '50']]);
	});

	it('submits clamped range slider values to onFormSubmit [sld-130]', async () => {
		const submit = vi.fn();
		await render(
			`<form brnForm (formSubmit)="submit($event)">
				<div brnField name="slider"><div brnSliderRoot [defaultValue]="[19, 41]" [min]="20" [max]="40">${CONTROL(THUMB + THUMB)}</div></div>
				<button type="submit">Submit</button>
			</form>`,
			{ imports, componentProperties: { submit } },
		);
		fireEvent.click(screen.getByRole('button'));
		expect(submit).toHaveBeenCalledWith(expect.objectContaining({ values: { slider: [20, 40] }, reason: 'none' }));
	});

	it('submits a clamped single-thumb slider value to onFormSubmit [sld-131]', async () => {
		const submit = vi.fn();
		await render(
			`<form brnForm (formSubmit)="submit($event)">
				<div brnField name="slider"><div brnSliderRoot [defaultValue]="5" [min]="20" [max]="40">${CONTROL(THUMB)}</div></div>
				<button type="submit">Submit</button>
			</form>`,
			{ imports, componentProperties: { submit } },
		);
		fireEvent.click(screen.getByRole('button'));
		expect(submit).toHaveBeenCalledWith(expect.objectContaining({ values: { slider: 20 }, reason: 'none' }));
	});

	it('submits to an external form when `form` is provided [sld-132]', async () => {
		const submitted: (string | null)[] = [];
		await render(
			`<form id="external-form" (submit)="submit($event)"><button type="submit">Submit</button></form>
			<div brnSliderRoot name="slider" form="external-form" [defaultValue]="25">${CONTROL(THUMB)}</div>`,
			{
				imports,
				componentProperties: {
					submit: (event: SubmitEvent) => {
						event.preventDefault();
						submitted.push(new FormData(event.target as HTMLFormElement).get('slider') as string | null);
					},
				},
			},
		);
		fireEvent.click(screen.getByRole('button'));
		expect(submitted).toEqual(['25']);
	});
});

describe('BrnSlider in a field (Base UI)', () => {
	it('should receive disabled prop from Field.Root [sld-133]', async () => {
		await render(`<div brnField disabled><div brnSliderRoot data-testid="root">${CONTROL(THUMB)}</div></div>`, {
			imports,
		});
		expect(screen.getByTestId('root')).toHaveAttribute('data-disabled', '');
	});

	it('should receive name prop from Field.Root [sld-134]', async () => {
		await render(`<div brnField name="field-slider"><div brnSliderRoot>${CONTROL(THUMB)}</div></div>`, { imports });
		expect(thumbInput()).toHaveAttribute('name', 'field-slider');
	});

	it('[data-touched] [sld-135]', async () => {
		const { fixture } = await render(
			`<div brnField><div brnSliderRoot data-testid="root">${CONTROL(THUMB)}</div></div>`,
			{
				imports,
			},
		);
		thumbInput().focus();
		thumbInput().blur();
		fixture.detectChanges();
		expect(screen.getByTestId('root')).toHaveAttribute('data-touched', '');
	});

	it('[data-dirty] [sld-136]', async () => {
		const { fixture } = await render(
			`<div brnField><div brnSliderRoot data-testid="root">${CONTROL(THUMB)}</div></div>`,
			{
				imports,
			},
		);
		expect(screen.getByTestId('root')).not.toHaveAttribute('data-dirty');
		changeInput(thumbInput(), 30);
		fixture.detectChanges();
		expect(screen.getByTestId('root')).toHaveAttribute('data-dirty', '');
	});

	it('[data-dirty] with a range value [sld-137]', async () => {
		const { fixture } = await render(
			`<div brnField><div brnSliderRoot data-testid="root" [defaultValue]="[20, 40]">${CONTROL(THUMB + THUMB)}</div></div>`,
			{ imports },
		);
		const root = screen.getByTestId('root');
		expect(root).not.toHaveAttribute('data-dirty');
		changeInput(thumbInput(1), 50);
		fixture.detectChanges();
		expect(root).toHaveAttribute('data-dirty', '');
		changeInput(thumbInput(1), 40);
		fixture.detectChanges();
		expect(root).not.toHaveAttribute('data-dirty');
	});

	it('[data-focused] [sld-138]', async () => {
		const { fixture } = await render(
			`<div brnField><div brnSliderRoot data-testid="root">${CONTROL(THUMB)}</div></div>`,
			{
				imports,
			},
		);
		const root = screen.getByTestId('root');
		expect(root).not.toHaveAttribute('data-focused');
		thumbInput().focus();
		fixture.detectChanges();
		expect(root).toHaveAttribute('data-focused', '');
		thumbInput().blur();
		fixture.detectChanges();
		expect(root).not.toHaveAttribute('data-focused');
	});

	describe('[data-focused] without a blur event', () => {
		const template = `<div brnField data-testid="root"><div brnSliderRoot [defaultValue]="range() ? [20, 40] : 20">
			<div brnSliderControl>
				@if (firstMounted()) {<div brnSliderThumb [disabled]="firstDisabled()"></div>}
				@if (range()) {<div brnSliderThumb></div>}
			</div></div></div>`;

		async function thumbsHost(range: boolean) {
			const props = { firstMounted: signal(true), firstDisabled: signal(false), range: signal(range) };
			const result = await render(template, { imports, componentProperties: props });
			return { ...result, props };
		}

		it('is removed when the focused thumb becomes disabled [sld-139]', async () => {
			const { fixture, props } = await thumbsHost(false);
			thumbInput().focus();
			fixture.detectChanges();
			expect(screen.getByTestId('root')).toHaveAttribute('data-focused', '');
			props.firstDisabled.set(true);
			fixture.detectChanges();
			await fixture.whenStable();
			fixture.detectChanges();
			expect(screen.getByTestId('root')).not.toHaveAttribute('data-focused');
		});

		it('is removed when the focused thumb unmounts [sld-140]', async () => {
			const { fixture, props } = await thumbsHost(false);
			thumbInput().focus();
			fixture.detectChanges();
			expect(screen.getByTestId('root')).toHaveAttribute('data-focused', '');
			props.firstMounted.set(false);
			fixture.detectChanges();
			await fixture.whenStable();
			fixture.detectChanges();
			expect(screen.getByTestId('root')).not.toHaveAttribute('data-focused');
		});

		it('is kept when focus moved to a sibling before the first thumb is disabled [sld-141]', async () => {
			const { fixture, props } = await thumbsHost(true);
			const [first, second] = inputs();
			first?.focus();
			second?.focus();
			fixture.detectChanges();
			expect(screen.getByTestId('root')).toHaveAttribute('data-focused', '');
			props.firstDisabled.set(true);
			fixture.detectChanges();
			expect(screen.getByTestId('root')).toHaveAttribute('data-focused', '');
		});

		it('is kept when a sibling thumb is disabled or unmounted [sld-142]', async () => {
			const { fixture, props } = await thumbsHost(true);
			inputs()[1]?.focus();
			fixture.detectChanges();
			expect(screen.getByTestId('root')).toHaveAttribute('data-focused', '');
			props.firstDisabled.set(true);
			fixture.detectChanges();
			expect(screen.getByTestId('root')).toHaveAttribute('data-focused', '');
			props.firstMounted.set(false);
			fixture.detectChanges();
			expect(screen.getByTestId('root')).toHaveAttribute('data-focused', '');
		});
	});

	describe('prop: validate', () => {
		it('validationMode=onSubmit [sld-143]', async () => {
			const { fixture } = await render(
				`<form brnForm>
					<div brnField [validate]="validate">
						<div brnSliderRoot data-testid="root" [defaultValue]="99">
							<div brnSliderControl><div brnSliderThumb data-testid="thumb"></div></div>
						</div>
						<div brnFieldError data-testid="error"></div>
					</div>
					<button type="submit">submit</button>
				</form>`,
				{ imports, componentProperties: { validate: (value: unknown) => (Number(value) > 90 ? 'error' : null) } },
			);
			const root = screen.getByTestId('root');
			const thumb = screen.getByTestId('thumb');
			const input = thumbInput();
			const step = (value: number) => {
				changeInput(input, value);
				fixture.detectChanges();
			};
			expect(input).not.toHaveAttribute('aria-invalid');
			step(98);
			expect(input).not.toHaveAttribute('aria-invalid');
			expect(screen.getByTestId('error')).toHaveAttribute('hidden');
			fireEvent.click(screen.getByText('submit'));
			fixture.detectChanges();
			expect(input).toHaveAttribute('aria-invalid', 'true');
			expect(screen.getByTestId('error')).not.toHaveAttribute('hidden');
			expect(root).toHaveAttribute('data-invalid');
			expect(thumb).toHaveAttribute('data-invalid');
			step(10);
			expect(input).not.toHaveAttribute('aria-invalid');
			expect(screen.getByTestId('error')).toHaveAttribute('hidden');
			expect(root).not.toHaveAttribute('data-invalid');
			expect(root).toHaveAttribute('data-valid');
			expect(thumb).toHaveAttribute('data-valid');
			step(94);
			expect(input).toHaveAttribute('aria-invalid', 'true');
			step(12);
			expect(input).not.toHaveAttribute('aria-invalid');
		});

		it('moves focus to the range input on invalid submit [sld-144]', async () => {
			await render(
				`<form brnForm>
					<div brnField [validate]="validate"><div brnSliderRoot [defaultValue]="50">${CONTROL(THUMB)}</div></div>
					<button type="submit">submit</button>
				</form>`,
				{ imports, componentProperties: { validate: () => 'error' } },
			);
			expect(thumbInput()).not.toHaveFocus();
			fireEvent.click(screen.getByText('submit'));
			expect(thumbInput()).toHaveFocus();
		});

		it('validationMode=onBlur [sld-145]', async () => {
			const { fixture } = await render(
				`<div brnField validationMode="onBlur" [validate]="validate"><div brnSliderRoot>${CONTROL(THUMB)}</div><div brnFieldError></div></div>`,
				{ imports, componentProperties: { validate: (value: unknown) => (Number(value) > 1 ? 'error' : null) } },
			);
			const input = thumbInput();
			changeInput(input, 2);
			fixture.detectChanges();
			expect(input).not.toHaveAttribute('aria-invalid');
			input.focus();
			input.blur();
			await fixture.whenStable();
			fixture.detectChanges();
			expect(input).toHaveAttribute('aria-invalid', 'true');
		});

		it('validationMode=onBlur preserves single-element array values [sld-146]', async () => {
			const validate = vi.fn((_value: unknown) => null);
			const { fixture } = await render(
				`<div brnField validationMode="onBlur" [validate]="validate"><div brnSliderRoot [defaultValue]="[25]">${CONTROL(THUMB)}</div></div>`,
				{ imports, componentProperties: { validate } },
			);
			thumbInput().focus();
			thumbInput().blur();
			await fixture.whenStable();
			expect(validate.mock.calls[0]?.[0]).toEqual([25]);
		});

		it('validationMode=onChange [sld-147]', async () => {
			const { fixture } = await render(
				`<div brnField validationMode="onChange" [validate]="validate"><div brnSliderRoot [defaultValue]="0">${CONTROL(THUMB)}</div></div>`,
				{ imports, componentProperties: { validate: (value: unknown) => (Number(value) === 1 ? 'error' : null) } },
			);
			const input = thumbInput();
			expect(input).not.toHaveAttribute('aria-invalid');
			changeInput(input, 1);
			await fixture.whenStable();
			fixture.detectChanges();
			expect(input).toHaveAttribute('aria-invalid', 'true');
		});

		it('validates once when changed by the user [sld-148]', async () => {
			const validate = vi.fn((_value: unknown) => null);
			const { fixture } = await render(
				`<div brnField validationMode="onChange" [validate]="validate"><div brnSliderRoot [defaultValue]="0">${CONTROL(THUMB)}</div></div>`,
				{ imports, componentProperties: { validate } },
			);
			await userEvent.keyboard('{Tab}');
			expect(thumbInput()).toHaveFocus();
			await userEvent.keyboard('{ArrowRight}');
			await fixture.whenStable();
			expect(validate).toHaveBeenCalledTimes(1);
			expect(validate.mock.lastCall?.[0]).toBe(1);
		});

		it('validates once with an array value for range sliders when changed by the user [sld-149]', async () => {
			const validate = vi.fn((_value: unknown) => null);
			const { fixture } = await render(
				`<div brnField validationMode="onChange" [validate]="validate"><div brnSliderRoot [defaultValue]="[0, 5]">${CONTROL(THUMB + THUMB)}</div></div>`,
				{ imports, componentProperties: { validate } },
			);
			await userEvent.keyboard('{Tab}');
			expect(thumbInput(0)).toHaveFocus();
			await userEvent.keyboard('{ArrowRight}');
			await fixture.whenStable();
			expect(validate).toHaveBeenCalledTimes(1);
			expect(validate.mock.lastCall?.[0]).toEqual([1, 5]);
		});

		it('revalidates when the controlled value changes externally [sld-150]', async () => {
			const validate = vi.fn((value: unknown) => (Number(value) === 5 ? 'error' : null));
			const value = signal(0);
			const { fixture } = await render(
				`<div brnField validationMode="onChange" [validate]="validate" name="volume">
					<div brnSliderRoot [value]="value()" (valueChange)="value.set($event)">${CONTROL(THUMB)}</div>
				</div>
				<button type="button" (click)="value.set(5)">Set externally</button>`,
				{ imports, componentProperties: { validate, value } },
			);
			expect(thumbInput()).not.toHaveAttribute('aria-invalid');
			const before = validate.mock.calls.length;
			fireEvent.click(screen.getByText('Set externally'));
			fixture.detectChanges();
			await fixture.whenStable();
			fixture.detectChanges();
			expect(validate.mock.calls.length).toBe(before + 1);
			expect(validate.mock.lastCall?.[0]).toBe(5);
			expect(thumbInput()).toHaveAttribute('aria-invalid', 'true');
		});

		it('receives an array value for range sliders [sld-151]', async () => {
			const validate = vi.fn((_value: unknown) => null);
			const submit = vi.fn((event: Event) => event.preventDefault());
			await render(
				`<form brnForm (submit)="submit($event)">
					<div brnField [validate]="validate"><div brnSliderRoot [defaultValue]="[5, 12]">${CONTROL(THUMB + THUMB)}</div><div brnFieldError></div></div>
					<button type="submit">submit</button>
				</form>`,
				{ imports, componentProperties: { validate, submit } },
			);
			fireEvent.click(screen.getByText('submit'));
			expect(validate).toHaveBeenCalledTimes(1);
			expect(validate.mock.calls[0]?.[0]).toEqual([5, 12]);
			expect(submit).toHaveBeenCalledTimes(1);
		});

		it('does not call validate on change when validationMode is omitted [sld-152]', async () => {
			const validate = vi.fn((_value: unknown) => null);
			await render(
				`<form brnForm>
					<div brnField [validate]="validate"><div brnSliderRoot [defaultValue]="50">${CONTROL('<div brnSliderThumb aria-label="Value" style="display: block; width: 10px; height: 10px"></div>')}</div></div>
					<button type="submit">submit</button>
				</form>`,
				{ imports, componentProperties: { validate } },
			);
			expect(validate).toHaveBeenCalledTimes(0);
			pointer('pointerdown', screen.getByTestId('control'), x(10));
			pointer('pointerup', screen.getByTestId('control'), x(30));
			expect(validate).toHaveBeenCalledTimes(0);
		});
	});

	it('Field.Label [sld-153]', async () => {
		await render(
			`<div brnField><div brnSliderRoot>${CONTROL(THUMB)}</div><label brnFieldLabel data-testid="label">Volume</label></div>`,
			{ imports },
		);
		expect(thumbInput()).toHaveAttribute('aria-labelledby', screen.getByTestId('label').id);
	});

	it('Slider.Label [sld-154]', async () => {
		await render(`<div brnSliderRoot><div brnSliderLabel data-testid="label"></div>${CONTROL(THUMB)}</div>`, {
			imports,
		});
		expect(thumbInput()).toHaveAttribute('aria-labelledby', screen.getByTestId('label').id);
	});

	it('Slider.Label focuses slider on click [sld-155]', async () => {
		await render(`<div brnSliderRoot><div brnSliderLabel data-testid="label">Volume</div>${CONTROL(THUMB)}</div>`, {
			imports,
		});
		await userEvent.click(screen.getByTestId('label'));
		expect(thumbInput()).toHaveFocus();
	});

	it('Slider.Label does not focus a thumb on click for range sliders [sld-156]', async () => {
		await render(
			`<div brnSliderRoot [defaultValue]="[20, 80]"><div brnSliderLabel data-testid="label">Price range</div>${CONTROL(
				'<div brnSliderThumb aria-label="Minimum price"></div><div brnSliderThumb aria-label="Maximum price"></div>',
			)}</div>`,
			{ imports },
		);
		await userEvent.click(screen.getByTestId('label'));
		expect(thumbInput(0)).not.toHaveFocus();
		expect(thumbInput(1)).not.toHaveFocus();
	});

	it('does not set aria-labelledby when getAriaLabel is provided [sld-157]', async () => {
		await render(
			`<div brnSliderRoot [defaultValue]="[20, 80]"><div brnSliderLabel>Price range</div>${CONTROL(
				'<div brnSliderThumb [getAriaLabel]="minimum"></div><div brnSliderThumb [getAriaLabel]="maximum"></div>',
			)}</div>`,
			{ imports, componentProperties: { minimum: () => 'Minimum price', maximum: () => 'Maximum price' } },
		);
		expect(thumbInput(0)).toHaveAttribute('aria-label', 'Minimum price');
		expect(thumbInput(1)).toHaveAttribute('aria-label', 'Maximum price');
		expect(thumbInput(0)).not.toHaveAttribute('aria-labelledby');
		expect(thumbInput(1)).not.toHaveAttribute('aria-labelledby');
	});

	it('does not set fallback aria-labelledby when no label is rendered [sld-158]', async () => {
		await render(`<div brnSliderRoot>${CONTROL('<div brnSliderThumb aria-label="Volume"></div>')}</div>`, { imports });
		expect(thumbInput()).not.toHaveAttribute('aria-labelledby');
	});

	it('updates Slider.Label linkage when root id changes [sld-159]', async () => {
		const id = signal('first');
		const { fixture } = await render(
			`<div brnSliderRoot data-testid="root" [id]="id()" [defaultValue]="30"><div brnSliderLabel data-testid="label">Volume</div>${CONTROL(THUMB)}</div>`,
			{ imports, componentProperties: { id } },
		);
		id.set('second');
		fixture.detectChanges();
		expect(thumbInput()).toHaveAttribute('aria-labelledby', 'second-label');
		expect(screen.getByTestId('root')).toHaveAttribute('id', 'second');
		expect(screen.getByTestId('label')).toHaveAttribute('id', 'second-label');
		expect(screen.getByTestId('root')).toHaveAttribute('aria-labelledby', 'second-label');
	});

	it('Field.Description [sld-160]', async () => {
		await render(
			`<div brnField><div brnSliderRoot data-testid="slider" aria-describedby="external-description"><div brnSliderControl></div></div><p brnFieldDescription data-testid="description"></p></div>`,
			{ imports },
		);
		expect(screen.getByTestId('slider')).toHaveAttribute(
			'aria-describedby',
			`external-description ${screen.getByTestId('description').id}`,
		);
	});
});
