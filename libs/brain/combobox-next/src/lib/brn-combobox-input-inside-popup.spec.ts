import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { find, get, input, settle, until } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox multiple (valueChange)="values.push($event)">
			<button brnComboboxTrigger data-testid="trigger">open</button>
			<div brnComboboxPopup *brnComboboxPortal data-testid="popup">
				<input brnComboboxInput data-testid="input" />
				<div brnComboboxList>
					<div brnComboboxItem value="Apple" data-testid="Apple">Apple</div>
					<div brnComboboxItem value="Banana" data-testid="Banana">Banana</div>
				</div>
			</div>
		</div>
	`,
})
class InputInsidePopupHost {
	public readonly values: unknown[] = [];
}

describe('BrnCombobox with the input inside the popup', () => {
	let fixture: ComponentFixture<InputInsidePopupHost>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(InputInsidePopupHost);
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('clears the query and stays open after a multiple pick', async () => {
		await userEvent.click(get('trigger'));
		await until(fixture, () => {
			expect(find('input')).not.toBeNull();
		});
		await userEvent.type(input(), 'an');
		await until(fixture, () => {
			expect(input().value).toBe('an');
		});
		get('Banana').click();
		await until(fixture, () => {
			expect(fixture.componentInstance.values).toEqual([['Banana']]);
			expect(input().value).toBe('');
		});
		await settle(fixture);
		expect(find('popup')).not.toBeNull();
	});
});
