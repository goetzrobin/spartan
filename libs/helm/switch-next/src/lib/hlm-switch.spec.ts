import { ChangeDetectionStrategy, Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { HlmFieldImports } from '@spartan-ng/helm/field-next';
import { fireEvent, render, screen } from '@testing-library/angular';
import { HlmSwitchImports } from '../index';

@Component({
	selector: 'hlm-switch-host',
	imports: [ReactiveFormsModule, HlmFieldImports, HlmSwitchImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form [formGroup]="form">
			<div hlmField validationMode="onBlur">
				<label hlmFieldLabel for="notifications">Notifications *</label>
				<hlm-switch id="notifications" formControlName="notify" aria-describedby="notify-hint" />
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
	imports: [ReactiveFormsModule, HlmFieldImports, HlmSwitchImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form [formGroup]="form">
			<div hlmField validationMode="onBlur">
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

@Component({
	selector: 'hlm-switch-plain-host',
	imports: [HlmSwitchImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<label for="airplane">Airplane mode</label>
		<hlm-switch
			id="airplane"
			class="custom-class"
			name="airplane"
			size="sm"
			[(checked)]="checked"
			[disabled]="disabled()"
		/>
	`,
})
class HlmSwitchPlainHost {
	public readonly checked = signal(false);
	public readonly disabled = signal(false);
}

const zoneless = { providers: [provideZonelessChangeDetection()] };

describe('HlmSwitch form integration', () => {
	it('merges consumer and Field descriptions on the switch button [old-sw-30]', async () => {
		const view = await render(HlmSwitchHost, zoneless);
		const host = view.fixture.componentInstance;

		const description = view.container.querySelector('[data-slot="field-description"]');
		const error = view.container.querySelector('[data-slot="field-error"]');
		const button = view.container.querySelector('button[role="switch"]');

		expect(host.form.invalid).toBeTruthy();
		expect(description).toBeTruthy();
		expect(error).toBeTruthy();

		expect(button).toHaveAttribute('aria-describedby', `notify-hint ${description!.id}`);
		expect(button?.closest('hlm-switch')).not.toHaveAttribute('aria-describedby');

		host.form.markAllAsTouched();
		host.form.get('notify')?.updateValueAndValidity();
		await view.fixture.whenStable();

		expect(button).toHaveAttribute('aria-describedby', `notify-hint ${description!.id} ${error!.id}`);
		expect(button).toHaveAttribute('aria-invalid', 'true');
	});

	it('associates the field label with the switch button when no id is provided [old-sw-31, sw-64, sw-65]', async () => {
		const view = await render(HlmSwitchAutoIdHost, zoneless);

		const button = view.container.querySelector('button[role="switch"]');
		const label = view.container.querySelector<HTMLLabelElement>('label[data-slot="field-label"]');

		expect(button?.id).toBeTruthy();
		expect(label).toHaveAttribute('for', button!.id);
		await expect.element(button as HTMLElement).toHaveAttribute('aria-labelledby', label!.id);

		expect(button).toHaveAttribute('aria-checked', 'false');
		label!.click();
		await expect.element(button as HTMLElement).toHaveAttribute('aria-checked', 'true');
		expect(view.fixture.componentInstance.form.value.notify).toBe(true);
	});
});

describe('HlmSwitch in a field label', () => {
	it('prefers `aria-label` over an associated label [sw-11]', async () => {
		await render(
			`<div hlmField>
				<label hlmFieldLabel><hlm-switch aria-label="Bluetooth" />Bluetooth</label>
			</div>
			<label><hlm-switch aria-label="Wi-Fi" />Wi-Fi</label>`,
			{ imports: [...HlmFieldImports, ...HlmSwitchImports], ...zoneless },
		);
		const [fieldLabelled, nativeLabelled] = screen.getAllByRole('switch');
		expect(fieldLabelled).not.toHaveAttribute('aria-labelledby');
		expect(fieldLabelled).toHaveAccessibleName('Bluetooth');
		expect(nativeLabelled).not.toHaveAttribute('aria-labelledby');
		expect(nativeLabelled).toHaveAccessibleName('Wi-Fi');
	});
});

describe('HlmSwitch', () => {
	it('styles the button and the thumb, and keeps the host out of the layout', async () => {
		const view = await render(HlmSwitchPlainHost, zoneless);
		const host = view.container.querySelector('hlm-switch');
		const button = screen.getByRole('switch');
		const thumb = view.container.querySelector('hlm-switch-thumb');

		expect(host).toHaveAttribute('data-slot', 'switch');
		expect(host).toHaveClass('contents');
		expect(host).toHaveAttribute('id', 'airplane-switch');
		expect(button).toHaveAttribute('id', 'airplane');
		expect(button).toHaveClass('spartan-switch', 'group/switch', 'custom-class');
		expect(button).toHaveAttribute('data-size', 'sm');
		expect(thumb).toHaveAttribute('data-slot', 'switch-thumb');
		expect(thumb).toHaveClass('spartan-switch-thumb');
		expect(thumb).toHaveAttribute('data-unchecked', '');
		expect(thumb).not.toHaveAttribute('data-checked');
		expect(button).toHaveAccessibleName('Airplane mode');
	});

	it('writes a two-way bound checked signal and follows it', async () => {
		const view = await render(HlmSwitchPlainHost, zoneless);
		const button = screen.getByRole('switch');
		fireEvent.click(button);
		await view.fixture.whenStable();
		expect(view.fixture.componentInstance.checked()).toBe(true);
		expect(button).toHaveAttribute('aria-checked', 'true');
		expect(view.container.querySelector('hlm-switch-thumb')).toHaveAttribute('data-checked', '');
		expect(view.container.querySelector<HTMLInputElement>('input[name="airplane"]')?.checked).toBe(true);

		view.fixture.componentInstance.checked.set(false);
		await view.fixture.whenStable();
		expect(button).toHaveAttribute('aria-checked', 'false');
	});

	it('is disabled through the disabled input', async () => {
		const view = await render(HlmSwitchPlainHost, zoneless);
		view.fixture.componentInstance.disabled.set(true);
		await view.fixture.whenStable();
		const button = screen.getByRole('switch');
		expect(button).toBeDisabled();
		expect(button).toHaveAttribute('data-disabled', '');
		expect(screen.getByText('Airplane mode')).toHaveAttribute('data-disabled', 'true');
	});
});
