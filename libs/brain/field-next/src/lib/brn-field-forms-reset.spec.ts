import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { fireEvent, render, screen } from '@testing-library/angular';
import { BrnField, BrnFieldImports } from '../index';

@Component({
	imports: [BrnFieldImports, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form [formGroup]="form">
			<div brnField>
				<input brnFieldControl formControlName="name" />
			</div>
			<button type="submit">Submit</button>
		</form>
	`,
})
class ReactiveResetHost {
	public readonly form = new FormGroup({ name: new FormControl('', { validators: Validators.required }) });
}

async function settle(view: Awaited<ReturnType<typeof render<ReactiveResetHost>>>): Promise<void> {
	view.fixture.componentRef.changeDetectorRef.markForCheck();
	view.fixture.detectChanges();
	await view.fixture.whenStable();
}

async function submitted() {
	const view = await render(ReactiveResetHost);
	const input = screen.getByRole('textbox');
	fireEvent.click(screen.getByText('Submit'));
	await view.fixture.whenStable();
	expect(input).toHaveAttribute('aria-invalid', 'true');
	return { view, input, control: view.fixture.componentInstance.form.controls.name };
}

describe('a field bound to a reactive control whose errors are shown', () => {
	it('keeps showing its errors when the control is only marked pristine and untouched', async () => {
		const view = await render(ReactiveResetHost);
		const input = screen.getByRole('textbox');
		const control = view.fixture.componentInstance.form.controls.name;
		control.markAsTouched();
		control.markAsDirty();
		await settle(view);
		view.fixture.debugElement
			.query((node) => node.providerTokens.includes(BrnField))
			.injector.get(BrnField)
			.validateNow();
		await settle(view);
		expect(input).toHaveAttribute('aria-invalid', 'true');

		control.markAsPristine();
		control.markAsUntouched();
		await settle(view);
		expect(input).toHaveAttribute('aria-invalid', 'true');
	});

	it('hides its errors when the control is reset, even when it was already pristine', async () => {
		const { view, input, control } = await submitted();

		control.reset();
		await settle(view);
		expect(input).not.toHaveAttribute('aria-invalid');
	});
});

@Component({
	imports: [BrnFieldImports, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form brnForm>
			<div brnField>
				<input brnFieldControl [formControl]="control()" />
			</div>
			<button type="submit">Submit</button>
		</form>
	`,
})
class SwappedControlHost {
	public readonly control = signal(new FormControl('', { validators: Validators.required }));
}

describe('a field bound to a [formControl] that is swapped for a new control', () => {
	it('hides its errors when the new control is reset', async () => {
		const view = await render(SwappedControlHost);
		const input = screen.getByRole('textbox');
		fireEvent.click(screen.getByText('Submit'));
		await view.fixture.whenStable();
		expect(input).toHaveAttribute('aria-invalid', 'true');

		const next = new FormControl('', { validators: Validators.required });
		view.fixture.componentInstance.control.set(next);
		await view.fixture.whenStable();
		expect(input).toHaveAttribute('aria-invalid', 'true');

		next.reset();
		await view.fixture.whenStable();
		expect(input).not.toHaveAttribute('aria-invalid');
	});
});
