import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { disabled, form, FormField, validate } from '@angular/forms/signals';
import { fireEvent, render, screen } from '@testing-library/angular';
import { BrnSwitchImports } from '../index';

describe('BrnSwitch, ng-primitives switch-forms: template-driven forms', () => {
	it('reflects the initial [(ngModel)] value [ngsw-5]', async () => {
		const view = await render(`<brn-switch [(ngModel)]="value" />`, {
			imports: [...BrnSwitchImports, FormsModule],
			componentProperties: { value: true },
		});
		await view.fixture.whenStable();
		view.detectChanges();
		expect(screen.getByRole('switch')).toHaveAttribute('aria-checked', 'true');
	});

	it('binds with [(ngModel)] two-way on click [ngsw-6]', async () => {
		const ngModelChange = vi.fn();
		const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
		try {
			const view = await render(`<brn-switch [(ngModel)]="value" (ngModelChange)="ngModelChange($event)" />`, {
				imports: [...BrnSwitchImports, FormsModule],
				componentProperties: { value: false, ngModelChange },
			});
			await view.fixture.whenStable();
			const el = screen.getByRole('switch');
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

describe('BrnSwitch, ng-primitives switch-forms: reactive forms', () => {
	const imports = [...BrnSwitchImports, ReactiveFormsModule];

	it('reflects the initial form control value [ngsw-7]', async () => {
		const formControl = new FormControl(true);
		await render(`<brn-switch [formControl]="formControl" />`, { imports, componentProperties: { formControl } });
		expect(screen.getByRole('switch')).toHaveAttribute('aria-checked', 'true');
		expect(formControl.value).toBe(true);
	});

	it('updates the form control on click and the DOM on setValue [ngsw-8]', async () => {
		const formControl = new FormControl(false);
		const view = await render(`<brn-switch [formControl]="formControl" />`, {
			imports,
			componentProperties: { formControl },
		});
		const el = screen.getByRole('switch');
		fireEvent.click(el);
		expect(formControl.value).toBe(true);
		expect(el).toHaveAttribute('aria-checked', 'true');
		formControl.setValue(false);
		view.detectChanges();
		expect(el).toHaveAttribute('aria-checked', 'false');
	});

	it('reflects the disabled state from the form control [ngsw-9]', async () => {
		const formControl = new FormControl(false);
		const view = await render(`<brn-switch [formControl]="formControl" />`, {
			imports,
			componentProperties: { formControl },
		});
		expect(screen.getByRole('switch')).not.toHaveAttribute('data-disabled');
		formControl.disable();
		view.detectChanges();
		expect(screen.getByRole('switch')).toHaveAttribute('data-disabled', '');
		expect(screen.getByRole('switch')).toBeDisabled();
	});

	it('does not toggle while the form control is disabled [ngsw-10]', async () => {
		const formControl = new FormControl({ value: false, disabled: true });
		const view = await render(`<brn-switch [formControl]="formControl" />`, {
			imports,
			componentProperties: { formControl },
		});
		await view.fixture.whenStable();
		const el = screen.getByRole('switch');
		fireEvent.click(el);
		expect(formControl.value).toBe(false);
		expect(el).toHaveAttribute('aria-checked', 'false');

		formControl.enable();
		view.detectChanges();
		fireEvent.click(el);
		expect(formControl.value).toBe(true);
		expect(el).toHaveAttribute('aria-checked', 'true');
	});

	it('marks the control as touched on focusout [ngsw-11]', async () => {
		const formControl = new FormControl(false);
		const view = await render(`<brn-switch [formControl]="formControl" />`, {
			imports,
			componentProperties: { formControl },
		});
		expect(formControl.touched).toBe(false);
		fireEvent.focusIn(screen.getByRole('switch'));
		fireEvent.focusOut(screen.getByRole('switch'));
		view.detectChanges();
		expect(formControl.touched).toBe(true);
	});

	it('does not loop writeValue back through onChange (regression) [ngsw-12]', async () => {
		const formControl = new FormControl(false);
		const view = await render(`<brn-switch [formControl]="formControl" />`, {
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
	imports: [BrnSwitchImports, FormField],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-switch [formField]="f.enabled" />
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

describe('BrnSwitch, ng-primitives switch-signal-forms', () => {
	it('reflects the initial field value [ngsw-42]', async () => {
		const view = await renderHost(true);
		expect(screen.getByRole('switch')).toHaveAttribute('aria-checked', 'true');
		expect(view.fixture.componentInstance.f.enabled().value()).toBe(true);
	});

	it('updates the model on click and the DOM on a model change [ngsw-43]', async () => {
		const view = await renderHost();
		const el = screen.getByRole('switch');
		fireEvent.click(el);
		await view.fixture.whenStable();
		expect(view.fixture.componentInstance.model().enabled).toBe(true);
		expect(el).toHaveAttribute('aria-checked', 'true');

		view.fixture.componentInstance.model.set({ enabled: false });
		await view.fixture.whenStable();
		view.detectChanges();
		expect(el).toHaveAttribute('aria-checked', 'false');
	});

	it('reflects the disabled state from the field [ngsw-44]', async () => {
		const view = await renderHost();
		expect(screen.getByRole('switch')).not.toHaveAttribute('data-disabled');
		view.fixture.componentInstance.isDisabled.set(true);
		await view.fixture.whenStable();
		view.detectChanges();
		expect(screen.getByRole('switch')).toHaveAttribute('data-disabled', '');
	});

	it('does not toggle while the field is disabled [ngsw-45]', async () => {
		const view = await renderHost();
		const el = screen.getByRole('switch');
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

	it('marks the field as touched on focusout [ngsw-46]', async () => {
		const view = await renderHost();
		expect(view.fixture.componentInstance.f.enabled().touched()).toBe(false);
		fireEvent.focusIn(screen.getByRole('switch'));
		fireEvent.focusOut(screen.getByRole('switch'));
		await view.fixture.whenStable();
		expect(view.fixture.componentInstance.f.enabled().touched()).toBe(true);
	});

	it('reports validation errors from the field [ngsw-47]', async () => {
		const view = await renderHost();
		const field = view.fixture.componentInstance.f.enabled;
		expect(field().invalid()).toBe(true);
		expect(field().errors()[0]?.kind).toBe('mustEnable');
		fireEvent.click(screen.getByRole('switch'));
		await view.fixture.whenStable();
		expect(field().valid()).toBe(true);
	});
});
