import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { BrnFieldImports } from '@spartan-ng/brain/field-next';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { HlmComboboxImports } from '../index';

@Component({
	imports: [HlmComboboxImports, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-combobox [formControl]="control">
			<input hlmComboboxInput data-testid="input" [aria-invalid]="override()" />
			<button hlmComboboxTrigger data-testid="trigger" [aria-invalid]="override()">open</button>
		</hlm-combobox>
		<hlm-combobox multiple [forceInvalid]="forced()">
			<hlm-combobox-chips data-testid="chips"><input hlmComboboxInput /></hlm-combobox-chips>
		</hlm-combobox>
	`,
})
class InvalidHost {
	public readonly control = new FormControl<string | null>(null, [Validators.required]);
	public readonly override = signal<boolean | undefined>(undefined);
	public readonly forced = signal(false);
}

@Component({
	imports: [HlmComboboxImports, BrnFieldImports, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form [formGroup]="form">
			<div brnField validationMode="onBlur" data-testid="field">
				<hlm-combobox formControlName="framework">
					<input hlmComboboxInput data-testid="input" />
				</hlm-combobox>
			</div>
		</form>
	`,
})
class FieldHost {
	public readonly form = new FormGroup({
		framework: new FormControl<string | null>(null, [Validators.required]),
	});
}

function get(id: string): HTMLElement {
	const element = document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

describe('HlmCombobox invalid', () => {
	let fixture: ComponentFixture<InvalidHost>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(InvalidHost);
		await fixture.whenStable();
	});

	afterEach(() => {
		fixture.destroy();
	});

	async function touched(): Promise<void> {
		fixture.componentInstance.control.markAsTouched();
		fixture.changeDetectorRef.markForCheck();
		await fixture.whenStable();
	}

	it('announces the input and the trigger as invalid once the form shows the error [old-cbx-47]', async () => {
		expect(get('input').hasAttribute('aria-invalid')).toBe(false);
		await touched();
		expect(get('input').getAttribute('aria-invalid')).toBe('true');
		expect(get('trigger').getAttribute('aria-invalid')).toBe('true');
	});

	it('takes aria-invalid from the consumer [old-cbx-48]', async () => {
		fixture.componentInstance.override.set(true);
		await fixture.whenStable();
		expect(get('input').getAttribute('aria-invalid')).toBe('true');
		expect(get('trigger').getAttribute('aria-invalid')).toBe('true');
	});

	it('keeps an explicit false from the consumer over the form [old-cbx-49]', async () => {
		await touched();
		fixture.componentInstance.override.set(false);
		await fixture.whenStable();
		expect(get('input').hasAttribute('aria-invalid')).toBe(false);
		expect(get('input').hasAttribute('data-invalid')).toBe(true);
		fixture.componentInstance.override.set(undefined);
		await fixture.whenStable();
		expect(get('input').getAttribute('aria-invalid')).toBe('true');
	});

	it('marks the chips box, which carries the error border, with forceInvalid on the root', async () => {
		expect(get('chips').hasAttribute('data-matches-spartan-invalid')).toBe(false);
		fixture.componentInstance.forced.set(true);
		await fixture.whenStable();
		expect(get('chips').getAttribute('data-matches-spartan-invalid')).toBe('true');
	});
});

describe('HlmCombobox invalid in a field', () => {
	it('sets aria-invalid on the input when form is invalid and touched [old-cbx-45]', async () => {
		const fixture = TestBed.createComponent(FieldHost);
		await fixture.whenStable();
		expect(get('input').hasAttribute('aria-invalid')).toBe(false);
		expect(get('input').hasAttribute('data-touched')).toBe(false);
		fixture.componentInstance.form.controls.framework.markAsTouched();
		await expect
			.poll(() => {
				fixture.detectChanges();
				return get('input').getAttribute('aria-invalid');
			})
			.toBe('true');
		expect(get('input').hasAttribute('data-touched')).toBe(true);
		expect(get('field').hasAttribute('data-invalid')).toBe(true);
		fixture.destroy();
	});
});
