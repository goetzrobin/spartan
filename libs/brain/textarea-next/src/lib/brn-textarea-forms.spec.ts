import { ChangeDetectionStrategy, Component, Injectable } from '@angular/core';
import { type AbstractControl, FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { BrnFieldImports, provideBrnFieldConfig } from '@spartan-ng/brain/field-next';
import { ErrorStateMatcher, provideErrorStateMatcher } from '@spartan-ng/brain/forms';
import { fireEvent, render, screen } from '@testing-library/angular';
import { BrnTextarea } from './brn-textarea';

interface Settled {
	detectChanges(): void;
	whenStable(): Promise<unknown>;
}

async function settle(fixture: Settled): Promise<void> {
	fixture.detectChanges();
	await fixture.whenStable();
}

@Component({
	imports: [BrnTextarea, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<textarea brnTextarea [formControl]="control"></textarea>
	`,
})
class DefaultModeHost {
	public readonly control = new FormControl('', [Validators.required]);
}

@Component({
	imports: [BrnTextarea, BrnFieldImports, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField validationMode="onChange">
			<textarea brnTextarea [formControl]="control"></textarea>
		</div>
	`,
})
class OnChangeFieldHost {
	public readonly control = new FormControl('', [Validators.required]);
}

@Component({
	imports: [BrnTextarea],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<textarea brnTextarea forceInvalid></textarea>
	`,
})
class ForceInvalidHost {}

@Component({
	imports: [BrnTextarea, BrnFieldImports, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField validationMode="onBlur">
			<textarea brnTextarea [formControl]="control"></textarea>
		</div>
	`,
})
class OnBlurFieldHost {
	public readonly control = new FormControl('', [Validators.required]);
}

@Component({
	imports: [BrnTextarea, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<textarea brnTextarea [formControl]="control" aria-invalid="true" aria-describedby="server-error"></textarea>
		<p id="server-error">The server rejected this value.</p>
	`,
})
class OverrideHost {
	public readonly control = new FormControl('valid value');
}

@Component({
	imports: [BrnTextarea, BrnFieldImports, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField>
			<textarea brnTextarea [formControl]="control" aria-describedby="hint"></textarea>
			<p brnFieldDescription id="description">Shown under the textarea.</p>
		</div>
		<p id="hint">A hint of the consumer.</p>
	`,
})
class DescribedHost {
	public readonly control = new FormControl('');
}

@Injectable()
class ServerErrorMatcher implements ErrorStateMatcher {
	isInvalid(control: AbstractControl | null): boolean {
		return control !== null && control.hasError('server');
	}
}

function textbox(): HTMLTextAreaElement {
	return screen.getByRole<HTMLTextAreaElement>('textbox');
}

describe('BrnTextarea with Angular forms', () => {
	describe('when the error shows (the 1.x error state matcher, now validationMode)', () => {
		it('has no aria-invalid while an invalid control is untouched (no field) [ng-ta-1]', async () => {
			const { fixture } = await render(DefaultModeHost);
			const textarea = textbox();

			expect(fixture.componentInstance.control.invalid).toBe(true);
			expect(textarea).not.toHaveAttribute('aria-invalid');
			expect(textarea).not.toHaveAttribute('data-matches-spartan-invalid');
			expect(textarea).not.toHaveAttribute('data-invalid');
			expect(textarea).not.toHaveAttribute('data-valid');
		});

		it('sets aria-invalid once an invalid control is touched (no field) [ng-ta-2]', async () => {
			const { fixture } = await render(DefaultModeHost);
			const textarea = textbox();

			fixture.componentInstance.control.markAsDirty();
			await settle(fixture);
			expect(textarea).not.toHaveAttribute('aria-invalid');

			fireEvent.focus(textarea);
			fireEvent.blur(textarea);
			await settle(fixture);

			expect(fixture.componentInstance.control.touched).toBe(true);
			expect(textarea).toHaveAttribute('aria-invalid', 'true');
		});

		it('sets aria-invalid once an invalid control is touched, with validationMode onBlur on the field [ng-ta-2]', async () => {
			const { fixture } = await render(OnBlurFieldHost);
			const textarea = textbox();

			fixture.componentInstance.control.markAsDirty();
			await settle(fixture);
			expect(textarea).not.toHaveAttribute('aria-invalid');

			fireEvent.focus(textarea);
			fireEvent.blur(textarea);
			await settle(fixture);

			expect(fixture.componentInstance.control.touched).toBe(true);
			expect(textarea).toHaveAttribute('aria-invalid', 'true');
			expect(textarea).toHaveAttribute('data-invalid', '');
		});

		it('shows once dirty, not once touched, with validationMode onChange on the field [ng-ta-3]', async () => {
			const { fixture } = await render(OnChangeFieldHost);
			const textarea = textbox();
			const control = fixture.componentInstance.control;

			control.markAsTouched();
			await settle(fixture);
			expect(textarea).not.toHaveAttribute('aria-invalid');

			control.markAsDirty();
			await settle(fixture);
			expect(textarea).toHaveAttribute('aria-invalid', 'true');
		});

		it('shows once dirty, not once touched, with validationMode onChange from provideBrnFieldConfig [ng-ta-3]', async () => {
			const { fixture } = await render(DefaultModeHost, {
				providers: [provideBrnFieldConfig({ validationMode: 'onChange' })],
			});
			const textarea = textbox();

			fireEvent.focus(textarea);
			fireEvent.blur(textarea);
			await settle(fixture);
			expect(fixture.componentInstance.control.touched).toBe(true);
			expect(textarea).not.toHaveAttribute('aria-invalid');

			fireEvent.input(textarea, { target: { value: 'a' } });
			fireEvent.input(textarea, { target: { value: '' } });
			await settle(fixture);
			expect(fixture.componentInstance.control.dirty).toBe(true);
			expect(textarea).toHaveAttribute('aria-invalid', 'true');
		});

		it.each([
			['without a field', DefaultModeHost],
			['inside a field', OnBlurFieldHost],
		])('asks a custom ErrorStateMatcher provider instead of the timing, %s [ng-ta-3]', async (_, host) => {
			const { fixture } = await render(host, { providers: [provideErrorStateMatcher(ServerErrorMatcher)] });
			const textarea = textbox();
			const control = fixture.componentInstance.control;

			control.markAsTouched();
			control.markAsDirty();
			await settle(fixture);
			expect(control.invalid).toBe(true);
			expect(textarea).not.toHaveAttribute('aria-invalid');

			control.setErrors({ server: true });
			await settle(fixture);
			expect(textarea).toHaveAttribute('aria-invalid', 'true');
			expect(textarea).toHaveAttribute('data-matches-spartan-invalid', 'true');
		});

		it('sets aria-invalid and data-matches-spartan-invalid when forceInvalid is set [ng-ta-4]', async () => {
			await render(ForceInvalidHost);
			expect(textbox()).toHaveAttribute('data-invalid', '');
			expect(textbox()).toHaveAttribute('aria-invalid', 'true');
			expect(textbox()).toHaveAttribute('data-matches-spartan-invalid', 'true');
		});

		it('lets the consumer set aria-invalid, for example for a server error [ng-ta-5]', async () => {
			const { fixture } = await render(OverrideHost);

			expect(fixture.componentInstance.control.valid).toBe(true);
			expect(textbox()).toHaveAttribute('aria-invalid', 'true');
		});

		it("keeps the consumer's aria-describedby ids [ng-ta-9]", async () => {
			await render(OverrideHost);
			expect(textbox()).toHaveAttribute('aria-describedby', 'server-error');
		});

		it("keeps the consumer's aria-describedby ids next to those of the field [ng-ta-9]", async () => {
			const { fixture } = await render(DescribedHost);
			await fixture.whenStable();
			expect(textbox().getAttribute('aria-describedby')?.split(' ')).toEqual(['hint', 'description']);
		});
	});

	describe('form control state', () => {
		it('sets data-invalid, data-touched and data-dirty from the form control [ng-ta-6]', async () => {
			const { fixture } = await render(DefaultModeHost);
			const textarea = textbox();
			const control = fixture.componentInstance.control;
			await settle(fixture);

			expect(control.invalid).toBe(true);
			expect(textarea).not.toHaveAttribute('data-invalid');
			expect(textarea).not.toHaveAttribute('data-touched');
			expect(textarea).not.toHaveAttribute('data-dirty');

			control.markAsDirty();
			await settle(fixture);
			expect(textarea).toHaveAttribute('data-dirty', '');
			expect(textarea).not.toHaveAttribute('data-touched');
			expect(textarea).not.toHaveAttribute('data-invalid');

			control.markAsTouched();
			await settle(fixture);
			expect(textarea).toHaveAttribute('data-touched', '');
			expect(textarea).toHaveAttribute('data-dirty', '');
			expect(textarea).toHaveAttribute('data-invalid', '');
		});

		it('removes data-invalid when the control becomes valid [ng-ta-7]', async () => {
			const { fixture } = await render(DefaultModeHost);
			const textarea = textbox();
			const control = fixture.componentInstance.control;

			control.markAsTouched();
			await settle(fixture);
			expect(textarea).toHaveAttribute('data-invalid', '');
			expect(textarea).toHaveAttribute('aria-invalid', 'true');

			control.setValue('valid value');
			await settle(fixture);

			expect(control.valid).toBe(true);
			expect(textarea).not.toHaveAttribute('data-invalid');
			expect(textarea).not.toHaveAttribute('aria-invalid');
			expect(textarea).toHaveAttribute('data-valid', '');
		});
	});
});
