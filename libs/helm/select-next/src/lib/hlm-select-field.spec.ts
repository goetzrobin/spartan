import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { HlmFieldImports } from '@spartan-ng/helm/field-next';
import { render } from '@testing-library/angular';
import { HlmSelectImports } from '../index';

@Component({
	selector: 'hlm-aria-invalid-host',
	imports: [ReactiveFormsModule, HlmSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-select [formControl]="control">
			<button hlmSelectTrigger aria-label="Fruit" [aria-invalid]="override()">
				<hlm-select-value placeholder="Select a fruit" />
			</button>
			<hlm-select-content *hlmSelectPortal>
				<hlm-select-item value="apple">Apple</hlm-select-item>
			</hlm-select-content>
		</hlm-select>
	`,
})
class AriaInvalidHost {
	public readonly control = new FormControl<string | null>(null, [Validators.required]);
	public readonly override = signal<boolean | undefined>(undefined);
}

@Component({
	selector: 'hlm-select-field-host',
	imports: [ReactiveFormsModule, HlmSelectImports, HlmFieldImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form [formGroup]="form">
			<div hlmField validationMode="onBlur">
				<div hlmFieldLabel [nativeLabel]="false">Fruit *</div>
				<hlm-select formControlName="fruit" class="w-56">
					<button hlmSelectTrigger>
						<hlm-select-value placeholder="Select a fruit" />
					</button>
					<hlm-select-content *hlmSelectPortal>
						<hlm-select-group>
							<hlm-select-label>Fruits</hlm-select-label>
							<hlm-select-item value="apple">Apple</hlm-select-item>
							<hlm-select-item value="banana">Banana</hlm-select-item>
						</hlm-select-group>
					</hlm-select-content>
				</hlm-select>
				<p hlmFieldDescription>Choose your favorite fruit.</p>
				<hlm-field-error>Pick a fruit to continue.</hlm-field-error>
			</div>
		</form>
	`,
})
class FieldHost {
	public readonly form = new FormGroup({
		fruit: new FormControl('', { validators: [Validators.required] }),
	});
}

@Component({
	selector: 'hlm-select-id-host',
	imports: [HlmSelectImports, HlmFieldImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div hlmField>
			<label hlmFieldLabel>Fruit</label>
			<hlm-select [id]="id()">
				<button hlmSelectTrigger><hlm-select-value placeholder="Select a fruit" /></button>
			</hlm-select>
		</div>
	`,
})
class IdHost {
	public readonly id = signal('first');
}

function trigger(container: Element): HTMLButtonElement {
	const button = container.querySelector<HTMLButtonElement>('button[data-slot="select-trigger"]');
	if (button === null) throw new Error('no select trigger');
	return button;
}

describe('HlmSelect aria-invalid', () => {
	it('is not announced while the error state matcher does not report the error [old-sel-3]', async () => {
		const { container, fixture } = await render(AriaInvalidHost);

		expect(fixture.componentInstance.control.invalid).toBe(true);
		expect(trigger(container)).not.toHaveAttribute('aria-invalid');
	});

	it('is announced once the error state matcher reports the error [old-sel-4]', async () => {
		const { container, fixture } = await render(AriaInvalidHost);
		fixture.componentInstance.control.markAsTouched();
		fixture.detectChanges();

		await expect.element(trigger(container)).toHaveAttribute('aria-invalid', 'true');
	});

	it('can be set by the consumer [old-sel-5]', async () => {
		const { container, fixture } = await render(AriaInvalidHost);
		fixture.componentInstance.override.set(true);
		fixture.detectChanges();

		await expect.element(trigger(container)).toHaveAttribute('aria-invalid', 'true');
	});

	it('keeps an explicit false from the consumer over the error state matcher [old-sel-6]', async () => {
		const { container, fixture } = await render(AriaInvalidHost);
		fixture.componentInstance.control.markAsTouched();
		fixture.componentInstance.override.set(false);
		fixture.detectChanges();
		await fixture.whenStable();

		expect(trigger(container)).not.toHaveAttribute('aria-invalid');

		fixture.componentInstance.override.set(undefined);
		fixture.detectChanges();

		await expect.element(trigger(container)).toHaveAttribute('aria-invalid', 'true');
	});
});

describe('HlmSelect in a field', () => {
	it('assigns description/error ids to the trigger [old-sel-7]', async () => {
		const { container, fixture } = await render(FieldHost);
		const host = fixture.componentInstance;
		host.form.markAllAsTouched();
		host.form.get('fruit')?.updateValueAndValidity();
		fixture.detectChanges();
		await fixture.whenStable();
		fixture.detectChanges();

		const description = container.querySelector('[data-slot="field-description"]');
		const error = container.querySelector('[data-slot="field-error"]');

		expect(host.form.invalid).toBe(true);
		expect(description).toBeTruthy();
		expect(error).toBeTruthy();

		const describedBy = trigger(container).getAttribute('aria-describedby') ?? '';
		expect(describedBy.split(' ')).toContain(description?.id);
		expect(describedBy.split(' ')).toContain(error?.id);
	});

	it('is named by the label of the field it sits in [old-sel-28]', async () => {
		const { container } = await render(FieldHost);

		await expect.element(trigger(container)).toHaveAccessibleName('Fruit *');
	});

	it('keeps the field label on the trigger when the id of the select changes', async () => {
		const { container, fixture } = await render(IdHost);
		expect(trigger(container).id).toBe('first');

		fixture.componentInstance.id.set('second');
		fixture.detectChanges();
		await fixture.whenStable();

		expect(trigger(container).id).toBe('second');
		expect(container.querySelector('label')).toHaveAttribute('for', 'second');
	});
});
