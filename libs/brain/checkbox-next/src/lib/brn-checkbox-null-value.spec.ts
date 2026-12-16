import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { form, FormField } from '@angular/forms/signals';
import { render, screen } from '@testing-library/angular';
import { BrnCheckboxImports } from '../index';

interface Options {
	readonly on: boolean | null | undefined;
}

@Component({
	imports: [BrnCheckboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-checkbox [checked]="options()?.on" defaultChecked></brn-checkbox>
	`,
})
class NullHost {
	public readonly options = signal<Options | null>(null);
}

@Component({
	imports: [BrnCheckboxImports, FormField],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-checkbox [formField]="fields.on" defaultChecked></brn-checkbox>
	`,
})
class SignalFormHost {
	public readonly model = signal<{ on: boolean | null }>({ on: true });
	public readonly fields = form(this.model);
}

@Component({
	imports: [BrnCheckboxImports, FormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-checkbox [ngModel]="on()" defaultChecked></brn-checkbox>
	`,
})
class NgModelHost {
	public readonly on = signal<boolean | null>(true);
}

const state = (): string | null => screen.getByRole('checkbox').getAttribute('aria-checked');

describe('BrnCheckbox: [checked] with null', () => {
	it.each([null, { on: null }, { on: undefined }])('is not set with %j, so defaultChecked applies', async (options) => {
		const view = await render(NullHost);
		view.fixture.componentInstance.options.set(options);
		view.detectChanges();
		expect(state()).toBe('true');
	});

	it('takes the value that comes after null', async () => {
		const view = await render(NullHost);
		view.fixture.componentInstance.options.set({ on: false });
		view.detectChanges();
		expect(state()).toBe('false');
		view.fixture.componentInstance.options.set({ on: true });
		view.detectChanges();
		expect(state()).toBe('true');
	});

	it('keeps the last value and goes back to the user when null comes after it', async () => {
		const view = await render(NullHost);
		for (const on of [true, false]) {
			view.fixture.componentInstance.options.set({ on });
			view.detectChanges();
			view.fixture.componentInstance.options.set(null);
			view.detectChanges();
			expect(state()).toBe(String(on));
		}
		screen.getByRole('checkbox').click();
		view.detectChanges();
		expect(state()).toBe('true');
	});
});

describe('BrnCheckbox: null from a form', () => {
	it('clears the control when a reactive form is reset', async () => {
		const formControl = new FormControl<boolean | null>(true);
		const view = await render(`<brn-checkbox [formControl]="formControl" defaultChecked></brn-checkbox>`, {
			imports: [...BrnCheckboxImports, ReactiveFormsModule],
			componentProperties: { formControl },
		});
		expect(state()).toBe('true');
		formControl.reset();
		view.detectChanges();
		expect(formControl.value).toBeNull();
		expect(state()).toBe('false');
	});

	it('clears the control when the model of a signal form gets null', async () => {
		const view = await render(SignalFormHost);
		await view.fixture.whenStable();
		expect(state()).toBe('true');
		view.fixture.componentInstance.model.set({ on: null });
		view.detectChanges();
		await view.fixture.whenStable();
		expect(state()).toBe('false');
	});

	it('clears the control when ngModel gets null', async () => {
		const view = await render(NgModelHost);
		await view.fixture.whenStable();
		expect(state()).toBe('true');
		view.fixture.componentInstance.on.set(null);
		view.detectChanges();
		await view.fixture.whenStable();
		view.detectChanges();
		expect(state()).toBe('false');
	});
});
