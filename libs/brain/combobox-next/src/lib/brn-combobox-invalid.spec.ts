import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { BrnFieldImports } from '@spartan-ng/brain/field-next';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { get, settle } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox [formControl]="control">
			<div brnComboboxInputGroup data-testid="group">
				<input brnComboboxInput data-testid="input" [aria-invalid]="override()" [disabled]="partDisabled()" />
			</div>
			<button brnComboboxTrigger data-testid="trigger" [disabled]="partDisabled()">open</button>
		</div>
	`,
})
class BesideHost {
	public readonly control = new FormControl<string | null>(null, [Validators.required]);
	public readonly override = signal<boolean | undefined>(undefined);
	public readonly partDisabled = signal(false);
}

@Component({
	imports: [BrnComboboxImports, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox multiple [formControl]="control">
			<div brnComboboxChips data-testid="chips"><input brnComboboxInput data-testid="input" /></div>
		</div>
	`,
})
class ChipsHost {
	public readonly control = new FormControl<string[]>([], [Validators.required]);
}

@Component({
	imports: [BrnComboboxImports, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox [formControl]="control">
			<button brnComboboxTrigger data-testid="trigger" [aria-invalid]="override()">open</button>
			<div brnComboboxPopup *brnComboboxPortal>
				<input brnComboboxInput data-testid="input" />
				<div brnComboboxList><div brnComboboxItem value="a">a</div></div>
			</div>
		</div>
	`,
})
class InPopupHost {
	public readonly control = new FormControl<string | null>(null, [Validators.required]);
	public readonly override = signal<boolean | undefined>(undefined);
}

@Component({
	imports: [BrnComboboxImports, BrnFieldImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField data-testid="field">
			<div brnCombobox [forceInvalid]="forced()">
				<div brnComboboxChips data-testid="chips"><input brnComboboxInput data-testid="input" /></div>
				<button brnComboboxTrigger data-testid="trigger">open</button>
			</div>
		</div>
	`,
})
class ForcedHost {
	public readonly forced = signal(false);
}

const NONE = [null, null, null];
const INVALID = ['true', '', 'true'];
const INVALID_BESIDE = ['true', '', null];

function marks(id: string): readonly (string | null)[] {
	return ['aria-invalid', 'data-invalid', 'data-matches-spartan-invalid'].map((name) => get(id).getAttribute(name));
}

describe('an invalid combobox', () => {
	let fixture: ComponentFixture<unknown>;

	afterEach(() => {
		fixture.destroy();
	});

	it('marks the input and the trigger beside it once the form shows the error [old-cbx-21] [old-cbx-23]', async () => {
		const created = TestBed.createComponent(BesideHost);
		fixture = created;
		await settle(fixture);
		expect(marks('input')).toEqual(NONE);
		created.componentInstance.control.markAsTouched();
		await settle(fixture);
		expect(marks('input')).toEqual(INVALID);
		expect(marks('trigger')).toEqual(INVALID_BESIDE);
	});

	it('gives the input group the state of the field, as Base UI does', async () => {
		const states = ['data-invalid', 'data-valid', 'data-touched', 'data-dirty', 'data-filled', 'data-focused'];
		const shown = () => states.filter((name) => get('group').hasAttribute(name));
		const created = TestBed.createComponent(BesideHost);
		fixture = created;
		await settle(fixture);
		expect(shown()).toEqual([]);
		created.componentInstance.control.markAsTouched();
		await settle(fixture);
		expect(shown()).toEqual(['data-invalid', 'data-touched']);
		created.componentInstance.control.setValue('a');
		created.componentInstance.control.markAsDirty();
		await settle(fixture);
		get('input').focus();
		await settle(fixture);
		expect(shown()).toEqual(['data-valid', 'data-touched', 'data-dirty', 'data-filled', 'data-focused']);
	});

	it('has no mark while the control is valid [old-cbx-22] [old-cbx-24]', async () => {
		const created = TestBed.createComponent(BesideHost);
		fixture = created;
		created.componentInstance.control.setValue('a');
		created.componentInstance.control.markAsTouched();
		await settle(fixture);
		expect(marks('input')).toEqual(NONE);
		expect(marks('trigger')).toEqual(NONE);
	});

	it('marks the input among chips, and the chips box for its border [old-cbx-2] [old-cbx-4]', async () => {
		const created = TestBed.createComponent(ChipsHost);
		fixture = created;
		await settle(fixture);
		expect(get('chips').hasAttribute('data-matches-spartan-invalid')).toBe(false);
		created.componentInstance.control.markAsTouched();
		await settle(fixture);
		expect(marks('input')).toEqual(INVALID);
		expect(get('chips').getAttribute('data-matches-spartan-invalid')).toBe('true');
	});

	it('has no mark on the input among chips while the control is valid [old-cbx-3]', async () => {
		const created = TestBed.createComponent(ChipsHost);
		fixture = created;
		created.componentInstance.control.setValue(['a']);
		created.componentInstance.control.markAsTouched();
		await settle(fixture);
		expect(marks('input')).toEqual(NONE);
	});

	it('marks the trigger and not the input inside the popup [old-cbx-30] [old-cbx-31]', async () => {
		const created = TestBed.createComponent(InPopupHost);
		fixture = created;
		created.componentInstance.control.markAsTouched();
		await settle(fixture);
		await userEvent.click(get('trigger'));
		await settle(fixture);
		expect(marks('trigger')).toEqual(INVALID);
		expect(marks('input')).toEqual(NONE);
	});

	it('lets aria-invalid on the input or the trigger win over the form', async () => {
		const created = TestBed.createComponent(BesideHost);
		fixture = created;
		created.componentInstance.override.set(true);
		await settle(fixture);
		expect(marks('input')).toEqual(['true', null, null]);
		created.componentInstance.control.markAsTouched();
		created.componentInstance.override.set(false);
		await settle(fixture);
		expect(marks('input')).toEqual([null, '', 'true']);
		fixture.destroy();

		const inPopup = TestBed.createComponent(InPopupHost);
		fixture = inPopup;
		inPopup.componentInstance.control.markAsTouched();
		inPopup.componentInstance.override.set(false);
		await settle(fixture);
		expect(marks('trigger')).toEqual([null, '', 'true']);
	});

	it('does not announce a disabled input or trigger as invalid', async () => {
		const created = TestBed.createComponent(BesideHost);
		fixture = created;
		created.componentInstance.control.markAsTouched();
		created.componentInstance.partDisabled.set(true);
		await settle(fixture);
		expect(get('input').hasAttribute('aria-invalid')).toBe(false);
		expect(get('trigger').hasAttribute('aria-invalid')).toBe(false);
	});

	it('is marked by forceInvalid on the root, with the field around it, and unmarked again', async () => {
		const created = TestBed.createComponent(ForcedHost);
		fixture = created;
		created.componentInstance.forced.set(true);
		await settle(fixture);
		expect(marks('input')).toEqual(INVALID);
		expect(marks('trigger')).toEqual(INVALID_BESIDE);
		expect(get('chips').getAttribute('data-matches-spartan-invalid')).toBe('true');
		expect(get('field').hasAttribute('data-invalid')).toBe(true);
		created.componentInstance.forced.set(false);
		await settle(fixture);
		expect(marks('input')).toEqual(NONE);
		expect(marks('trigger')).toEqual(NONE);
		expect(get('field').hasAttribute('data-invalid')).toBe(false);
	});
});
