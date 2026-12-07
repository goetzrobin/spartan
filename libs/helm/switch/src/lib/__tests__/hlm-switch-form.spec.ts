import { ChangeDetectionStrategy, Component, provideZonelessChangeDetection } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { render } from '@testing-library/angular';
import { HlmSwitch } from '../hlm-switch';

@Component({
	selector: 'hlm-switch-host',
	imports: [ReactiveFormsModule, HlmFieldImports, HlmSwitch],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form [formGroup]="form">
			<div hlmField>
				<label hlmFieldLabel for="notifications">Notifications *</label>
				<hlm-switch inputId="notifications" formControlName="notify" aria-describedby="notify-hint" />
				<p hlmFieldDescription>Enables desktop notifications.</p>
				<hlm-field-error>Enable notifications to continue.</hlm-field-error>
			</div>
			<p id="notify-hint">Can be changed later in settings.</p>
		</form>
	`,
})
class HlmSwitchHost {
	public readonly form = new FormGroup({
		notify: new FormControl(false, { validators: [Validators.requiredTrue] }),
	});
}

@Component({
	selector: 'hlm-switch-auto-id-host',
	imports: [ReactiveFormsModule, HlmFieldImports, HlmSwitch],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form [formGroup]="form">
			<div hlmField>
				<!-- eslint-disable-next-line @angular-eslint/template/label-has-associated-control -->
				<label hlmFieldLabel>Notifications *</label>
				<hlm-switch formControlName="notify" />
				<p hlmFieldDescription>Enables desktop notifications.</p>
			</div>
		</form>
	`,
})
class HlmSwitchAutoIdHost {
	public readonly form = new FormGroup({
		notify: new FormControl(false, { validators: [Validators.requiredTrue] }),
	});
}

const setup = () => render(HlmSwitchHost, { providers: [provideZonelessChangeDetection()] });

describe('HlmSwitch form integration', () => {
	it('merges consumer and Field descriptions on the switch button [sw-68]', async () => {
		const view = await setup();
		const host = view.fixture.componentInstance;

		const description = view.container.querySelector('[data-slot="field-description"]');
		const error = view.container.querySelector('[data-slot="field-error"]');
		const button = view.container.querySelector('button[role="switch"]');

		expect(host.form.invalid).toBeTruthy();
		expect(description).toBeTruthy();
		expect(error).toBeTruthy();

		expect(button).toHaveAttribute('aria-describedby', `notify-hint ${description!.id}`);
		expect(button?.closest('hlm-switch')).not.toHaveAttribute('aria-describedby');

		// The error id is registered by the field once it becomes visible; the switch must pick it up reactively.
		host.form.markAllAsTouched();
		host.form.get('notify')?.updateValueAndValidity();
		await view.fixture.whenStable();

		expect(button).toHaveAttribute('aria-describedby', `notify-hint ${description!.id} ${error!.id}`);
		expect(button).toHaveAttribute('aria-invalid', 'true');
	});

	it('associates the field label with the switch button when no id is provided [sw-64, sw-65]', async () => {
		const view = await render(HlmSwitchAutoIdHost, { providers: [provideZonelessChangeDetection()] });

		const button = view.container.querySelector('button[role="switch"]');
		const label = view.container.querySelector('label[data-slot="field-label"]');

		expect(button?.id).toBeTruthy();
		expect(label).toHaveAttribute('for', button!.id);
		expect(button).toHaveAttribute('aria-labelledby', label!.id);
	});
});
