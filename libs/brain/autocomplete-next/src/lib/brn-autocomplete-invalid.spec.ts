import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { BrnFieldImports } from '@spartan-ng/brain/field-next';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnAutocompleteImports } from '../index';
import { get, settle } from './brn-autocomplete-testing.test';

@Component({
	imports: [BrnAutocompleteImports, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnAutocomplete [formControl]="control" [readOnly]="readOnly()">
			<input
				brnAutocompleteInput
				data-testid="input"
				[aria-invalid]="override()"
				[disabled]="partDisabled() || inputDisabled()"
			/>
			<button brnAutocompleteTrigger data-testid="trigger" [disabled]="partDisabled()">open</button>
		</div>
	`,
})
class BesideHost {
	public readonly control = new FormControl('', { nonNullable: true, validators: [Validators.required] });
	public readonly override = signal<boolean | undefined>(undefined);
	public readonly partDisabled = signal(false);
	public readonly inputDisabled = signal(false);
	public readonly readOnly = signal(false);
}

@Component({
	imports: [BrnAutocompleteImports, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnAutocomplete [formControl]="control" [readOnly]="readOnly()">
			<button brnAutocompleteTrigger data-testid="trigger" [aria-invalid]="override()" [disabled]="partDisabled()">
				open
			</button>
			<div brnAutocompletePopup *brnAutocompletePortal>
				<input brnAutocompleteInput data-testid="input" />
				<div brnAutocompleteList><div brnAutocompleteItem value="a">a</div></div>
			</div>
		</div>
	`,
})
class InPopupHost {
	public readonly control = new FormControl('', { nonNullable: true, validators: [Validators.required] });
	public readonly override = signal<boolean | undefined>(undefined);
	public readonly partDisabled = signal(false);
	public readonly readOnly = signal(false);
}

@Component({
	imports: [BrnAutocompleteImports, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnAutocomplete>
			<button brnAutocompleteTrigger data-testid="outer">open</button>
			<div brnAutocompletePopup *brnAutocompletePortal>
				<div brnAutocomplete [formControl]="control"><input brnAutocompleteInput data-testid="input" /></div>
			</div>
		</div>
	`,
})
class NestedHost {
	public readonly control = new FormControl('', { nonNullable: true, validators: [Validators.required] });
}

@Component({
	imports: [BrnAutocompleteImports, BrnFieldImports, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField>
			<div brnAutocomplete>
				<button brnAutocompleteTrigger data-testid="trigger">open</button>
				<div brnAutocompletePopup *brnAutocompletePortal>
					<input brnAutocompleteInput data-testid="input" />
				</div>
			</div>
			<p brnFieldDescription id="hint">Pick one.</p>
		</div>
	`,
})
class DescribedHost {}

@Component({
	imports: [BrnAutocompleteImports, BrnFieldImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField>
			<div brnAutocomplete>
				<input brnAutocompleteInput data-testid="input" />
				<button brnAutocompleteTrigger data-testid="trigger">open</button>
			</div>
			<p brnFieldDescription id="hint">Pick one.</p>
		</div>
	`,
})
class BesideDescribedHost {}

@Component({
	imports: [BrnAutocompleteImports, BrnFieldImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnAutocomplete>
			<input brnAutocompleteInput data-testid="input" aria-describedby="own-input" />
			<button brnAutocompleteTrigger data-testid="trigger" aria-describedby="own-trigger">open</button>
		</div>
		<div brnField>
			<div brnAutocomplete>
				<input brnAutocompleteInput data-testid="field-input" aria-describedby="own" />
			</div>
			<p brnFieldDescription id="hint">Pick one.</p>
		</div>
		<div brnField>
			<div brnAutocomplete>
				<button brnAutocompleteTrigger data-testid="field-trigger" aria-describedby="own">open</button>
				<div brnAutocompletePopup *brnAutocompletePortal><input brnAutocompleteInput /></div>
			</div>
			<p brnFieldDescription id="hint-2">Pick one.</p>
		</div>
	`,
})
class OwnDescriptionHost {}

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

	it('announces the input and the trigger beside it, and marks the input alone for one red border', async () => {
		const host = await beside();
		expect(marks('input')).toEqual(NONE);
		host.control.markAsTouched();
		await settle(fixture);
		expect(marks('input')).toEqual(INVALID);
		expect(marks('trigger')).toEqual(['true', '', null]);
	});

	it('has no mark again when the control becomes valid', async () => {
		const host = await beside();
		host.control.markAsTouched();
		await settle(fixture);
		expect(marks('input')).toEqual(INVALID);
		host.control.setValue('a');
		await settle(fixture);
		expect(marks('input')).toEqual(NONE);
	});

	it('lets aria-invalid on the input win over the form, and marks the box for either of them', async () => {
		const host = await beside();
		host.override.set(true);
		await settle(fixture);
		expect(marks('input')).toEqual(['true', null, 'true']);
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
		expect(marks('trigger')).toEqual(INVALID);
		await userEvent.click(get('trigger'));
		await settle(fixture);
		expect(marks('trigger')).toEqual(INVALID);
		expect(marks('input')).toEqual(NONE);
	});

	it('lets aria-invalid on the trigger win over the form', async () => {
		const created = TestBed.createComponent(InPopupHost);
		fixture = created;
		created.componentInstance.override.set(true);
		await settle(fixture);
		expect(marks('trigger')).toEqual(['true', null, 'true']);
		created.componentInstance.control.markAsTouched();
		created.componentInstance.override.set(false);
		await settle(fixture);
		expect(marks('trigger')).toEqual([null, '', 'true']);
	});

	it('marks an input beside no popup of its own, also inside the popup of another autocomplete', async () => {
		const created = TestBed.createComponent(NestedHost);
		fixture = created;
		created.componentInstance.control.markAsTouched();
		await settle(fixture);
		await userEvent.click(get('outer'));
		await settle(fixture);
		expect(marks('input')).toEqual(INVALID);
	});

	it('describes the trigger and not the input inside the popup, so that the error is read with it', async () => {
		fixture = TestBed.createComponent(DescribedHost);
		await settle(fixture);
		expect(get('trigger').getAttribute('aria-describedby')).toBe('hint');
		await userEvent.click(get('trigger'));
		await settle(fixture);
		expect(get('trigger').getAttribute('aria-describedby')).toBe('hint');
		expect(get('input').hasAttribute('aria-describedby')).toBe(false);
	});

	it('keeps an aria-describedby of the app, and adds the description of the field to it', async () => {
		fixture = TestBed.createComponent(OwnDescriptionHost);
		await settle(fixture);
		const described = (id: string): readonly string[] =>
			(get(id).getAttribute('aria-describedby') ?? '').split(' ').sort();
		expect(described('input')).toEqual(['own-input']);
		expect(described('trigger')).toEqual(['own-trigger']);
		expect(described('field-input')).toEqual(['hint', 'own']);
		expect(described('field-trigger')).toEqual(['hint-2', 'own']);
	});

	it('does not announce a disabled input or trigger as invalid, and keeps the box of the invalid control red', async () => {
		const host = await beside();
		host.control.markAsTouched();
		host.partDisabled.set(true);
		await settle(fixture);
		expect(marks('input')).toEqual([null, '', 'true']);
		expect(marks('trigger')).toEqual([null, '', null]);
	});

	it('keeps the box red when only the input is disabled, as the trigger is still announced', async () => {
		const host = await beside();
		host.control.markAsTouched();
		host.inputDisabled.set(true);
		await settle(fixture);
		expect(marks('input')).toEqual([null, '', 'true']);
		expect(marks('trigger')).toEqual(['true', '', null]);
	});

	it('does not announce a disabled trigger whose input is inside the popup, and keeps its box red', async () => {
		const created = TestBed.createComponent(InPopupHost);
		fixture = created;
		created.componentInstance.control.markAsTouched();
		created.componentInstance.partDisabled.set(true);
		await settle(fixture);
		expect(marks('trigger')).toEqual([null, '', 'true']);
	});

	it('announces a read-only input and the trigger beside it as invalid, as Base UI does', async () => {
		const host = await beside();
		host.control.markAsTouched();
		host.readOnly.set(true);
		await settle(fixture);
		expect(get('input').hasAttribute('data-readonly')).toBe(true);
		expect(marks('input')).toEqual(INVALID);
		expect(marks('trigger')).toEqual(['true', '', null]);
	});

	it('announces a read-only trigger as invalid, as Base UI does', async () => {
		const created = TestBed.createComponent(InPopupHost);
		fixture = created;
		created.componentInstance.control.markAsTouched();
		created.componentInstance.readOnly.set(true);
		await settle(fixture);
		expect(get('trigger').hasAttribute('data-readonly')).toBe(true);
		expect(marks('trigger')).toEqual(INVALID);
	});

	it('describes the input and the trigger beside it with the field', async () => {
		fixture = TestBed.createComponent(BesideDescribedHost);
		await settle(fixture);
		expect(get('input').getAttribute('aria-describedby')).toBe('hint');
		expect(get('trigger').getAttribute('aria-describedby')).toBe('hint');
	});
});
