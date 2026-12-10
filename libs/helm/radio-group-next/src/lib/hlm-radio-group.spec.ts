import { ChangeDetectionStrategy, Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { HlmFieldImports } from '@spartan-ng/helm/field-next';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { HlmRadioGroupImports } from '../index';

@Component({
	selector: 'hlm-radio-group-a11y-host',
	imports: [ReactiveFormsModule, HlmRadioGroupImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-radio-group [formControl]="control" aria-describedby="plan-hint" [aria-invalid]="serverError()">
			<hlm-radio value="free" id="free" />
			<label for="free">Free</label>
			<hlm-radio value="pro" id="pro" />
			<label for="pro">Pro</label>
		</hlm-radio-group>
		<p id="plan-hint">Pick a plan.</p>
	`,
})
class RadioGroupHost {
	public readonly control = new FormControl<string | null>(null, [Validators.required]);
	public readonly serverError = signal<boolean | undefined>(undefined);
}

@Component({
	selector: 'hlm-radio-group-field-host',
	imports: [ReactiveFormsModule, HlmFieldImports, HlmRadioGroupImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form [formGroup]="form">
			<div hlmField validationMode="onBlur">
				<label hlmFieldLabel for="plan">Plan *</label>
				<hlm-radio-group id="plan" formControlName="plan" class="text-sm font-medium">
					<hlm-radio value="monthly" aria-label="Monthly" />
					<hlm-radio value="annual" aria-label="Annual" />
				</hlm-radio-group>
				<p hlmFieldDescription>Select a billing plan.</p>
				<hlm-field-error>Choose a plan to continue.</hlm-field-error>
			</div>
		</form>
	`,
})
class RadioGroupFieldHost {
	public readonly form = new FormGroup({
		plan: new FormControl('', { validators: [Validators.required] }),
	});
}

const zoneless = { providers: [provideZonelessChangeDetection()] };

describe('HlmRadioGroup accessibility', () => {
	it('announces invalid only once the error state matcher reports it [old-rad-4, ng-rg-1]', async () => {
		const view = await render(RadioGroupHost, zoneless);
		const group = screen.getByRole('radiogroup');
		expect(group).not.toHaveAttribute('aria-invalid');
		expect(group).not.toHaveAttribute('data-invalid');
		for (const radio of screen.getAllByRole('radio')) expect(radio).not.toHaveAttribute('aria-invalid');

		view.fixture.componentInstance.control.markAsTouched();
		await view.fixture.whenStable();
		expect(group).toHaveAttribute('aria-invalid', 'true');
		expect(group).toHaveAttribute('data-invalid', '');
		expect(group).toHaveAttribute('data-matches-spartan-invalid', 'true');
		for (const radio of screen.getAllByRole('radio')) {
			expect(radio).toHaveAttribute('aria-invalid', 'true');
			expect(radio).toHaveAttribute('data-matches-spartan-invalid', 'true');
		}
	});

	it('lets the consumer override aria-invalid [old-rad-5, ng-rg-2]', async () => {
		const view = await render(RadioGroupHost, zoneless);
		view.fixture.componentInstance.control.setValue('pro');
		view.fixture.componentInstance.serverError.set(true);
		await view.fixture.whenStable();
		expect(screen.getByRole('radiogroup')).toHaveAttribute('aria-invalid', 'true');
		view.fixture.componentInstance.serverError.set(false);
		view.fixture.componentInstance.control.setValue(null);
		view.fixture.componentInstance.control.markAsTouched();
		await view.fixture.whenStable();
		expect(screen.getByRole('radiogroup')).not.toHaveAttribute('aria-invalid');
	});

	it('keeps the consumer provided aria-describedby [old-rad-6, ng-rg-3]', async () => {
		await render(RadioGroupHost, zoneless);
		expect(screen.getByRole('radiogroup')).toHaveAttribute('aria-describedby', 'plan-hint');
	});
});

describe('HlmRadioGroup form integration', () => {
	it('propagates description/error ids to the radio group [old-rad-7]', async () => {
		const view = await render(RadioGroupFieldHost, zoneless);
		const host = view.fixture.componentInstance;
		const description = view.container.querySelector('[data-slot="field-description"]');
		const error = view.container.querySelector('[data-slot="field-error"]');
		const group = screen.getByRole('radiogroup');
		expect(host.form.invalid).toBe(true);
		expect(description).toBeTruthy();
		expect(error).toBeTruthy();
		expect(group).toHaveAttribute('aria-describedby', description!.id);

		host.form.markAllAsTouched();
		host.form.get('plan')?.updateValueAndValidity();
		await view.fixture.whenStable();
		expect(group).toHaveAttribute('aria-describedby', `${description!.id} ${error!.id}`);
		for (const radio of screen.getAllByRole('radio')) {
			expect(radio).toHaveAttribute('aria-describedby', `${description!.id} ${error!.id}`);
		}
	});

	it('labels the group from the field label [ng-rg-20]', async () => {
		const view = await render(RadioGroupFieldHost, zoneless);
		const group = screen.getByRole('radiogroup');
		const label = view.container.querySelector<HTMLLabelElement>('label[data-slot="field-label"]');
		expect(label).toHaveAttribute('for', group.id);
		await expect.element(group).toHaveAttribute('aria-labelledby', label!.id);
	});
});

describe('HlmRadioGroup', () => {
	it('styles the group, the item and the indicator as shadcn does, and keeps the host out of the layout [ng-rg-21]', async () => {
		const user = userEvent.setup();
		const view = await render(
			`<hlm-radio-group defaultValue="b" class="custom-group">
				<label><hlm-radio value="a" id="a" class="custom-item" />A</label>
				<label><hlm-radio value="b" />B</label>
			</hlm-radio-group>`,
			{ imports: [...HlmRadioGroupImports], ...zoneless },
		);
		const group = screen.getByRole('radiogroup');
		const [a, b] = screen.getAllByRole('radio') as [HTMLElement, HTMLElement];
		expect(group).toHaveAttribute('data-slot', 'radio-group');
		expect(group).toHaveClass('spartan-radio-group', 'w-full', 'custom-group');
		expect(a.closest('hlm-radio')).toHaveClass('contents');
		expect(a.closest('hlm-radio')).toHaveAttribute('id', 'a-radio');
		expect(a).toHaveAttribute('data-slot', 'radio-group-item');
		expect(a).toHaveClass('spartan-radio-group-item', 'custom-item');
		expect(a.querySelector('[data-slot="radio-group-indicator"]')).toBeNull();
		const indicator = b.querySelector('[data-slot="radio-group-indicator"]');
		expect(indicator).toHaveClass('spartan-radio-group-indicator');
		expect(indicator?.querySelector('.spartan-radio-group-indicator-icon')).not.toBeNull();

		await user.click(screen.getByText('A'));
		await view.fixture.whenStable();
		expect(a).toHaveAttribute('aria-checked', 'true');
		expect(a.querySelector('[data-slot="radio-group-indicator"]')).not.toBeNull();
		await expect.poll(() => b.querySelector('[data-slot="radio-group-indicator"]')).toBeNull();
	});
});
