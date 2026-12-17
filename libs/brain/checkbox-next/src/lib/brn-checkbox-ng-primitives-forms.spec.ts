import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { disabled, form, FormField, validate } from '@angular/forms/signals';
import { fireEvent, render, screen } from '@testing-library/angular';
import { BrnCheckboxImports } from '../index';

describe('BrnCheckbox, ng-primitives checkbox-forms: template-driven forms', () => {
	it('reflects the initial [(ngModel)] value [ngcb-6, old-cb-5]', async () => {
		const view = await render(`<brn-checkbox [(ngModel)]="value" />`, {
			imports: [...BrnCheckboxImports, FormsModule],
			componentProperties: { value: true },
		});
		await view.fixture.whenStable();
		view.detectChanges();
		expect(screen.getByRole('checkbox')).toHaveAttribute('aria-checked', 'true');
	});

	it('binds with [(ngModel)] two-way on click [ngcb-7, old-cb-4]', async () => {
		const ngModelChange = vi.fn();
		const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
		try {
			const view = await render(`<brn-checkbox [(ngModel)]="value" (ngModelChange)="ngModelChange($event)" />`, {
				imports: [...BrnCheckboxImports, FormsModule],
				componentProperties: { value: false, ngModelChange },
			});
			await view.fixture.whenStable();
			const el = screen.getByRole('checkbox');
			expect(el).toHaveAttribute('aria-checked', 'false');

			fireEvent.click(el);
			await view.fixture.whenStable();
			expect(el).toHaveAttribute('aria-checked', 'true');
			expect(ngModelChange).toHaveBeenCalledTimes(1);
			expect(ngModelChange).toHaveBeenLastCalledWith(true);

			await view.rerender({ componentProperties: { value: false, ngModelChange } });
			await view.fixture.whenStable();
			view.detectChanges();
			expect(el).toHaveAttribute('aria-checked', 'false');
			expect(ngModelChange).toHaveBeenCalledTimes(1);
			expect(consoleError).not.toHaveBeenCalled();
		} finally {
			consoleError.mockRestore();
		}
	});
});

describe('BrnCheckbox, ng-primitives checkbox-forms: reactive forms', () => {
	const imports = [...BrnCheckboxImports, ReactiveFormsModule];

	it('reflects the initial form control value [ngcb-8]', async () => {
		const formControl = new FormControl(true);
		await render(`<brn-checkbox [formControl]="formControl" />`, { imports, componentProperties: { formControl } });
		expect(screen.getByRole('checkbox')).toHaveAttribute('aria-checked', 'true');
		expect(formControl.value).toBe(true);
	});

	it('updates the form control on click and the DOM on setValue [ngcb-9]', async () => {
		const formControl = new FormControl(false);
		const view = await render(`<brn-checkbox [formControl]="formControl" />`, {
			imports,
			componentProperties: { formControl },
		});
		const el = screen.getByRole('checkbox');
		fireEvent.click(el);
		expect(formControl.value).toBe(true);
		expect(el).toHaveAttribute('aria-checked', 'true');
		formControl.setValue(false);
		view.detectChanges();
		expect(el).toHaveAttribute('aria-checked', 'false');
	});

	it('reflects the disabled state from the form control [ngcb-10]', async () => {
		const formControl = new FormControl(false);
		const view = await render(`<brn-checkbox [formControl]="formControl" />`, {
			imports,
			componentProperties: { formControl },
		});
		expect(screen.getByRole('checkbox')).not.toHaveAttribute('data-disabled');
		formControl.disable();
		view.detectChanges();
		expect(screen.getByRole('checkbox')).toHaveAttribute('data-disabled', '');
		expect(screen.getByRole('checkbox')).toBeDisabled();
	});

	it('does not toggle while the form control is disabled [ngcb-11, old-cb-7]', async () => {
		const formControl = new FormControl({ value: false, disabled: true });
		const view = await render(`<brn-checkbox [formControl]="formControl" />`, {
			imports,
			componentProperties: { formControl },
		});
		await view.fixture.whenStable();
		const el = screen.getByRole('checkbox');
		fireEvent.click(el);
		expect(formControl.value).toBe(false);
		expect(el).toHaveAttribute('aria-checked', 'false');

		formControl.enable();
		view.detectChanges();
		fireEvent.click(el);
		expect(formControl.value).toBe(true);
		expect(el).toHaveAttribute('aria-checked', 'true');
	});

	it('marks the control as touched on focusout [ngcb-12]', async () => {
		const formControl = new FormControl(false);
		const view = await render(`<brn-checkbox [formControl]="formControl" />`, {
			imports,
			componentProperties: { formControl },
		});
		expect(formControl.touched).toBe(false);
		fireEvent.focusIn(screen.getByRole('checkbox'));
		fireEvent.focusOut(screen.getByRole('checkbox'));
		view.detectChanges();
		expect(formControl.touched).toBe(true);
	});

	it('clears the checked state when the control is reset [ngcb-13]', async () => {
		const formControl = new FormControl(true);
		const view = await render(`<brn-checkbox [formControl]="formControl" />`, {
			imports,
			componentProperties: { formControl },
		});
		expect(screen.getByRole('checkbox')).toHaveAttribute('aria-checked', 'true');
		formControl.reset();
		view.detectChanges();
		expect(formControl.value).toBeNull();
		expect(screen.getByRole('checkbox')).toHaveAttribute('aria-checked', 'false');
	});

	it('emits checkedChange for a click and not for a value the form sets [ng-cb-1, old-cb-1, old-cb-2, old-cb-3]', async () => {
		const formControl = new FormControl(false);
		const change = vi.fn();
		const view = await render(`<brn-checkbox [formControl]="formControl" (checkedChange)="change($event)" />`, {
			imports,
			componentProperties: { formControl, change },
		});
		formControl.setValue(true);
		view.detectChanges();
		expect(change).not.toHaveBeenCalled();
		fireEvent.click(screen.getByRole('checkbox'));
		expect(change).toHaveBeenLastCalledWith(false);
		fireEvent.click(screen.getByRole('checkbox'));
		expect(change).toHaveBeenLastCalledWith(true);
		expect(change).toHaveBeenCalledTimes(2);
	});

	it('does not loop writeValue back through onChange (regression) [ngcb-14, ng-cb-1, old-cb-1]', async () => {
		const formControl = new FormControl(false);
		const view = await render(`<brn-checkbox [formControl]="formControl" />`, {
			imports,
			componentProperties: { formControl },
		});
		const spy = vi.fn();
		formControl.valueChanges.subscribe(spy);
		formControl.setValue(true);
		view.detectChanges();
		expect(spy).toHaveBeenCalledTimes(1);
		expect(spy).toHaveBeenCalledWith(true);
	});
});

const initial = { enabled: false };

@Component({
	imports: [BrnCheckboxImports, FormField],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-checkbox [formField]="f.enabled" />
	`,
})
class SignalFormHost {
	public readonly isDisabled = signal(false);
	public readonly model = signal({ enabled: initial.enabled });
	public readonly f = form(this.model, (path) => {
		disabled(path.enabled, () => this.isDisabled());
		validate(path.enabled, ({ value }) => (value() ? undefined : { kind: 'mustEnable' }));
	});
}

function renderHost(enabled = false) {
	initial.enabled = enabled;
	return render(SignalFormHost);
}

describe('BrnCheckbox, ng-primitives checkbox-signal-forms', () => {
	it('reflects the initial field value [ngcb-44]', async () => {
		const view = await renderHost(true);
		expect(screen.getByRole('checkbox')).toHaveAttribute('aria-checked', 'true');
		expect(view.fixture.componentInstance.f.enabled().value()).toBe(true);
	});

	it('updates the model on click and the DOM on a model change [ngcb-45]', async () => {
		const view = await renderHost();
		const el = screen.getByRole('checkbox');
		fireEvent.click(el);
		await view.fixture.whenStable();
		expect(view.fixture.componentInstance.model().enabled).toBe(true);
		expect(el).toHaveAttribute('aria-checked', 'true');

		view.fixture.componentInstance.model.set({ enabled: false });
		await view.fixture.whenStable();
		view.detectChanges();
		expect(el).toHaveAttribute('aria-checked', 'false');
	});

	it('reflects the disabled state from the field [ngcb-46]', async () => {
		const view = await renderHost();
		expect(screen.getByRole('checkbox')).not.toHaveAttribute('data-disabled');
		view.fixture.componentInstance.isDisabled.set(true);
		await view.fixture.whenStable();
		view.detectChanges();
		expect(screen.getByRole('checkbox')).toHaveAttribute('data-disabled', '');
	});

	it('does not toggle while the field is disabled [ngcb-47]', async () => {
		const view = await renderHost();
		const el = screen.getByRole('checkbox');
		view.fixture.componentInstance.isDisabled.set(true);
		await view.fixture.whenStable();
		view.detectChanges();
		fireEvent.click(el);
		await view.fixture.whenStable();
		expect(view.fixture.componentInstance.model().enabled).toBe(false);
		expect(el).toHaveAttribute('aria-checked', 'false');

		view.fixture.componentInstance.isDisabled.set(false);
		await view.fixture.whenStable();
		view.detectChanges();
		fireEvent.click(el);
		await view.fixture.whenStable();
		expect(view.fixture.componentInstance.model().enabled).toBe(true);
		expect(el).toHaveAttribute('aria-checked', 'true');
	});

	it('marks the field as touched on focusout [ngcb-48]', async () => {
		const view = await renderHost();
		expect(view.fixture.componentInstance.f.enabled().touched()).toBe(false);
		fireEvent.focusIn(screen.getByRole('checkbox'));
		fireEvent.focusOut(screen.getByRole('checkbox'));
		await view.fixture.whenStable();
		expect(view.fixture.componentInstance.f.enabled().touched()).toBe(true);
	});

	it('reports validation errors from the field [ngcb-49]', async () => {
		const view = await renderHost();
		const field = view.fixture.componentInstance.f.enabled;
		expect(field().invalid()).toBe(true);
		expect(field().errors()[0]?.kind).toBe('mustEnable');
		fireEvent.click(screen.getByRole('checkbox'));
		await view.fixture.whenStable();
		expect(field().valid()).toBe(true);
	});

	it('clears the touched and dirty state on reset [ngcb-50]', async () => {
		const view = await renderHost();
		const field = view.fixture.componentInstance.f.enabled;
		fireEvent.click(screen.getByRole('checkbox'));
		fireEvent.focusIn(screen.getByRole('checkbox'));
		fireEvent.focusOut(screen.getByRole('checkbox'));
		await view.fixture.whenStable();
		expect(field().dirty()).toBe(true);
		expect(field().touched()).toBe(true);
		view.detectChanges();
		expect(screen.getByRole('checkbox')).toHaveAttribute('data-dirty', '');
		expect(screen.getByRole('checkbox')).toHaveAttribute('data-touched', '');
		field().reset();
		await view.fixture.whenStable();
		view.detectChanges();
		expect(field().dirty()).toBe(false);
		expect(field().touched()).toBe(false);
		expect(screen.getByRole('checkbox')).not.toHaveAttribute('data-dirty');
		expect(screen.getByRole('checkbox')).not.toHaveAttribute('data-touched');
	});

	it('binds a group to a string array control [ng-cb-15]', async () => {
		const formControl = new FormControl<string[]>(['b']);
		const view = await render(
			`<div brnCheckboxGroup [formControl]="formControl"><brn-checkbox value="a" /><brn-checkbox value="b" /></div>`,
			{ imports: [...BrnCheckboxImports, ReactiveFormsModule], componentProperties: { formControl } },
		);
		const [a, b] = screen.getAllByRole('checkbox');
		expect(b).toHaveAttribute('aria-checked', 'true');
		fireEvent.click(a as HTMLElement);
		expect(formControl.value).toEqual(['b', 'a']);
		expect(formControl.dirty).toBe(true);
		formControl.setValue(['a']);
		view.detectChanges();
		expect(a).toHaveAttribute('aria-checked', 'true');
		expect(b).toHaveAttribute('aria-checked', 'false');
		formControl.disable();
		view.detectChanges();
		expect(a).toBeDisabled();
		expect(screen.getByRole('group')).toHaveAttribute('data-disabled', '');
	});
});
