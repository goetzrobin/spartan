import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { find, get, input, settle, until, visibleOptions } from './brn-combobox-testing.test';

interface Country {
	readonly country: string;
	readonly code: string;
}

const COUNTRIES: readonly Country[] = [
	{ country: 'United States', code: 'US' },
	{ country: 'Canada', code: 'CA' },
	{ country: 'Australia', code: 'AU' },
];

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnCombobox
			defaultOpen
			[value]="value()"
			[itemToStringLabel]="toCountry"
			[itemToStringValue]="toCode"
			(valueChange)="value.set($event)"
		>
			<input brnComboboxInput data-testid="input" />
			<div brnComboboxPopup *brnComboboxPortal data-testid="popup">
				<div brnComboboxList>
					@for (item of items; track item.code) {
						<div brnComboboxItem [value]="item" [attr.data-testid]="item.code">{{ item.country }}</div>
					}
				</div>
			</div>
		</div>
	`,
})
class CountriesHost {
	public readonly items = COUNTRIES;
	public readonly value = signal<unknown>(null);
	public readonly toCountry = (item: Country) => item.country;
	public readonly toCode = (item: Country) => item.code;
}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnCombobox
			[value]="value()"
			[itemToStringLabel]="itemToStringLabel()"
			(inputValueChange)="inputValues.push($event)"
		>
			<input brnComboboxInput data-testid="input" />
			<div brnComboboxPopup *brnComboboxPortal data-testid="popup">
				<div brnComboboxList>
					@for (item of items(); track $index) {
						<div brnComboboxItem [value]="item" [attr.data-testid]="'item-' + $index">{{ text(item) }}</div>
					}
				</div>
			</div>
		</div>
	`,
})
class ControlledHost {
	public readonly value = signal<unknown>(null);
	public readonly items = signal<readonly unknown[]>([]);
	public readonly itemToStringLabel = signal<((value: never) => string) | undefined>(undefined);
	public readonly inputValues: string[] = [];

	public text(item: unknown): string {
		return typeof item === 'object' && item !== null && 'label' in item ? String(item.label) : String(item);
	}
}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox [itemToStringLabel]="itemToStringLabel()">
			<input brnComboboxInput data-testid="input" />
			<div brnComboboxPopup *brnComboboxPortal data-testid="popup">
				<div brnComboboxList>
					<div brnComboboxItem value="a" label="Apricot" data-testid="a">shown a</div>
					<div brnComboboxItem value="b" data-testid="b">Blueberry</div>
				</div>
			</div>
		</div>
	`,
})
class ItemLabelHost {
	public readonly itemToStringLabel = signal<((value: never) => string) | undefined>(undefined);
}

describe('BrnCombobox labels', () => {
	let fixture: ComponentFixture<unknown>;

	afterEach(() => {
		fixture.destroy();
	});

	async function controlled(): Promise<ComponentFixture<ControlledHost>> {
		const host = TestBed.createComponent(ControlledHost);
		fixture = host;
		return host;
	}

	it('uses itemToStringLabel for input value synchronization [cbx-426]', async () => {
		fixture = TestBed.createComponent(CountriesHost);
		await until(fixture, () => {
			expect(find('CA')).not.toBeNull();
		});
		await userEvent.click(get('CA'));
		await until(fixture, () => {
			expect(input().value).toBe('Canada');
		});
	});

	it('shows the label for a controlled object value not in items [cbx-427]', async () => {
		const host = TestBed.createComponent(CountriesHost);
		fixture = host;
		host.componentInstance.value.set({ country: 'Japan', code: 'JP' });
		await settle(host);
		expect(input().value).toBe('Japan');
	});

	it('updates derived input when controlled value changes externally [cbx-437]', async () => {
		const host = await controlled();
		const items = [
			{ value: 'apple', label: 'Apple' },
			{ value: 'banana', label: 'Banana' },
		];
		host.componentInstance.items.set(items);
		host.componentInstance.value.set(items[0]);
		await settle(host);
		expect(input().value).toBe('Apple');
		host.componentInstance.value.set(items[1]);
		await settle(host);
		expect(input().value).toBe('Banana');
	});

	it('reports a single input value change when the controlled value changes [cbx-441]', async () => {
		const host = await controlled();
		const items = [
			{ value: 'a', label: 'Apple' },
			{ value: 'b', label: 'Banana' },
			{ value: 'c', label: 'Cherry' },
		];
		host.componentInstance.items.set(items);
		host.componentInstance.value.set(items[0]);
		await settle(host);
		const before = host.componentInstance.inputValues.length;
		host.componentInstance.value.set(items[1]);
		await settle(host);
		expect(input().value).toBe('Banana');
		expect(host.componentInstance.inputValues.length - before).toBe(1);
		host.componentInstance.value.set(items[2]);
		await settle(host);
		expect(input().value).toBe('Cherry');
		expect(host.componentInstance.inputValues.length - before).toBe(2);
		host.componentInstance.value.set(items[0]);
		await settle(host);
		expect(input().value).toBe('Apple');
		expect(host.componentInstance.inputValues.length - before).toBe(3);
	});

	it('re-syncs the input when the resolved label of an unchanged value changes [cbx-444]', async () => {
		const host = await controlled();
		host.componentInstance.items.set(['a', 'b']);
		host.componentInstance.value.set('b');
		host.componentInstance.itemToStringLabel.set((value: string) => value);
		await settle(host);
		expect(input().value).toBe('b');
		host.componentInstance.itemToStringLabel.set((value: string) => (value === 'b' ? 'Banana' : value));
		await settle(host);
		expect(input().value).toBe('Banana');
	});

	it('restores derived input after items load asynchronously [cbx-445]', async () => {
		const host = await controlled();
		host.componentInstance.value.set('banana');
		await settle(host);
		expect(input().value).toBe('banana');
		host.componentInstance.items.set(['apple', 'banana', 'bread']);
		await settle(host);
		expect(input().value).toBe('banana');
		host.componentInstance.items.set(['banana']);
		await settle(host);
		expect(input().value).toBe('banana');
	});

	it('matches an item by its label input before its text content', async () => {
		fixture = TestBed.createComponent(ItemLabelHost);
		await settle(fixture);
		await userEvent.type(input(), 'apr');
		await until(fixture, () => {
			expect(visibleOptions().map((option) => option.dataset['testid'])).toEqual(['a']);
		});
	});

	it('matches an item by itemToStringLabel before its label input and its text content', async () => {
		const host = TestBed.createComponent(ItemLabelHost);
		fixture = host;
		host.componentInstance.itemToStringLabel.set((value: string) => (value === 'a' ? 'Avocado' : 'Banana'));
		await settle(host);
		await userEvent.type(input(), 'avo');
		await until(host, () => {
			expect(visibleOptions().map((option) => option.dataset['testid'])).toEqual(['a']);
		});
	});

	it('relabels the items when itemToStringLabel changes', async () => {
		const host = TestBed.createComponent(ItemLabelHost);
		fixture = host;
		await settle(host);
		host.componentInstance.itemToStringLabel.set((value: string) => (value === 'b' ? 'Boysenberry' : 'Apricot'));
		await settle(host);
		await userEvent.type(input(), 'boy');
		await until(host, () => {
			expect(visibleOptions().map((option) => option.dataset['testid'])).toEqual(['b']);
		});
	});
});
