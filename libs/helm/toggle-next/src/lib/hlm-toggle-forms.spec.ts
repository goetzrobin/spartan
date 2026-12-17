import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { fireEvent, render } from '@testing-library/angular';
import { HlmToggle } from './hlm-toggle';

describe('HlmToggle in template-driven forms', () => {
	it('binds with [(ngModel)] two-way [ngtgl-4]', async () => {
		const ngModelChange = vi.fn();
		const { getByRole, fixture, rerender } = await render(
			`<button hlmToggle [(ngModel)]="value" (ngModelChange)="ngModelChange($event)">Toggle</button>`,
			{ imports: [HlmToggle, FormsModule], componentProperties: { value: false, ngModelChange } },
		);
		const button = getByRole('button');

		await fixture.whenStable();
		expect(button).toHaveAttribute('aria-pressed', 'false');

		fireEvent.click(button);
		await fixture.whenStable();
		expect(button).toHaveAttribute('aria-pressed', 'true');
		expect(ngModelChange).toHaveBeenCalledTimes(1);
		expect(ngModelChange).toHaveBeenLastCalledWith(true);

		await rerender({ componentProperties: { value: false, ngModelChange } });
		await fixture.whenStable();
		expect(button).toHaveAttribute('aria-pressed', 'false');
		expect(ngModelChange).toHaveBeenCalledTimes(1);
	});

	it('respects [disabled] in template-driven forms [ngtgl-5]', async () => {
		const { getByRole, fixture } = await render(
			`<button hlmToggle [(ngModel)]="value" [disabled]="true">Toggle</button>`,
			{ imports: [HlmToggle, FormsModule], componentProperties: { value: false } },
		);
		const button = getByRole('button');
		await fixture.whenStable();
		fireEvent.click(button);
		await fixture.whenStable();
		expect(button).toHaveAttribute('aria-pressed', 'false');
		expect(button).toBeDisabled();
		expect(button).toHaveAttribute('data-disabled', '');
	});
});

describe('HlmToggle in reactive forms', () => {
	it('reflects initial form control value [ngtgl-6]', async () => {
		const formControl = new FormControl(true);
		const { getByRole } = await render(`<button hlmToggle [formControl]="formControl">Toggle</button>`, {
			imports: [HlmToggle, ReactiveFormsModule],
			componentProperties: { formControl },
		});
		const button = getByRole('button');
		expect(button).toHaveAttribute('aria-pressed', 'true');
		expect(button).toHaveAttribute('data-pressed', '');
		expect(formControl.value).toBe(true);
	});

	it('the form control value wins over defaultPressed', async () => {
		const formControl = new FormControl(false);
		const { getByRole } = await render(`<button hlmToggle [formControl]="formControl" defaultPressed>Toggle</button>`, {
			imports: [HlmToggle, ReactiveFormsModule],
			componentProperties: { formControl },
		});
		expect(getByRole('button')).toHaveAttribute('aria-pressed', 'false');
	});

	it('updates form control on click and DOM on setValue [ngtgl-7]', async () => {
		const formControl = new FormControl(false);
		const { getByRole, fixture } = await render(`<button hlmToggle [formControl]="formControl">Toggle</button>`, {
			imports: [HlmToggle, ReactiveFormsModule],
			componentProperties: { formControl },
		});
		const button = getByRole('button');

		fireEvent.click(button);
		expect(formControl.value).toBe(true);
		await fixture.whenStable();
		expect(button).toHaveAttribute('aria-pressed', 'true');

		formControl.setValue(false);
		fixture.detectChanges();
		expect(button).toHaveAttribute('aria-pressed', 'false');
	});

	it('reflects disabled state from form control [ngtgl-8]', async () => {
		const formControl = new FormControl(false);
		const { getByRole, fixture } = await render(`<button hlmToggle [formControl]="formControl">Toggle</button>`, {
			imports: [HlmToggle, ReactiveFormsModule],
			componentProperties: { formControl },
		});
		const button = getByRole('button');
		formControl.disable();
		fixture.detectChanges();
		expect(button).toBeDisabled();
		expect(button).toHaveAttribute('data-disabled', '');

		fireEvent.click(button);
		fixture.detectChanges();
		expect(formControl.value).toBe(false);

		formControl.enable();
		fixture.detectChanges();
		expect(button).toBeEnabled();
		expect(button).not.toHaveAttribute('data-disabled');
	});

	it('does not loop writeValue back through onChange (regression) [ngtgl-9]', async () => {
		const formControl = new FormControl(false);
		const spy = vi.fn();
		formControl.valueChanges.subscribe(spy);

		const { fixture } = await render(`<button hlmToggle [formControl]="formControl">Toggle</button>`, {
			imports: [HlmToggle, ReactiveFormsModule],
			componentProperties: { formControl },
		});

		expect(spy).not.toHaveBeenCalled();

		formControl.setValue(true);
		fixture.detectChanges();

		expect(spy).toHaveBeenCalledTimes(1);
		expect(spy).toHaveBeenCalledWith(true);
	});

	it('does not report a cancelled change to the form control', async () => {
		const formControl = new FormControl(false);
		const { getByRole, fixture } = await render(
			`<button hlmToggle [formControl]="formControl" (pressedChangeDetails)="$event.cancel()">Toggle</button>`,
			{ imports: [HlmToggle, ReactiveFormsModule], componentProperties: { formControl } },
		);
		fireEvent.click(getByRole('button'));
		await fixture.whenStable();
		expect(formControl.value).toBe(false);
		expect(formControl.dirty).toBe(false);
		expect(getByRole('button')).toHaveAttribute('aria-pressed', 'false');
	});

	it('marks the form control as touched when focus leaves the toggle', async () => {
		const formControl = new FormControl(false);
		const { getByRole } = await render(`<button hlmToggle [formControl]="formControl">Toggle</button>`, {
			imports: [HlmToggle, ReactiveFormsModule],
			componentProperties: { formControl },
		});
		expect(formControl.touched).toBe(false);
		getByRole('button').focus();
		fireEvent.focusOut(getByRole('button'));
		expect(formControl.touched).toBe(true);
	});

	it('a value the form writes while a change is being asked about does not cancel that change', async () => {
		const formControl = new FormControl(false);
		const changes: boolean[] = [];
		const { getByRole, fixture } = await render(
			`<button hlmToggle [formControl]="formControl" (pressedChange)="changes.push($event)"
				(pressedChangeDetails)="formControl.setValue(false)">Toggle</button>`,
			{ imports: [HlmToggle, ReactiveFormsModule], componentProperties: { formControl, changes } },
		);
		fireEvent.click(getByRole('button'));
		await fixture.whenStable();
		expect(formControl.value).toBe(true);
		expect(changes).toEqual([true]);
		expect(getByRole('button')).toHaveAttribute('aria-pressed', 'true');
	});

	it('a form control that is disabled while a change is being asked about still takes that change', async () => {
		const formControl = new FormControl(false);
		const changes: boolean[] = [];
		const { getByRole, fixture } = await render(
			`<button hlmToggle [formControl]="formControl" (pressedChange)="changes.push($event)"
				(pressedChangeDetails)="formControl.disable()">Toggle</button>`,
			{ imports: [HlmToggle, ReactiveFormsModule], componentProperties: { formControl, changes } },
		);
		fireEvent.click(getByRole('button'));
		await fixture.whenStable();
		expect(formControl.value).toBe(true);
		expect(changes).toEqual([true]);
		expect(getByRole('button')).toHaveAttribute('aria-pressed', 'true');
		expect(getByRole('button')).toBeDisabled();
	});
});
