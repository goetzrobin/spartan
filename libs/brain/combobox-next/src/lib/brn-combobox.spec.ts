import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports, type BrnComboboxInputValueChangeDetails } from '../index';
import { get, input, settle, until, visibleOptions } from './brn-combobox-testing.test';

const FRUITS = ['Apple', 'Banana', 'Cherry', 'Date'];

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnCombobox
			[value]="value()"
			[multiple]="multiple()"
			(valueChange)="value.set($event); values.push($event)"
			(inputValueChangeDetails)="inputs.push($event)"
		>
			<input brnComboboxInput data-testid="input" />
			<button brnComboboxTrigger data-testid="trigger">open</button>
			<button brnComboboxClear data-testid="clear">clear</button>
			<div brnComboboxPopup *brnComboboxPortal data-testid="popup">
				<div brnComboboxList data-testid="list">
					@for (fruit of fruits; track fruit) {
						<div brnComboboxItem [value]="fruit" [attr.data-testid]="fruit">{{ fruit }}</div>
					}
				</div>
				<div brnComboboxEmpty data-testid="empty">No fruit</div>
			</div>
		</div>
	`,
})
class ComboboxHost {
	public readonly fruits = FRUITS;
	public readonly value = signal<unknown>(null);
	public readonly multiple = signal(false);
	public readonly values: unknown[] = [];
	public readonly inputs: BrnComboboxInputValueChangeDetails[] = [];
}

describe('BrnCombobox', () => {
	let fixture: ComponentFixture<ComboboxHost>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(ComboboxHost);
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('renders the input as a closed combobox that controls no list yet', () => {
		const field = input();
		expect(field.getAttribute('role')).toBe('combobox');
		expect(field.getAttribute('aria-expanded')).toBe('false');
		expect(field.getAttribute('aria-controls')).toBeNull();
	});

	it('opens on typing, filters the items by the text and points aria-controls at the listbox', async () => {
		await userEvent.type(input(), 'an');
		await until(fixture, () => {
			expect(visibleOptions().map((option) => option.textContent?.trim())).toEqual(['Banana']);
		});
		expect(input().getAttribute('aria-expanded')).toBe('true');
		expect(input().getAttribute('aria-controls')).toBe(get('list').id);
		expect(fixture.componentInstance.inputs.at(-1)).toMatchObject({ value: 'an', reason: 'input-change' });
	});

	it('picks the highlighted item with ArrowDown and Enter, fills the input and closes', async () => {
		input().focus();
		await userEvent.keyboard('{ArrowDown}');
		await until(fixture, () => {
			expect(get('Apple').hasAttribute('data-highlighted')).toBe(true);
		});
		expect(input().getAttribute('aria-activedescendant')).toBe(get('Apple').id);
		await userEvent.keyboard('{ArrowDown}{Enter}');
		await until(fixture, () => {
			expect(fixture.componentInstance.value()).toBe('Banana');
			expect(input().value).toBe('Banana');
			expect(input().getAttribute('aria-expanded')).toBe('false');
		});
	});

	it('picks an item on click and keeps the focus in the input', async () => {
		await userEvent.click(input());
		await until(fixture, () => {
			expect(visibleOptions().length).toBe(4);
		});
		await userEvent.click(get('Cherry'));
		await until(fixture, () => {
			expect(fixture.componentInstance.value()).toBe('Cherry');
			expect(input().value).toBe('Cherry');
		});
		expect(document.activeElement).toBe(input());
	});

	it('shows the empty part only when no item matches', async () => {
		await userEvent.type(input(), 'zz');
		await until(fixture, () => {
			expect(visibleOptions()).toEqual([]);
			expect(get('empty').hidden).toBe(false);
		});
	});

	it('clears the value and the input with the clear button', async () => {
		fixture.componentInstance.value.set('Date');
		await settle(fixture);
		expect(input().value).toBe('Date');
		await userEvent.click(get('clear'));
		await until(fixture, () => {
			expect(fixture.componentInstance.value()).toBeNull();
			expect(input().value).toBe('');
		});
	});

	it('clears a closed value with Escape', async () => {
		fixture.componentInstance.value.set('Apple');
		await settle(fixture);
		input().focus();
		await userEvent.keyboard('{Escape}');
		await until(fixture, () => {
			expect(fixture.componentInstance.value()).toBeNull();
			expect(input().value).toBe('');
		});
	});

	it('toggles the popup with the trigger', async () => {
		await userEvent.click(get('trigger'));
		await until(fixture, () => {
			expect(input().getAttribute('aria-expanded')).toBe('true');
		});
		await userEvent.click(get('trigger'));
		await until(fixture, () => {
			expect(input().getAttribute('aria-expanded')).toBe('false');
		});
	});

	it('moves the focus to the input when the trigger is pressed', async () => {
		await userEvent.click(get('trigger'));
		await until(fixture, () => {
			expect(document.activeElement).toBe(input());
		});
	});

	it('keeps several values in multiple mode and stays open after a pick', async () => {
		fixture.componentInstance.multiple.set(true);
		fixture.componentInstance.value.set([]);
		await settle(fixture);
		await userEvent.click(input());
		await until(fixture, () => {
			expect(visibleOptions().length).toBe(4);
		});
		await userEvent.click(get('Apple'));
		await userEvent.click(get('Cherry'));
		await until(fixture, () => {
			expect(fixture.componentInstance.value()).toEqual(['Apple', 'Cherry']);
		});
		expect(input().getAttribute('aria-expanded')).toBe('true');
		expect(get('list').getAttribute('aria-multiselectable')).toBe('true');
	});
});
