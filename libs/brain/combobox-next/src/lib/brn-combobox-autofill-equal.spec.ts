import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnFormControlChangeDetails } from '@spartan-ng/brain/form-control-next';
import { afterEach, describe, expect, it } from 'vitest';
import { BrnComboboxImports } from '../index';
import { settle, until } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox name="country" [items]="items" defaultValue="CA" (valueChangeDetails)="changes.push($event)">
			<input brnComboboxInput />
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList>
					@for (item of items; track item) {
						<div brnComboboxItem [value]="item">{{ item }}</div>
					}
				</div>
			</div>
		</div>
	`,
})
class EqualAutofillHost {
	public readonly items = ['US', 'CA'];
	public readonly changes: BrnFormControlChangeDetails<unknown>[] = [];
}

describe('BrnCombobox autofill of the current value', () => {
	let fixture: ComponentFixture<EqualAutofillHost>;

	afterEach(() => {
		fixture.destroy();
	});

	it('announces the value again, as Base UI sets it without an equality check', async () => {
		fixture = TestBed.createComponent(EqualAutofillHost);
		await settle(fixture);
		const hidden = document.querySelector<HTMLInputElement>('input[name="country"]');
		if (hidden === null) throw new Error('no hidden input named country');
		hidden.value = 'CA';
		hidden.dispatchEvent(new InputEvent('input', { bubbles: true }));
		await until(fixture, () => {
			expect(fixture.componentInstance.changes.map((change) => change.value)).toEqual(['CA']);
		});
	});
});
