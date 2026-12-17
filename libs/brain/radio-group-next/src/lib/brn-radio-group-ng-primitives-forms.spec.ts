import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { disabled, form, FormField, required } from '@angular/forms/signals';
import { fireEvent, render, screen } from '@testing-library/angular';
import { BrnRadioGroupImports } from '../index';
import { checked, group, radios, tabIndexes } from './brn-radio-group-testing.test';

const TWO = `<brn-radio value="1">One</brn-radio><brn-radio value="2">Two</brn-radio>`;
const REACTIVE = `<div brnRadioGroup [formControl]="formControl">${TWO}</div>`;

describe('BrnRadioGroup, ng-primitives radio-forms: template-driven forms', () => {
	const imports = [...BrnRadioGroupImports, FormsModule];

	it('reflects the initial [(ngModel)] value [ngrg-5]', async () => {
		const view = await render(`<div brnRadioGroup [(ngModel)]="value">${TWO}</div>`, {
			imports,
			componentProperties: { value: '1' },
		});
		await view.fixture.whenStable();
		view.detectChanges();
		expect(checked()).toEqual(['true', 'false']);
		expect(screen.getByRole('radio', { name: 'One' })).toHaveAttribute('data-checked', '');
	});

	it('binds with [(ngModel)] two-way on selection [ngrg-6]', async () => {
		const ngModelChange = vi.fn();
		const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
		try {
			const view = await render(
				`<div brnRadioGroup [(ngModel)]="value" (ngModelChange)="ngModelChange($event)">${TWO}</div>`,
				{ imports, componentProperties: { value: null as string | null, ngModelChange } },
			);
			await view.fixture.whenStable();
			expect(checked()).toEqual(['false', 'false']);
			fireEvent.click(radios()[1] as HTMLElement);
			await view.fixture.whenStable();
			expect(checked()).toEqual(['false', 'true']);
			expect(ngModelChange).toHaveBeenCalledTimes(1);
			expect(ngModelChange).toHaveBeenLastCalledWith('2');
			await view.rerender({ componentProperties: { value: '1', ngModelChange } });
			await view.fixture.whenStable();
			view.detectChanges();
			expect(checked()).toEqual(['true', 'false']);
			expect(ngModelChange).toHaveBeenCalledTimes(1);
			expect(consoleError).not.toHaveBeenCalled();
		} finally {
			consoleError.mockRestore();
		}
	});
});

describe('BrnRadioGroup, ng-primitives radio-forms: reactive forms', () => {
	const imports = [...BrnRadioGroupImports, ReactiveFormsModule];

	it('reflects the initial form control value [ngrg-7]', async () => {
		const formControl = new FormControl('1');
		await render(REACTIVE, { imports, componentProperties: { formControl } });
		expect(checked()).toEqual(['true', 'false']);
		expect(formControl.value).toBe('1');
	});

	it('updates the form control on click and the DOM on setValue [ngrg-8]', async () => {
		const formControl = new FormControl<string | null>(null);
		const view = await render(REACTIVE, { imports, componentProperties: { formControl } });
		fireEvent.click(radios()[0] as HTMLElement);
		expect(formControl.value).toBe('1');
		expect(checked()).toEqual(['true', 'false']);
		formControl.setValue('2');
		view.detectChanges();
		expect(checked()).toEqual(['false', 'true']);
	});

	it('reflects the disabled state from the form control [ngrg-9]', async () => {
		const formControl = new FormControl<string | null>(null);
		const view = await render(REACTIVE, { imports, componentProperties: { formControl } });
		expect(group()).not.toHaveAttribute('data-disabled');
		formControl.disable();
		view.detectChanges();
		expect(group()).toHaveAttribute('data-disabled', '');
		expect(group()).toHaveAttribute('aria-disabled', 'true');
		for (const radio of radios()) expect(radio).toBeDisabled();
	});

	it('does not allow selection while the form control is disabled [ngrg-10]', async () => {
		const formControl = new FormControl<string | null>(null);
		const view = await render(REACTIVE, { imports, componentProperties: { formControl } });
		formControl.disable();
		view.detectChanges();
		fireEvent.click(radios()[0] as HTMLElement);
		expect(formControl.value).toBeNull();
		expect(checked()).toEqual(['false', 'false']);
		formControl.enable();
		view.detectChanges();
		fireEvent.click(radios()[0] as HTMLElement);
		expect(formControl.value).toBe('1');
		expect(checked()).toEqual(['true', 'false']);
	});

	it('does not roam focus with the keyboard while the form control is disabled [ngrg-11]', async () => {
		const formControl = new FormControl<string | null>(null);
		const view = await render(REACTIVE, { imports, componentProperties: { formControl } });
		const [one, two] = radios() as [HTMLElement, HTMLElement];
		fireEvent.click(one);
		one.focus();
		expect(one).toHaveFocus();
		formControl.disable();
		view.detectChanges();
		fireEvent.keyDown(one, { key: 'ArrowRight' });
		view.detectChanges();
		expect(two).not.toHaveFocus();
		expect(checked()).toEqual(['true', 'false']);
		expect(formControl.value).toBe('1');
	});

	it('marks the control as touched on focusout [ngrg-12]', async () => {
		const formControl = new FormControl<string | null>(null);
		const view = await render(REACTIVE, { imports, componentProperties: { formControl } });
		expect(formControl.touched).toBe(false);
		fireEvent.focusIn(radios()[0] as HTMLElement);
		fireEvent.focusOut(radios()[0] as HTMLElement);
		view.detectChanges();
		expect(formControl.touched).toBe(true);
		expect(group()).toHaveAttribute('data-touched', '');
	});

	it('clears the selection when the control is reset [ngrg-13]', async () => {
		const formControl = new FormControl<string | null>('1');
		const view = await render(REACTIVE, { imports, componentProperties: { formControl } });
		expect(checked()).toEqual(['true', 'false']);
		formControl.reset();
		view.detectChanges();
		expect(formControl.value).toBeNull();
		expect(checked()).toEqual(['false', 'false']);
	});

	it('gives the tab stop to the item writeValue checked [ngrg-14]', async () => {
		const formControl = new FormControl<string | null>('2');
		const view = await render(
			`<div brnRadioGroup [formControl]="formControl">${TWO}<brn-radio value="3">Three</brn-radio></div>`,
			{ imports, componentProperties: { formControl } },
		);
		await view.fixture.whenStable();
		expect(tabIndexes()).toEqual([-1, 0, -1]);
		formControl.setValue('3');
		view.detectChanges();
		await view.fixture.whenStable();
		expect(tabIndexes()).toEqual([-1, -1, 0]);
	});

	it('does not loop writeValue back through onChange (regression) [ngrg-15]', async () => {
		const formControl = new FormControl<string | null>(null);
		const view = await render(REACTIVE, { imports, componentProperties: { formControl } });
		const spy = vi.fn();
		formControl.valueChanges.subscribe(spy);
		formControl.setValue('1');
		view.detectChanges();
		expect(spy).toHaveBeenCalledTimes(1);
		expect(spy).toHaveBeenCalledWith('1');
	});

	it('leaves the touched state of a bound control to the form, which sets it on blur [ng-rg-11]', async () => {
		const formControl = new FormControl<string | null>(null);
		const view = await render(REACTIVE, { imports, componentProperties: { formControl } });
		const one = radios()[0] as HTMLElement;
		one.focus();
		fireEvent.click(one);
		expect(formControl.dirty).toBe(true);
		expect(formControl.touched).toBe(false);
		expect(group()).not.toHaveAttribute('data-touched');
		one.blur();
		view.detectChanges();
		expect(formControl.touched).toBe(true);
		expect(group()).toHaveAttribute('data-touched', '');
	});
});

@Component({
	imports: [BrnRadioGroupImports, FormField],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnRadioGroup [formField]="f.choice">
			<brn-radio value="1">One</brn-radio>
			<brn-radio value="2">Two</brn-radio>
		</div>
	`,
})
class SignalFormHost {
	public readonly isDisabled = signal(false);
	public readonly model = signal<{ choice: string | null }>({ choice: null });
	public readonly f = form(this.model, (path) => {
		disabled(path.choice, () => this.isDisabled());
		required(path.choice);
	});
}

describe('BrnRadioGroup, ng-primitives radio-signal-forms', () => {
	async function renderHost(choice: string | null = null) {
		const view = await render(SignalFormHost, { detectChangesOnRender: false });
		view.fixture.componentInstance.model.set({ choice });
		view.detectChanges();
		await view.fixture.whenStable();
		return view;
	}

	it('reflects the initial field value [ngrg-70]', async () => {
		const view = await renderHost('1');
		expect(checked()).toEqual(['true', 'false']);
		expect(view.fixture.componentInstance.f.choice().value()).toBe('1');
	});

	it('updates the model on click and the DOM on a model change [ngrg-71]', async () => {
		const view = await renderHost();
		fireEvent.click(radios()[0] as HTMLElement);
		await view.fixture.whenStable();
		expect(view.fixture.componentInstance.model().choice).toBe('1');
		expect(checked()).toEqual(['true', 'false']);
		view.fixture.componentInstance.model.set({ choice: '2' });
		await view.fixture.whenStable();
		expect(checked()).toEqual(['false', 'true']);
	});

	it('reflects the disabled state from the field [ngrg-72]', async () => {
		const view = await renderHost();
		expect(group()).not.toHaveAttribute('data-disabled');
		view.fixture.componentInstance.isDisabled.set(true);
		await view.fixture.whenStable();
		expect(group()).toHaveAttribute('data-disabled', '');
	});

	it('does not allow selection while the field is disabled [ngrg-73]', async () => {
		const view = await renderHost();
		view.fixture.componentInstance.isDisabled.set(true);
		await view.fixture.whenStable();
		fireEvent.click(radios()[0] as HTMLElement);
		await view.fixture.whenStable();
		expect(view.fixture.componentInstance.model().choice).toBeNull();
		expect(checked()).toEqual(['false', 'false']);
		view.fixture.componentInstance.isDisabled.set(false);
		await view.fixture.whenStable();
		fireEvent.click(radios()[0] as HTMLElement);
		await view.fixture.whenStable();
		expect(view.fixture.componentInstance.model().choice).toBe('1');
		expect(checked()).toEqual(['true', 'false']);
	});

	it('does not roam focus with the keyboard while the field is disabled [ngrg-74]', async () => {
		const view = await renderHost();
		const [one, two] = radios() as [HTMLElement, HTMLElement];
		fireEvent.click(one);
		one.focus();
		await view.fixture.whenStable();
		expect(one).toHaveFocus();
		view.fixture.componentInstance.isDisabled.set(true);
		await view.fixture.whenStable();
		fireEvent.keyDown(one, { key: 'ArrowRight' });
		await view.fixture.whenStable();
		expect(two).not.toHaveFocus();
		expect(checked()).toEqual(['true', 'false']);
		expect(view.fixture.componentInstance.model().choice).toBe('1');
	});

	it('marks the field as touched on focusout [ngrg-75]', async () => {
		const view = await renderHost();
		expect(view.fixture.componentInstance.f.choice().touched()).toBe(false);
		fireEvent.focusIn(radios()[0] as HTMLElement);
		fireEvent.focusOut(radios()[0] as HTMLElement);
		await view.fixture.whenStable();
		expect(view.fixture.componentInstance.f.choice().touched()).toBe(true);
	});

	it('reports validation errors from the field [ngrg-76]', async () => {
		const view = await renderHost();
		const field = view.fixture.componentInstance.f.choice;
		expect(field().invalid()).toBe(true);
		expect(field().errors()[0]?.kind).toBe('required');
		fireEvent.click(radios()[0] as HTMLElement);
		await view.fixture.whenStable();
		expect(field().valid()).toBe(true);
	});
});
