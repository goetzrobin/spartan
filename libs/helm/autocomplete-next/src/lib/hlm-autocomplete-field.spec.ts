import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { HlmFieldImports } from '@spartan-ng/helm/field-next';
import { render } from '@testing-library/angular';
import { HlmAutocompleteImports } from '../index';

@Component({
	selector: 'hlm-autocomplete-aria-invalid-host',
	imports: [ReactiveFormsModule, HlmAutocompleteImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div hlmAutocomplete [formControl]="control">
			<input hlmAutocompleteInput aria-label="Character" placeholder="Search" [aria-invalid]="override()" />
			<div hlmAutocompleteContent *hlmAutocompletePortal>
				<div hlmAutocompleteList>
					<div hlmAutocompleteItem value="Doc Brown">Doc Brown</div>
				</div>
			</div>
		</div>
	`,
})
class AriaInvalidHost {
	public readonly control = new FormControl<string | null>(null, [Validators.required]);
	public readonly override = signal<boolean | undefined>(undefined);
}

@Component({
	selector: 'hlm-autocomplete-field-host',
	imports: [ReactiveFormsModule, HlmFieldImports, HlmAutocompleteImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form [formGroup]="form">
			<div hlmField validationMode="onBlur">
				<div hlmFieldLabel [nativeLabel]="false">Framework *</div>
				<div hlmAutocomplete formControlName="framework">
					<input hlmAutocompleteInput placeholder="Search characters" />
					<div hlmAutocompleteContent *hlmAutocompletePortal>
						<div hlmAutocompleteEmpty>No characters found.</div>
						<div hlmAutocompleteList>
							<div hlmAutocompleteItem value="Marty McFly">Marty McFly</div>
							<div hlmAutocompleteItem value="Doc Brown">Doc Brown</div>
						</div>
					</div>
				</div>
				<p hlmFieldDescription>Pick the framework you use most.</p>
				<hlm-field-error>Select a framework.</hlm-field-error>
			</div>
		</form>
	`,
})
class FieldHost {
	public readonly form = new FormGroup({
		framework: new FormControl('', { validators: [Validators.required] }),
	});
}

function input(container: Element): HTMLInputElement {
	const element = container.querySelector<HTMLInputElement>('input[data-slot="autocomplete-input"]');
	if (element === null) throw new Error('no autocomplete input');
	return element;
}

describe('HlmAutocomplete aria-invalid', () => {
	it('is not announced while the error state matcher does not report the error [old-ac-7]', async () => {
		const { container, fixture } = await render(AriaInvalidHost);

		expect(fixture.componentInstance.control.invalid).toBe(true);
		expect(input(container)).not.toHaveAttribute('aria-invalid');
		expect(input(container)).not.toHaveAttribute('data-invalid');
	});

	it('is announced once the error state matcher reports the error [old-ac-8]', async () => {
		const { container, fixture } = await render(AriaInvalidHost);
		fixture.componentInstance.control.markAsTouched();
		fixture.detectChanges();

		await expect.element(input(container)).toHaveAttribute('aria-invalid', 'true');
	});

	it('can be set by the consumer [old-ac-9]', async () => {
		const { container, fixture } = await render(AriaInvalidHost);
		fixture.componentInstance.override.set(true);
		fixture.detectChanges();

		await expect.element(input(container)).toHaveAttribute('aria-invalid', 'true');
	});

	it('keeps an explicit false from the consumer over the error state matcher [old-ac-10]', async () => {
		const { container, fixture } = await render(AriaInvalidHost);
		fixture.componentInstance.control.markAsTouched();
		fixture.componentInstance.override.set(false);
		fixture.detectChanges();
		await fixture.whenStable();

		expect(input(container)).not.toHaveAttribute('aria-invalid');
		expect(input(container)).toHaveAttribute('data-invalid', '');

		fixture.componentInstance.override.set(undefined);
		fixture.detectChanges();

		await expect.element(input(container)).toHaveAttribute('aria-invalid', 'true');
	});
});

describe('HlmAutocomplete in a field', () => {
	it('adds description and error ids to aria-describedby [old-ac-11]', async () => {
		const { container, fixture } = await render(FieldHost);
		const host = fixture.componentInstance;
		host.form.markAllAsTouched();
		host.form.get('framework')?.updateValueAndValidity();
		fixture.detectChanges();
		await fixture.whenStable();
		fixture.detectChanges();

		const description = container.querySelector('[data-slot="field-description"]');
		const error = container.querySelector('[data-slot="field-error"]');

		expect(host.form.invalid).toBe(true);
		expect(description).toBeTruthy();
		expect(error).toBeTruthy();

		const describedBy = input(container).getAttribute('aria-describedby') ?? '';
		expect(describedBy.split(' ')).toContain(description?.id);
		expect(describedBy.split(' ')).toContain(error?.id);
	});
});
