import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnAutocompleteImports } from '../index';
import { get, settle } from './brn-autocomplete-testing.test';

@Component({
	imports: [BrnAutocompleteImports, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnAutocomplete [formControl]="control">
			<input brnAutocompleteInput data-testid="input" [aria-invalid]="override()" />
			<button brnAutocompleteTrigger data-testid="trigger">open</button>
		</div>
	`,
})
class BesideHost {
	public readonly control = new FormControl('', { nonNullable: true, validators: [Validators.required] });
	public readonly override = signal<boolean | undefined>(undefined);
}

@Component({
	imports: [BrnAutocompleteImports, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnAutocomplete [formControl]="control">
			<button brnAutocompleteTrigger data-testid="trigger">open</button>
			<div brnAutocompletePopup *brnAutocompletePortal>
				<input brnAutocompleteInput data-testid="input" />
				<div brnAutocompleteList><div brnAutocompleteItem value="a">a</div></div>
			</div>
		</div>
	`,
})
class InPopupHost {
	public readonly control = new FormControl('', { nonNullable: true, validators: [Validators.required] });
}

const NONE = [null, null, null];
const INVALID = ['true', '', 'true'];

function marks(id: string): readonly (string | null)[] {
	return ['aria-invalid', 'data-invalid', 'data-matches-spartan-invalid'].map((name) => get(id).getAttribute(name));
}

describe('an invalid autocomplete', () => {
	let fixture: ComponentFixture<unknown>;

	afterEach(() => {
		fixture.destroy();
	});

	async function beside(): Promise<BesideHost> {
		const created = TestBed.createComponent(BesideHost);
		fixture = created;
		await settle(created);
		return created.componentInstance;
	}

	it('marks the input alone once the form shows the error, so that its box has one red border', async () => {
		const host = await beside();
		expect(marks('input')).toEqual(NONE);
		host.control.markAsTouched();
		await settle(fixture);
		expect(marks('input')).toEqual(INVALID);
		expect(marks('trigger')).toEqual(NONE);
	});

	it('has no mark again when the control becomes valid', async () => {
		const host = await beside();
		host.control.markAsTouched();
		host.control.setValue('a');
		await settle(fixture);
		expect(marks('input')).toEqual(NONE);
	});

	it('lets aria-invalid on the input win over the form, and keeps the mark of the form', async () => {
		const host = await beside();
		host.override.set(true);
		await settle(fixture);
		expect(marks('input')).toEqual(['true', null, null]);
		host.control.markAsTouched();
		host.override.set(false);
		await settle(fixture);
		expect(marks('input')).toEqual([null, '', 'true']);
	});

	it('marks the trigger and not the input inside the popup, as Base UI does', async () => {
		const created = TestBed.createComponent(InPopupHost);
		fixture = created;
		created.componentInstance.control.markAsTouched();
		await settle(fixture);
		await userEvent.click(get('trigger'));
		await settle(fixture);
		expect(marks('trigger')).toEqual(INVALID);
		expect(marks('input')).toEqual(NONE);
	});
});
