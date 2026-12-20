import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { find, get, input, settle, shownOnPage, until } from './brn-combobox-testing.test';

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

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox (inputValueChange)="inputValues.push($event)" (valueChange)="values.push($event)">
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
class SingleInsidePopupHost {
	public readonly values: unknown[] = [];
	public readonly inputValues: string[] = [];
}

describe('BrnCombobox with a single input inside the popup', () => {
	let fixture: ComponentFixture<SingleInsidePopupHost>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(SingleInsidePopupHost);
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('keeps the input inside the popup empty after a pick, while the popup is closed and not visible', async () => {
		await userEvent.click(get('trigger'));
		await until(fixture, () => {
			expect(find('input')).not.toBeNull();
		});
		get('Banana').click();
		await until(fixture, () => {
			expect(fixture.componentInstance.values).toEqual(['Banana']);
			expect(shownOnPage(find('popup'))).toBe(false);
		});
		await settle(fixture);
		expect(fixture.componentInstance.inputValues).not.toContain('Banana');
		await userEvent.click(get('trigger'));
		await until(fixture, () => {
			expect(find('input')).not.toBeNull();
		});
		expect(input().value).toBe('');
	});
});

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox defaultInputValue="ap" (inputValueChange)="inputValues.push($event)">
			<button brnComboboxTrigger data-testid="trigger">open</button>
			<div brnComboboxPopup *brnComboboxPortal data-testid="popup">
				<input brnComboboxInput data-testid="input" />
				<div brnComboboxList>
					<div brnComboboxItem value="Apple">Apple</div>
					<div brnComboboxItem value="Banana">Banana</div>
				</div>
			</div>
		</div>
	`,
})
class SeededInsidePopupHost {
	public readonly inputValues: string[] = [];
}

describe('BrnCombobox with a default input value and the input inside the popup', () => {
	let fixture: ComponentFixture<SeededInsidePopupHost>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(SeededInsidePopupHost);
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('keeps the default input value when the input registers inside the popup', async () => {
		await userEvent.click(get('trigger'));
		await until(fixture, () => {
			expect(find('input')).not.toBeNull();
		});
		await settle(fixture);
		expect(input().value).toBe('ap');
		expect(fixture.componentInstance.inputValues).not.toContain('');
	});
});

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
