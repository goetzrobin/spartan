import { ChangeDetectionStrategy, Component, inject, provideZonelessChangeDetection, signal } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { HlmFieldImports } from '@spartan-ng/helm/field-next';
import { fireEvent, render, screen } from '@testing-library/angular';
import { HlmCheckboxImports } from '../index';

@Component({
	selector: 'hlm-checkbox-host',
	imports: [ReactiveFormsModule, HlmFieldImports, HlmCheckboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form [formGroup]="form">
			<div hlmField validationMode="onBlur">
				<!-- eslint-disable-next-line @angular-eslint/template/label-has-associated-control -->
				<label hlmFieldLabel>Accept terms *</label>
				<hlm-checkbox formControlName="agreement" aria-describedby="agreement-hint" />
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

@Component({
	selector: 'hlm-checkbox-form',
	imports: [HlmCheckboxImports, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form [formGroup]="form">
			<label id="test-checkbox" for="checkbox">
				Airplane mode is: {{ form.value.checkbox ? 'on' : 'off' }}
				<hlm-checkbox
					id="checkbox"
					(checkedChange)="changed($event)"
					formControlName="checkbox"
					aria-labelledby="test-checkbox"
				/>
			</label>
		</form>
	`,
})
class HlmCheckboxForm {
	public readonly changed = vi.fn();
	public readonly form = inject(FormBuilder).group({ checkbox: [false] });
}

@Component({
	selector: 'hlm-checkbox-plain-host',
	imports: [HlmCheckboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<label for="terms">Terms</label>
		<hlm-checkbox id="terms" class="custom-class" name="terms" [(checked)]="checked" [indeterminate]="mixed()" />
		<div hlmCheckboxGroup class="custom-group" [(value)]="fruits" [allValues]="['apple', 'pear']">
			<hlm-checkbox parent aria-label="All" />
			<hlm-checkbox value="apple" aria-label="Apple" />
			<hlm-checkbox value="pear" aria-label="Pear" />
		</div>
	`,
})
class HlmCheckboxPlainHost {
	public readonly checked = signal(false);
	public readonly mixed = signal(false);
	public readonly fruits = signal<readonly string[]>([]);
}

const zoneless = { providers: [provideZonelessChangeDetection()] };

describe('HlmCheckbox form integration', () => {
	it('merges consumer and Field descriptions on the checkbox button [old-cb-31]', async () => {
		const view = await render(HlmCheckboxHost, zoneless);
		const host = view.fixture.componentInstance;
		const description = view.container.querySelector('[data-slot="field-description"]');
		const error = view.container.querySelector('[data-slot="field-error"]');
		const checkbox = view.container.querySelector('button[role="checkbox"]');

		expect(host.form.invalid).toBeTruthy();
		expect(description).toBeTruthy();
		expect(error).toBeTruthy();
		expect(checkbox).toHaveAttribute('aria-describedby', `agreement-hint ${description!.id}`);
		expect(checkbox?.closest('hlm-checkbox')).not.toHaveAttribute('aria-describedby');

		host.form.markAllAsTouched();
		host.form.get('agreement')?.updateValueAndValidity();
		await view.fixture.whenStable();
		expect(checkbox).toHaveAttribute('aria-describedby', `agreement-hint ${description!.id} ${error!.id}`);
		expect(checkbox).toHaveAttribute('aria-invalid', 'true');
	});

	it('associates the field label with the checkbox button when no id is provided [old-cb-32, cb-40, cb-81, cb-82]', async () => {
		const view = await render(HlmCheckboxHost, zoneless);
		const checkbox = view.container.querySelector<HTMLElement>('button[role="checkbox"]');
		const label = view.container.querySelector<HTMLLabelElement>('label[data-slot="field-label"]');

		expect(checkbox?.id).toBeTruthy();
		expect(label).toHaveAttribute('for', checkbox!.id);
		await expect.element(checkbox as HTMLElement).toHaveAttribute('aria-labelledby', label!.id);
		expect(checkbox).toHaveAttribute('aria-checked', 'false');
		label!.click();
		await expect.element(checkbox as HTMLElement).toHaveAttribute('aria-checked', 'true');
		expect(view.fixture.componentInstance.form.value.agreement).toBe(true);
	});

	it('prefers `aria-label` over an associated field label [cb-87]', async () => {
		await render(`<div hlmField><label hlmFieldLabel><hlm-checkbox aria-label="notes.txt" />notes.txt</label></div>`, {
			imports: [...HlmFieldImports, ...HlmCheckboxImports],
			...zoneless,
		});
		const checkbox = screen.getByRole('checkbox');
		expect(checkbox).not.toHaveAttribute('aria-labelledby');
		expect(checkbox).toHaveAccessibleName('notes.txt');
	});
});

describe('HlmCheckbox with a reactive form', () => {
	it('should not emit change when the value is set programmatically [old-cb-33]', async () => {
		const view = await render(HlmCheckboxForm);
		view.fixture.componentInstance.form.setValue({ checkbox: true });
		view.detectChanges();
		expect(view.fixture.componentInstance.changed).not.toHaveBeenCalled();
		expect(screen.getByLabelText(/airplane mode is: on/i)).toHaveAttribute('aria-checked', 'true');
	});

	it('should emit true when an unchecked checkbox is clicked [old-cb-34]', async () => {
		const view = await render(HlmCheckboxForm);
		screen.getByLabelText(/airplane mode is: off/i).click();
		expect(view.fixture.componentInstance.changed).toHaveBeenCalledTimes(1);
		expect(view.fixture.componentInstance.changed).toHaveBeenCalledWith(true);
		expect(view.fixture.componentInstance.form.value.checkbox).toBe(true);
	});

	it('should emit false when a checked checkbox is clicked [old-cb-35, ng-cb-2]', async () => {
		const view = await render(HlmCheckboxForm);
		view.fixture.componentInstance.form.setValue({ checkbox: true });
		view.detectChanges();
		screen.getByRole('checkbox').click();
		expect(view.fixture.componentInstance.changed).toHaveBeenCalledTimes(1);
		expect(view.fixture.componentInstance.changed).toHaveBeenCalledWith(false);
		expect(view.fixture.componentInstance.form.value.checkbox).toBe(false);
	});
});

describe('HlmCheckbox', () => {
	it('styles the button and the indicator, and keeps the host out of the layout [ng-cb-16]', async () => {
		const view = await render(HlmCheckboxPlainHost, zoneless);
		const host = view.container.querySelector('hlm-checkbox');
		const button = screen.getByRole('checkbox', { name: 'Terms' });

		expect(host).toHaveAttribute('data-slot', 'checkbox');
		expect(host).toHaveClass('contents');
		expect(host).toHaveAttribute('id', 'terms-checkbox');
		expect(button).toHaveAttribute('id', 'terms');
		expect(button).toHaveClass('spartan-checkbox', 'custom-class');
		expect(host?.querySelector('input[type="checkbox"]')).toHaveAttribute('name', 'terms');
		expect(button.querySelector('[data-slot="checkbox-indicator"]')).toBe(null);

		fireEvent.click(button);
		await view.fixture.whenStable();
		expect(view.fixture.componentInstance.checked()).toBe(true);
		await vi.waitFor(() => {
			expect(button.querySelector('[data-slot="checkbox-indicator"]')).not.toBe(null);
		});
		const indicator = button.querySelector('[data-slot="checkbox-indicator"]');
		expect(indicator).toHaveClass('spartan-checkbox-indicator');
		expect(indicator).toHaveAttribute('data-checked', '');
		expect(indicator?.querySelector('ng-icon')).not.toBe(null);
	});

	it('shows the indicator while indeterminate [ng-cb-16]', async () => {
		const view = await render(HlmCheckboxPlainHost, zoneless);
		const button = screen.getByRole('checkbox', { name: 'Terms' });
		view.fixture.componentInstance.mixed.set(true);
		await view.fixture.whenStable();
		expect(button).toHaveAttribute('aria-checked', 'mixed');
		await vi.waitFor(() => {
			expect(button.querySelector('[data-slot="checkbox-indicator"]')).toHaveAttribute('data-indeterminate', '');
		});
	});

	it('groups checkboxes with a parent [ng-cb-16]', async () => {
		const view = await render(HlmCheckboxPlainHost, zoneless);
		const group = screen.getByRole('group');
		expect(group).toHaveAttribute('data-slot', 'checkbox-group');
		expect(group).toHaveClass('flex', 'custom-group');
		fireEvent.click(screen.getByRole('checkbox', { name: 'Apple' }));
		await view.fixture.whenStable();
		expect(view.fixture.componentInstance.fruits()).toEqual(['apple']);
		expect(screen.getByRole('checkbox', { name: 'All' })).toHaveAttribute('aria-checked', 'mixed');
		fireEvent.click(screen.getByRole('checkbox', { name: 'All' }));
		await view.fixture.whenStable();
		expect(view.fixture.componentInstance.fruits()).toEqual(['apple', 'pear']);
		expect(screen.getByRole('checkbox', { name: 'Pear' })).toHaveAttribute('aria-checked', 'true');
	});
});
