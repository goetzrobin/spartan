import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { disabled, form, FormField, validate } from '@angular/forms/signals';
import { fireEvent, render, screen } from '@testing-library/angular';
import { BrnSliderImports } from '../index';
import { inputs, thumbInput } from './brn-slider-testing.test';

type Shape = 'single' | 'range';

const SHAPES = {
	single: { start: 30, moved: 31, set: 60, thumbs: 1 },
	range: { start: [30, 70], moved: [31, 70], set: [40, 60], thumbs: 2 },
} as const;

const now = () => inputs().map((input) => Number(input.getAttribute('aria-valuenow')));
const asList = (value: number | readonly number[]) => (typeof value === 'number' ? [value] : value);
const control = (thumbs: number) => `<div brnSliderControl>${'<div brnSliderThumb></div>'.repeat(thumbs)}</div>`;

const ids = {
	single: {
		ngModel: ['[ngsld-111]', '[ngsld-112]'],
		reactive: ['[ngsld-113]', '[ngsld-114]', '[ngsld-115]', '[ngsld-116]', '[ngsld-117]', '[ngsld-118]'],
		signal: ['[ngsld-155]', '[ngsld-156]', '[ngsld-157]', '[ngsld-158]', '[ngsld-159]', '[ngsld-160]'],
	},
	range: {
		ngModel: ['[ngsld-7]', '[ngsld-8]'],
		reactive: ['[ngsld-9]', '[ngsld-10]', '[ngsld-11]', '[ngsld-12]', '[ngsld-13]', '[ngsld-14]'],
		signal: ['[ngsld-101]', '[ngsld-102]', '[ngsld-103]', '[ngsld-104]', '[ngsld-105]', '[ngsld-106]'],
	},
} as const;

const initial: { value: number | readonly number[] } = { value: 30 };

@Component({
	imports: [BrnSliderImports, FormField],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSliderRoot [formField]="f.level">
			<div brnSliderControl>
				@for (entry of thumbs; track $index) {
					<div brnSliderThumb></div>
				}
			</div>
		</div>
	`,
})
class SignalFormHost {
	public readonly thumbs = asList(initial.value);
	public readonly isDisabled = signal(false);
	public readonly model = signal<{ level: number | readonly number[] }>({ level: initial.value });
	public readonly f = form(this.model, (path) => {
		disabled(path.level, () => this.isDisabled());
		validate(path.level, ({ value }) =>
			asList(value()).every((entry) => entry >= 50) ? undefined : { kind: 'tooLow' },
		);
	});
}

for (const shape of ['single', 'range'] as const satisfies readonly Shape[]) {
	const { start, moved, set, thumbs } = SHAPES[shape];

	describe(`BrnSlider ${shape}, ng-primitives forms: template-driven`, () => {
		const [reflects, binds] = ids[shape].ngModel;

		it(`reflects the initial [(ngModel)] value ${reflects}`, async () => {
			const view = await render(`<div brnSliderRoot [(ngModel)]="value">${control(thumbs)}</div>`, {
				imports: [...BrnSliderImports, FormsModule],
				componentProperties: { value: start },
			});
			await view.fixture.whenStable();
			view.detectChanges();
			expect(now()).toEqual(asList(start));
		});

		it(`binds with [(ngModel)] two-way on keyboard interaction ${binds}`, async () => {
			const change = vi.fn();
			const view = await render(
				`<div brnSliderRoot [(ngModel)]="value" (ngModelChange)="change($event)">${control(thumbs)}</div>`,
				{ imports: [...BrnSliderImports, FormsModule], componentProperties: { value: start, change } },
			);
			await view.fixture.whenStable();
			fireEvent.keyDown(thumbInput(0), { key: 'ArrowRight' });
			await view.fixture.whenStable();
			expect(change).toHaveBeenLastCalledWith(moved);
			expect(now()).toEqual(asList(moved));
			await view.rerender({ componentProperties: { value: start, change } });
			await view.fixture.whenStable();
			view.detectChanges();
			expect(now()).toEqual(asList(start));
		});
	});

	describe(`BrnSlider ${shape}, ng-primitives forms: reactive`, () => {
		const [reflects, updates, disabledState, noKeys, touched, noLoop] = ids[shape].reactive;
		const imports = [...BrnSliderImports, ReactiveFormsModule];
		const host = (formControl: FormControl) =>
			render(`<div brnSliderRoot data-testid="root" [formControl]="formControl">${control(thumbs)}</div>`, {
				imports,
				componentProperties: { formControl },
			});

		it(`reflects the initial form control value ${reflects}`, async () => {
			const formControl = new FormControl<number | readonly number[]>(start);
			await host(formControl);
			expect(now()).toEqual(asList(start));
		});

		it(`updates the form control on keyboard and the DOM on setValue ${updates}`, async () => {
			const formControl = new FormControl<number | readonly number[]>(start);
			const view = await host(formControl);
			fireEvent.keyDown(thumbInput(0), { key: 'ArrowRight' });
			expect(formControl.value).toEqual(moved);
			formControl.setValue(set);
			view.detectChanges();
			expect(now()).toEqual(asList(set));
		});

		it(`reflects the disabled state from the form control ${disabledState}`, async () => {
			const formControl = new FormControl<number | readonly number[]>(start);
			const view = await host(formControl);
			expect(screen.getByTestId('root')).not.toHaveAttribute('data-disabled');
			formControl.disable();
			view.detectChanges();
			expect(screen.getByTestId('root')).toHaveAttribute('data-disabled', '');
			expect(thumbInput(0)).toBeDisabled();
		});

		it(`does not respond to the keyboard while the form control is disabled ${noKeys}`, async () => {
			const formControl = new FormControl<number | readonly number[]>(start);
			const view = await host(formControl);
			formControl.disable();
			view.detectChanges();
			fireEvent.keyDown(thumbInput(0), { key: 'ArrowRight' });
			expect(formControl.value).toEqual(start);
		});

		it(`marks the control as touched on focusout ${touched}`, async () => {
			const formControl = new FormControl<number | readonly number[]>(start);
			await host(formControl);
			expect(formControl.touched).toBe(false);
			fireEvent.focusIn(thumbInput(0));
			fireEvent.focusOut(thumbInput(0));
			expect(formControl.touched).toBe(true);
		});

		it(`does not loop writeValue back through onChange (regression) ${noLoop}`, async () => {
			const formControl = new FormControl<number | readonly number[]>(start);
			const view = await host(formControl);
			const spy = vi.fn();
			formControl.valueChanges.subscribe(spy);
			formControl.setValue(set);
			view.detectChanges();
			expect(spy).toHaveBeenCalledTimes(1);
			expect(spy).toHaveBeenCalledWith(set);
		});
	});

	describe(`BrnSlider ${shape}, ng-primitives forms: signal forms`, () => {
		const [reflects, updates, disabledState, noKeys, touched, errors] = ids[shape].signal;
		const renderHost = (value: number | readonly number[] = start) => {
			initial.value = value;
			return render(SignalFormHost);
		};

		it(`reflects the initial field value ${reflects}`, async () => {
			const view = await renderHost();
			expect(now()).toEqual(asList(start));
			expect(view.fixture.componentInstance.f.level().value()).toEqual(start);
		});

		it(`updates the model on keyboard and the DOM on a model change ${updates}`, async () => {
			const view = await renderHost();
			fireEvent.keyDown(thumbInput(0), { key: 'ArrowRight' });
			await view.fixture.whenStable();
			expect(view.fixture.componentInstance.model().level).toEqual(moved);
			view.fixture.componentInstance.model.set({ level: set });
			await view.fixture.whenStable();
			view.detectChanges();
			expect(now()).toEqual(asList(set));
		});

		it(`reflects the disabled state from the field ${disabledState}`, async () => {
			const view = await renderHost();
			view.fixture.componentInstance.isDisabled.set(true);
			await view.fixture.whenStable();
			view.detectChanges();
			expect(thumbInput(0)).toBeDisabled();
		});

		it(`does not respond to the keyboard while the field is disabled ${noKeys}`, async () => {
			const view = await renderHost();
			view.fixture.componentInstance.isDisabled.set(true);
			await view.fixture.whenStable();
			view.detectChanges();
			fireEvent.keyDown(thumbInput(0), { key: 'ArrowRight' });
			await view.fixture.whenStable();
			expect(view.fixture.componentInstance.model().level).toEqual(start);
		});

		it(`marks the field as touched on focusout ${touched}`, async () => {
			const view = await renderHost();
			expect(view.fixture.componentInstance.f.level().touched()).toBe(false);
			fireEvent.focusIn(thumbInput(0));
			fireEvent.focusOut(thumbInput(0));
			await view.fixture.whenStable();
			expect(view.fixture.componentInstance.f.level().touched()).toBe(true);
		});

		it(`reports validation errors from the field ${errors}`, async () => {
			const view = await renderHost();
			const field = view.fixture.componentInstance.f.level;
			expect(field().invalid()).toBe(true);
			expect(field().errors()[0]?.kind).toBe('tooLow');
			view.fixture.componentInstance.model.set({ level: typeof start === 'number' ? 60 : [60, 70] });
			await view.fixture.whenStable();
			expect(field().valid()).toBe(true);
		});
	});
}
