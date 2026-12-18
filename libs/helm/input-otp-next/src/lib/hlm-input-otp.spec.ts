import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { provideErrorStateMatcher, ShowOnDirtyErrorStateMatcher } from '@spartan-ng/brain/forms';
import { HlmFieldImports } from '@spartan-ng/helm/field-next';
import { render, screen } from '@testing-library/angular';
import { userEvent } from 'vitest/browser';
import { HlmInputOtpImports } from '../index';

const SIX = `
	<hlm-input-otp-group>
		<hlm-input-otp-slot /><hlm-input-otp-slot /><hlm-input-otp-slot />
	</hlm-input-otp-group>
	<hlm-input-otp-separator />
	<hlm-input-otp-group>
		<hlm-input-otp-slot /><hlm-input-otp-slot /><hlm-input-otp-slot />
	</hlm-input-otp-group>`;

@Component({
	selector: 'hlm-input-otp-form-host',
	imports: [ReactiveFormsModule, HlmInputOtpImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form [formGroup]="form">
			<hlm-input-otp formControlName="otp" length="6">
				<hlm-input-otp-group>
					<hlm-input-otp-slot />
					<hlm-input-otp-slot />
					<hlm-input-otp-slot />
				</hlm-input-otp-group>
				<hlm-input-otp-separator />
				<hlm-input-otp-group>
					<hlm-input-otp-slot />
					<hlm-input-otp-slot />
					<hlm-input-otp-slot />
				</hlm-input-otp-group>
			</hlm-input-otp>
		</form>
	`,
})
class FormHost {
	public readonly form = new FormGroup({ otp: new FormControl('') });
}

@Component({
	selector: 'hlm-input-otp-field-host',
	imports: [ReactiveFormsModule, HlmInputOtpImports, HlmFieldImports],
	providers: [provideErrorStateMatcher(ShowOnDirtyErrorStateMatcher)],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div hlmField>
			<hlm-input-otp [formControl]="control" length="2">
				<hlm-input-otp-slot />
				<hlm-input-otp-slot />
			</hlm-input-otp>
			<p hlmFieldDescription>Enter the code.</p>
		</div>
	`,
})
class FieldHost {
	public readonly control = new FormControl('', Validators.required);
}

function slots(): HTMLInputElement[] {
	return screen.getAllByRole<HTMLInputElement>('textbox');
}

describe('HlmInputOtp (next)', () => {
	it('renders a hidden input and six slots [old-otp-46]', async () => {
		const { container } = await render(`<hlm-input-otp length="6">${SIX}</hlm-input-otp>`, {
			imports: [...HlmInputOtpImports],
		});
		expect(container.querySelector('input[data-brn-input-otp-hidden]')).toBeInTheDocument();
		expect(container.querySelectorAll('hlm-input-otp-slot')).toHaveLength(6);
		expect(slots()).toHaveLength(6);
	});

	it('renders typed characters in the slots [old-otp-47]', async () => {
		await render(`<hlm-input-otp length="6">${SIX}</hlm-input-otp>`, { imports: [...HlmInputOtpImports] });
		await userEvent.click(slots()[0] as HTMLInputElement);
		await userEvent.keyboard('123456');
		expect(slots().map((slot) => slot.value)).toEqual(['1', '2', '3', '4', '5', '6']);
	});

	it('applies the default input classes and merges custom classes [old-otp-48, ng-otp-8]', async () => {
		await render(`<hlm-input-otp length="1"><hlm-input-otp-slot inputClass="custom-class" /></hlm-input-otp>`, {
			imports: [...HlmInputOtpImports],
		});
		expect(slots()[0]).toHaveClass('disabled:cursor-not-allowed');
		expect(slots()[0]).toHaveClass('custom-class');
	});

	it('filters characters by the validation type [old-otp-50]', async () => {
		const { fixture } = await render(
			`<hlm-input-otp validationType="numeric" length="3" name="otp">
				<hlm-input-otp-group><hlm-input-otp-slot /><hlm-input-otp-slot /><hlm-input-otp-slot /></hlm-input-otp-group>
			</hlm-input-otp>`,
			{ imports: [...HlmInputOtpImports] },
		);
		await userEvent.click(slots()[0] as HTMLInputElement);
		await userEvent.keyboard('1a2b3');
		await fixture.whenStable();
		expect(document.querySelector<HTMLInputElement>('input[name="otp"]')?.value).toBe('123');
	});

	it('supports reactive forms on the hlm root [old-otp-51, ng-otp-10]', async () => {
		const { fixture } = await render(FormHost);
		await userEvent.click(slots()[0] as HTMLInputElement);
		await userEvent.keyboard('123456');
		await fixture.whenStable();
		expect(fixture.componentInstance.form.value.otp).toBe('123456');
	});

	it('announces invalidity on the inputs only when the error state matcher reports it [old-otp-52, ng-otp-5]', async () => {
		const { fixture } = await render(FieldHost);
		const { control } = fixture.componentInstance;
		const [input] = slots();
		control.markAsTouched();
		fixture.detectChanges();
		expect(control.invalid).toBe(true);
		expect(input).not.toHaveAttribute('aria-invalid');
		control.markAsDirty();
		fixture.detectChanges();
		expect(input).toHaveAttribute('aria-invalid', 'true');
		control.setValue('12');
		fixture.detectChanges();
		expect(input).not.toHaveAttribute('aria-invalid');
		expect(document.querySelector('hlm-input-otp')).not.toHaveAttribute('aria-invalid');
	});

	it('applies forceInvalid to the inputs and slots [old-otp-53, ng-otp-4]', async () => {
		await render(`<hlm-input-otp length="1" forceInvalid><hlm-input-otp-slot /></hlm-input-otp>`, {
			imports: [...HlmInputOtpImports],
		});
		expect(slots()[0]).toHaveAttribute('aria-invalid', 'true');
		expect(slots()[0]).toHaveAttribute('data-matches-spartan-invalid', 'true');
	});

	it('keeps slot level forceInvalid working [old-otp-56, ng-otp-4]', async () => {
		await render(
			`<hlm-input-otp length="2"><hlm-input-otp-slot forceInvalid /><hlm-input-otp-slot /></hlm-input-otp>`,
			{
				imports: [...HlmInputOtpImports],
			},
		);
		expect(slots()[0]).toHaveAttribute('data-matches-spartan-invalid', 'true');
		expect(slots()[1]).not.toHaveAttribute('data-matches-spartan-invalid');
	});

	it('uses the shadcn classes and marks the active slot with data-active', async () => {
		const { container, fixture } = await render(`<hlm-input-otp length="6">${SIX}</hlm-input-otp>`, {
			imports: [...HlmInputOtpImports],
		});
		const root = container.querySelector('hlm-input-otp');
		const group = container.querySelector('hlm-input-otp-group');
		const slot = container.querySelector('hlm-input-otp-slot');
		expect(root).toHaveClass('spartan-input-otp', 'flex', 'items-center', 'has-disabled:opacity-50');
		expect(group).toHaveClass('spartan-input-otp-group', 'flex', 'items-center');
		expect(slot).toHaveClass(
			'spartan-input-otp-slot',
			'relative',
			'flex',
			'items-center',
			'justify-center',
			'data-[active=true]:z-10',
		);
		expect(container.querySelector('hlm-input-otp-separator')).toHaveAttribute('role', 'separator');
		expect(slot).toHaveAttribute('data-active', 'false');
		(slots()[0] as HTMLInputElement).focus();
		await fixture.whenStable();
		expect(slot).toHaveAttribute('data-active', 'true');
	});
});
