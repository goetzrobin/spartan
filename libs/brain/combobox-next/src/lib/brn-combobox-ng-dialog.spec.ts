import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnDialogImports } from '@spartan-ng/brain/dialog-next';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { find, get, input, settle, until, visibleOptions } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports, BrnDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<ng-container brnDialog [defaultOpen]="true">
			<div brnDialogPopup *brnDialogPortal data-testid="dialog" style="position: fixed; top: 20px; left: 20px">
				<div brnCombobox>
					<button brnComboboxTrigger data-testid="dialog-combobox-button">Select</button>
					<div brnComboboxPopup *brnComboboxPortal data-testid="popup">
						<input brnComboboxInput data-testid="dialog-combobox-input" />
						<div brnComboboxList>
							@for (option of options; track option) {
								<div brnComboboxItem [value]="option">{{ option }}</div>
							}
						</div>
					</div>
				</div>
			</div>
		</ng-container>
	`,
})
class ComboboxInsideDialogHost {
	public readonly options = ['Apple', 'Banana', 'Cherry', 'Dragon Fruit', 'Elderberry'];
}

describe('BrnCombobox, ported from ng-primitives combobox-primitive.test.ts › NgpCombobox inside NgpDialog', () => {
	let fixture: ComponentFixture<ComboboxInsideDialogHost>;

	afterEach(() => fixture.destroy());

	async function openDialogWithCombobox(): Promise<HTMLInputElement> {
		fixture = TestBed.createComponent(ComboboxInsideDialogHost);
		await settle(fixture);
		await until(fixture, () => expect(find('dialog')).not.toBeNull());
		await userEvent.click(get('dialog-combobox-button'));
		await until(fixture, () => expect(find('popup')).not.toBeNull());
		return input('dialog-combobox-input');
	}

	it("should not yank focus from the combobox input inside the dialog's dropdown [ngcbx-183]", async () => {
		const field = await openDialogWithCombobox();
		field.focus();
		await settle(fixture);
		expect(document.activeElement).toBe(field);
		await until(fixture, () => expect(document.activeElement).toBe(field));
	});

	it('should let the user type into the combobox input inside the dialog [ngcbx-184]', async () => {
		const field = await openDialogWithCombobox();
		field.focus();
		expect(document.activeElement).toBe(field);
		await userEvent.keyboard('App');
		await until(fixture, () => expect(field.value).toBe('App'));
		expect(document.activeElement).toBe(field);
		expect(visibleOptions().map((option) => option.textContent?.trim())).toEqual(['Apple']);
	});
});
