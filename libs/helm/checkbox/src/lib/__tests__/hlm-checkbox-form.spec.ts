import { ChangeDetectionStrategy, Component, provideZonelessChangeDetection } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { render } from '@testing-library/angular';
import { HlmCheckbox } from '../../index';

@Component({
	selector: 'hlm-checkbox-host',
	imports: [ReactiveFormsModule, HlmFieldImports, HlmCheckbox],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form [formGroup]="form">
			<div hlmField>
				<!-- eslint-disable-next-line @angular-eslint/template/label-has-associated-control -->
				<label hlmFieldLabel>Accept terms *</label>
				<hlm-checkbox formControlName="agreement" aria-describedby="agreement-hint"></hlm-checkbox>
				<p hlmFieldDescription>You must agree to proceed.</p>
				<hlm-field-error>Agree to continue.</hlm-field-error>
			</div>
			<p id="agreement-hint">Review the agreement first.</p>
		</form>
	`,
})
class HlmCheckboxHost {
	public readonly form = new FormGroup({
		agreement: new FormControl(false, { validators: [Validators.requiredTrue] }),
	});
}

const setup = () => render(HlmCheckboxHost, { providers: [provideZonelessChangeDetection()] });

describe('HlmCheckbox form integration', () => {
	it('merges consumer and Field descriptions on the checkbox button [cb-83]', async () => {
		const view = await setup();
		const host = view.fixture.componentInstance;

		const description = view.container.querySelector('[data-slot="field-description"]');
		const error = view.container.querySelector('[data-slot="field-error"]');
		const checkbox = view.container.querySelector('button[role="checkbox"]');

		expect(host.form.invalid).toBeTruthy();
		expect(description).toBeTruthy();
		expect(error).toBeTruthy();

		expect(checkbox).toHaveAttribute('aria-describedby', `agreement-hint ${description!.id}`);
		expect(checkbox?.closest('hlm-checkbox')).not.toHaveAttribute('aria-describedby');

		// The error id is registered by the field once it becomes visible; the checkbox must pick it up reactively.
		host.form.markAllAsTouched();
		host.form.get('agreement')?.updateValueAndValidity();
		await view.fixture.whenStable();

		expect(checkbox).toHaveAttribute('aria-describedby', `agreement-hint ${description!.id} ${error!.id}`);
	});

	it('associates the field label with the checkbox button when no id is provided [cb-40, cb-81, cb-82]', async () => {
		const view = await setup();

		const checkbox = view.container.querySelector('button[role="checkbox"]');
		const label = view.container.querySelector('label[data-slot="field-label"]');

		expect(checkbox?.id).toBeTruthy();
		expect(label).toHaveAttribute('for', checkbox!.id);
	});
});
