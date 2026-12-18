import { ChangeDetectionStrategy, Component, Injectable } from '@angular/core';
import {
	type AbstractControl,
	FormControl,
	FormGroup,
	FormsModule,
	ReactiveFormsModule,
	Validators,
} from '@angular/forms';
import { BrnFieldImports, provideBrnFieldConfig } from '@spartan-ng/brain/field-next';
import { ErrorStateMatcher, provideErrorStateMatcher } from '@spartan-ng/brain/forms';
import { fireEvent, render, screen } from '@testing-library/angular';
import { BrnInput } from './brn-input';

interface Settled {
	detectChanges(): void;
	whenStable(): Promise<unknown>;
}

async function settle(fixture: Settled): Promise<void> {
	fixture.detectChanges();
	await fixture.whenStable();
}

@Component({
	imports: [BrnInput, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<input brnInput [formControl]="control" />
	`,
})
class DefaultModeHost {
	public readonly control = new FormControl('', [Validators.required]);
}

@Component({
	imports: [BrnInput, BrnFieldImports, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField validationMode="onChange">
			<input brnInput [formControl]="control" />
		</div>
	`,
})
class OnChangeFieldHost {
	public readonly control = new FormControl('', [Validators.required]);
}

@Component({
	imports: [BrnInput],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<input brnInput forceInvalid />
	`,
})
class ForceInvalidHost {}

@Component({
	imports: [BrnInput, BrnFieldImports, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField validationMode="onBlur">
			<input brnInput [formControl]="control" />
		</div>
	`,
})
class OnBlurFieldHost {
	public readonly control = new FormControl('', [Validators.required]);
}

@Component({
	imports: [BrnInput, BrnFieldImports, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form [formGroup]="form">
			<div brnField>
				<input brnInput formControlName="email" />
			</div>
		</form>
	`,
})
class DefaultFieldReactiveFormHost {
	public readonly form = new FormGroup({ email: new FormControl('', [Validators.required]) });
}

@Component({
	imports: [BrnInput, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<input brnInput [formControl]="control" aria-invalid="true" aria-describedby="server-error" />
		<p id="server-error">The server rejected this value.</p>
	`,
})
class OverrideHost {
	public readonly control = new FormControl('valid value');
}

@Component({
	imports: [BrnInput, BrnFieldImports, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField>
			<input brnInput [formControl]="control" aria-describedby="hint" />
			<p brnFieldDescription id="description">Shown under the input.</p>
		</div>
		<p id="hint">A hint of the consumer.</p>
	`,
})
class DescribedHost {
	public readonly control = new FormControl('');
}

@Component({
	imports: [BrnInput, FormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form>
			<input brnInput name="email" ngModel required />
			<button type="submit">Save</button>
		</form>
	`,
})
class TemplateFormHost {}

@Component({
	imports: [BrnInput, BrnFieldImports, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form [formGroup]="form">
			<div brnField validationMode="onSubmit">
				<input brnInput formControlName="email" />
			</div>
		</form>
	`,
})
class OnSubmitReactiveFormHost {
	public readonly form = new FormGroup({ email: new FormControl('', [Validators.required]) });
}

@Component({
	imports: [BrnInput, BrnFieldImports, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form [formGroup]="form">
			<div brnField validationMode="onChange">
				<input brnInput formControlName="email" />
			</div>
		</form>
	`,
})
class OnChangeReactiveFormHost {
	public readonly form = new FormGroup({ email: new FormControl('', [Validators.required]) });
}

@Component({
	imports: [BrnInput, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form [formGroup]="form">
			<input brnInput formControlName="email" />
		</form>
	`,
})
class DefaultReactiveFormHost {
	public readonly form = new FormGroup({ email: new FormControl('', [Validators.required]) });
}

@Component({
	imports: [BrnInput, FormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form>
			<input brnInput ngModel required [ngModelOptions]="{ standalone: true }" />
		</form>
	`,
})
class StandaloneModelInFormHost {}

@Injectable()
class ServerErrorMatcher implements ErrorStateMatcher {
	isInvalid(control: AbstractControl | null): boolean {
		return control !== null && control.hasError('server');
	}
}

function textbox(): HTMLInputElement {
	return screen.getByRole<HTMLInputElement>('textbox');
}

function form(): HTMLFormElement {
	return document.querySelector('form') as HTMLFormElement;
}

describe('BrnInput with Angular forms', () => {
	describe('when the error shows (the 1.x error state matcher, now validationMode)', () => {
		it('has no aria-invalid while an invalid control is untouched (no field) [ng-inp-1]', async () => {
			const { fixture } = await render(DefaultModeHost);
			const input = textbox();

			expect(fixture.componentInstance.control.invalid).toBe(true);
			expect(input).not.toHaveAttribute('aria-invalid');
			expect(input).not.toHaveAttribute('data-matches-spartan-invalid');
			expect(input).not.toHaveAttribute('data-invalid');
			expect(input).not.toHaveAttribute('data-valid');
		});

		it('sets aria-invalid once an invalid control is touched (no field) [ng-inp-2]', async () => {
			const { fixture } = await render(DefaultModeHost);
			const input = textbox();

			fixture.componentInstance.control.markAsDirty();
			await settle(fixture);
			expect(input).not.toHaveAttribute('aria-invalid');

			fireEvent.focus(input);
			fireEvent.blur(input);
			await settle(fixture);

			expect(fixture.componentInstance.control.touched).toBe(true);
			expect(input).toHaveAttribute('aria-invalid', 'true');
		});

		it('sets aria-invalid once an invalid control is touched, with validationMode onBlur on the field [ng-inp-2]', async () => {
			const { fixture } = await render(OnBlurFieldHost);
			const input = textbox();

			fixture.componentInstance.control.markAsDirty();
			await settle(fixture);
			expect(input).not.toHaveAttribute('aria-invalid');

			fireEvent.focus(input);
			fireEvent.blur(input);
			await settle(fixture);

			expect(fixture.componentInstance.control.touched).toBe(true);
			expect(input).toHaveAttribute('aria-invalid', 'true');
			expect(input).toHaveAttribute('data-invalid', '');
		});

		it('shows once dirty, not once touched, with validationMode onChange on the field [ng-inp-3]', async () => {
			const { fixture } = await render(OnChangeFieldHost);
			const input = textbox();
			const control = fixture.componentInstance.control;

			control.markAsTouched();
			await settle(fixture);
			expect(input).not.toHaveAttribute('aria-invalid');

			control.markAsDirty();
			await settle(fixture);
			expect(input).toHaveAttribute('aria-invalid', 'true');
		});

		it('shows once dirty, not once touched, with validationMode onChange from provideBrnFieldConfig [ng-inp-3]', async () => {
			const { fixture } = await render(DefaultModeHost, {
				providers: [provideBrnFieldConfig({ validationMode: 'onChange' })],
			});
			const input = textbox();

			fireEvent.focus(input);
			fireEvent.blur(input);
			await settle(fixture);
			expect(fixture.componentInstance.control.touched).toBe(true);
			expect(input).not.toHaveAttribute('aria-invalid');

			fireEvent.input(input, { target: { value: 'a' } });
			fireEvent.input(input, { target: { value: '' } });
			await settle(fixture);
			expect(fixture.componentInstance.control.dirty).toBe(true);
			expect(input).toHaveAttribute('aria-invalid', 'true');
		});

		it('shows a pristine control once its form is submitted with validationMode onChange [ng-inp-3]', async () => {
			const { fixture } = await render(OnChangeReactiveFormHost);
			const input = textbox();
			expect(input).not.toHaveAttribute('aria-invalid');

			fireEvent.submit(form());
			await settle(fixture);

			expect(fixture.componentInstance.form.controls.email.dirty).toBe(false);
			expect(input).toHaveAttribute('aria-invalid', 'true');
		});

		it.each([
			['without a field', DefaultModeHost],
			['inside a field', OnBlurFieldHost],
		])('asks a custom ErrorStateMatcher provider instead of the timing, %s [ng-inp-3]', async (_, host) => {
			const { fixture } = await render(host, { providers: [provideErrorStateMatcher(ServerErrorMatcher)] });
			const input = textbox();
			const control = fixture.componentInstance.control;

			control.markAsTouched();
			control.markAsDirty();
			await settle(fixture);
			expect(control.invalid).toBe(true);
			expect(input).not.toHaveAttribute('aria-invalid');

			control.setErrors({ server: true });
			await settle(fixture);
			expect(input).toHaveAttribute('aria-invalid', 'true');
			expect(input).toHaveAttribute('data-matches-spartan-invalid', 'true');
		});

		it('sets aria-invalid once a template-driven form is submitted [ng-inp-4]', async () => {
			const { fixture } = await render(TemplateFormHost);
			const input = textbox();
			await settle(fixture);
			expect(input).not.toHaveAttribute('aria-invalid');

			fireEvent.submit(form());
			await settle(fixture);

			expect(input).toHaveAttribute('aria-invalid', 'true');
		});

		it('follows the submitted state of a reactive form through submit and reset with validationMode onSubmit [ng-inp-5]', async () => {
			const { fixture } = await render(OnSubmitReactiveFormHost);
			const input = textbox();
			expect(input).not.toHaveAttribute('aria-invalid');

			fixture.componentInstance.form.controls.email.markAsTouched();
			fixture.componentInstance.form.controls.email.markAsDirty();
			await settle(fixture);
			expect(input).not.toHaveAttribute('aria-invalid');

			fireEvent.submit(form());
			await settle(fixture);
			expect(input).toHaveAttribute('aria-invalid', 'true');

			fireEvent.reset(form());
			await fixture.whenStable();
			await settle(fixture);
			expect(input).not.toHaveAttribute('aria-invalid');
			expect(input).not.toHaveAttribute('data-matches-spartan-invalid');
		});

		it('follows only the submitted state of a reactive form inside a field that sets no mode [ng-inp-5]', async () => {
			const { fixture } = await render(DefaultFieldReactiveFormHost);
			const input = textbox();

			fixture.componentInstance.form.controls.email.markAsTouched();
			fixture.componentInstance.form.controls.email.markAsDirty();
			await settle(fixture);
			expect(input).not.toHaveAttribute('aria-invalid');
			expect(input).not.toHaveAttribute('data-invalid');

			fireEvent.submit(form());
			await settle(fixture);
			expect(input).toHaveAttribute('aria-invalid', 'true');
			expect(input).toHaveAttribute('data-invalid', '');

			fireEvent.reset(form());
			await fixture.whenStable();
			await settle(fixture);
			expect(input).not.toHaveAttribute('aria-invalid');
		});

		it('follows the submitted state of a reactive form through submit and reset without a field [ng-inp-5]', async () => {
			const { fixture } = await render(DefaultReactiveFormHost);
			const input = textbox();
			expect(input).not.toHaveAttribute('aria-invalid');

			fireEvent.submit(form());
			await settle(fixture);
			expect(fixture.componentInstance.form.controls.email.touched).toBe(false);
			expect(input).toHaveAttribute('aria-invalid', 'true');

			fireEvent.reset(form());
			await fixture.whenStable();
			await settle(fixture);
			expect(input).not.toHaveAttribute('aria-invalid');
		});

		it('clears aria-invalid on reset for a standalone ngModel inside a submitted form [ng-inp-6]', async () => {
			const { fixture } = await render(StandaloneModelInFormHost);
			const input = textbox();
			await fixture.whenStable();

			fireEvent.submit(form());
			await settle(fixture);
			expect(input).toHaveAttribute('aria-invalid', 'true');

			fireEvent.reset(form());
			await fixture.whenStable();
			await settle(fixture);
			expect(input).not.toHaveAttribute('aria-invalid');
		});

		it('sets aria-invalid when forceInvalid is set [ng-inp-7]', async () => {
			await render(ForceInvalidHost);
			expect(textbox()).toHaveAttribute('data-invalid', '');
			expect(textbox()).toHaveAttribute('aria-invalid', 'true');
			expect(textbox()).toHaveAttribute('data-matches-spartan-invalid', 'true');
		});

		it('lets the consumer set aria-invalid, for example for a server error [ng-inp-8]', async () => {
			const { fixture } = await render(OverrideHost);

			expect(fixture.componentInstance.control.valid).toBe(true);
			expect(textbox()).toHaveAttribute('aria-invalid', 'true');
		});

		it("keeps the consumer's aria-describedby ids [ng-inp-9]", async () => {
			await render(OverrideHost);
			expect(textbox()).toHaveAttribute('aria-describedby', 'server-error');
		});

		it("keeps the consumer's aria-describedby ids next to those of the field [ng-inp-9]", async () => {
			const { fixture } = await render(DescribedHost);
			await fixture.whenStable();
			expect(textbox().getAttribute('aria-describedby')?.split(' ')).toEqual(['hint', 'description']);
		});
	});

	describe('form control state', () => {
		it('sets data-invalid, data-touched and data-dirty from the form control [ng-inp-10]', async () => {
			const { fixture } = await render(DefaultModeHost);
			const input = textbox();
			const control = fixture.componentInstance.control;
			await settle(fixture);

			expect(control.invalid).toBe(true);
			expect(input).not.toHaveAttribute('data-invalid');
			expect(input).not.toHaveAttribute('data-touched');
			expect(input).not.toHaveAttribute('data-dirty');

			control.markAsDirty();
			await settle(fixture);
			expect(input).toHaveAttribute('data-dirty', '');
			expect(input).not.toHaveAttribute('data-touched');
			expect(input).not.toHaveAttribute('data-invalid');

			control.markAsTouched();
			await settle(fixture);
			expect(input).toHaveAttribute('data-touched', '');
			expect(input).toHaveAttribute('data-dirty', '');
			expect(input).toHaveAttribute('data-invalid', '');
		});

		it('removes data-invalid when the control becomes valid [ng-inp-11]', async () => {
			const { fixture } = await render(DefaultModeHost);
			const input = textbox();
			const control = fixture.componentInstance.control;

			control.markAsTouched();
			await settle(fixture);
			expect(input).toHaveAttribute('data-invalid', '');
			expect(input).toHaveAttribute('aria-invalid', 'true');

			control.setValue('valid value');
			await settle(fixture);

			expect(control.valid).toBe(true);
			expect(input).not.toHaveAttribute('data-invalid');
			expect(input).not.toHaveAttribute('aria-invalid');
			expect(input).toHaveAttribute('data-valid', '');
		});

		it('sets data-matches-spartan-invalid when the error shows [ng-inp-12]', async () => {
			const { fixture } = await render(TemplateFormHost);
			const input = textbox();
			await settle(fixture);
			expect(input).not.toHaveAttribute('data-matches-spartan-invalid');

			fireEvent.submit(form());
			await settle(fixture);

			expect(input).toHaveAttribute('aria-invalid', 'true');
			expect(input).toHaveAttribute('data-matches-spartan-invalid', 'true');
		});
	});
});
