import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { find, get, settle, shownOnPage, until } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox [items]="['a', 'b']">
			<div brnComboboxInputGroup style="padding: 10px">
				<span data-testid="pad">padding</span>
				<input brnComboboxInput data-testid="input" />
				<button brnComboboxTrigger data-testid="trigger">Open</button>
			</div>
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList data-testid="list">
					<div brnComboboxItem value="a">a</div>
					<div brnComboboxItem value="b">b</div>
				</div>
			</div>
		</div>
	`,
})
class InputGroupInsideHost {}

describe('ComboboxInputGroup.test.tsx inside press on the rewrite', () => {
	let fixture: ComponentFixture<unknown>;

	afterEach(() => {
		fixture.destroy();
	});

	function listShown(): boolean {
		return shownOnPage(find('list'));
	}

	it('should not dismiss the popup when clicking inside the input group [cbx-84]', async () => {
		fixture = TestBed.createComponent(InputGroupInsideHost);
		await settle(fixture);
		await userEvent.click(get('trigger'));
		await until(fixture, () => {
			expect(listShown()).toBe(true);
		});
		await userEvent.click(get('pad'));
		await settle(fixture);
		expect(listShown()).toBe(true);
	});
});
