import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { get, input, settle } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<label for="fruit">Fruit</label>
		<div brnCombobox id="fruit">
			<input brnComboboxInput data-testid="input" />
		</div>
	`,
})
class PlainIdHost {}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<label for="fruit">Fruit</label>
		<div brnCombobox id="fruit">
			<button brnComboboxTrigger data-testid="trigger">open</button>
			<div brnComboboxPopup *brnComboboxPortal>
				<input brnComboboxInput data-testid="input" />
				<div brnComboboxList><div brnComboboxItem value="a">a</div></div>
			</div>
		</div>
	`,
})
class PopupInputHost {}

function owners(id: string): Element[] {
	return Array.from(document.querySelectorAll(`[id="${id}"]`));
}

describe('BrnCombobox root id', () => {
	let fixture: ComponentFixture<unknown>;

	afterEach(() => {
		fixture.destroy();
	});

	it('gives a plain id to the input only, so that a label finds the input', async () => {
		fixture = TestBed.createComponent(PlainIdHost);
		await settle(fixture);
		expect(owners('fruit')).toEqual([input()]);
		expect(document.querySelector('label')?.control).toBe(input());
	});

	it('gives a plain id to the trigger only when the input is inside the popup', async () => {
		fixture = TestBed.createComponent(PopupInputHost);
		await settle(fixture);
		await userEvent.click(get('trigger'));
		await settle(fixture);
		expect(owners('fruit')).toEqual([get('trigger')]);
		expect(document.querySelector('label')?.control).toBe(get('trigger'));
		expect(owners('fruit-input')).toEqual([input()]);
	});
});
