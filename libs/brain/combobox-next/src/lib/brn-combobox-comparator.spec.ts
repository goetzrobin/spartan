import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { find, get, input, settle, until, visibleOptions } from './brn-combobox-testing.test';

interface Fruit {
	readonly label: string;
	readonly rank: number;
}

const fruit = (label: string, rank: number): Fruit => ({ label, rank });

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox [items]="items()" [isItemEqualToValue]="equal()" (valueChange)="values.push($event)">
			<input brnComboboxInput data-testid="input" />
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList>
					@for (item of items(); track item.label) {
						<div brnComboboxItem [value]="item" [attr.data-testid]="item.label">{{ item.label }}</div>
					}
				</div>
			</div>
		</div>
	`,
})
class RefreshHost {
	public readonly items = signal<readonly Fruit[]>(['Pear', 'Plum', 'Lime'].map(fruit));
	public readonly equal = signal((item: Fruit, value: Fruit): boolean => item.rank === value.rank);
	public readonly values: unknown[] = [];
}

interface Country {
	readonly code: string;
	readonly label: string;
}

const COUNTRIES: readonly Country[] = [
	{ code: 'ca', label: 'Canada' },
	{ code: 'us', label: 'United States' },
];

type Compared = readonly [unknown, unknown];

function recordingComparator(calls: Compared[]): (item: Country, value: Country) => boolean {
	return (item, value) => {
		calls.push([item, value]);
		return item.code === value.code;
	};
}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnCombobox
			name="country"
			keepMounted
			[items]="items"
			[defaultValue]="items[0]"
			[itemToStringLabel]="labelOf"
			[itemToStringValue]="codeOf"
			[isItemEqualToValue]="compare"
		>
			<button brnComboboxTrigger>Open</button>
			<button brnComboboxClear data-testid="clear">Clear</button>
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList>
					@for (item of items; track item.code) {
						<div brnComboboxItem [value]="item">{{ item.label }}</div>
					}
				</div>
			</div>
		</div>
	`,
})
class ClearHost {
	public readonly items = COUNTRIES;
	public readonly calls: Compared[] = [];
	public readonly compare = recordingComparator(this.calls);
	public readonly labelOf = (item: Country): string => item.label;
	public readonly codeOf = (item: Country): string => item.code;
}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnCombobox
			inputValue=""
			[items]="items()"
			[value]="value"
			[filter]="null"
			[itemToStringLabel]="labelOf"
			[isItemEqualToValue]="compare"
		>
			<input brnComboboxInput data-testid="input" />
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList>
					@for (item of items(); track item.code) {
						<div brnComboboxItem [value]="item" [attr.data-testid]="item.code">{{ item.label }}</div>
					}
				</div>
			</div>
		</div>
	`,
})
class AsyncItemsHost {
	public readonly items = signal<readonly Country[] | undefined>(undefined);
	public readonly value = COUNTRIES[0];
	public readonly calls: Compared[] = [];
	public readonly compare = recordingComparator(this.calls);
	public readonly labelOf = (item: Country): string => item.label;
}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnCombobox
			[items]="countries()"
			[filter]="null"
			[value]="country()"
			[(inputValue)]="text"
			[isItemEqualToValue]="sameCode"
			(valueChange)="toggled($event)"
		>
			<button brnComboboxTrigger data-testid="trigger">Open</button>
			<div brnComboboxPopup *brnComboboxPortal>
				<input brnComboboxInput />
				<div brnComboboxEmpty data-testid="empty">No countries found.</div>
				<div brnComboboxList>
					@for (item of countries(); track item.code) {
						<div brnComboboxItem [value]="item" [attr.data-testid]="item.code">{{ item.label }}</div>
					}
				</div>
			</div>
		</div>
	`,
})
class AsyncControlledHost {
	public readonly countries = signal<readonly Country[] | undefined>(undefined);
	public readonly country = signal<Country | null>(null);
	public readonly text = signal('');
	public readonly sameCode = (item: Country, value: Country): boolean => item.code === value.code;

	public toggled(value: unknown): void {
		const next = COUNTRIES.find((country) => country === value) ?? null;
		this.country.update((current) => (current?.code === next?.code ? null : next));
	}
}

function hover(element: HTMLElement): void {
	element.dispatchEvent(
		new PointerEvent('pointermove', { bubbles: true, pointerType: 'mouse', movementX: 1, movementY: 1 }),
	);
}

describe('ComboboxRoot.test.tsx › prop: isItemEqualToValue with changing items on the rewrite', () => {
	let fixture: ComponentFixture<unknown>;

	afterEach(() => {
		fixture.destroy();
	});

	async function opened(): Promise<void> {
		await until(fixture, () => {
			expect(document.querySelector('[role="listbox"]')?.checkVisibility()).toBe(true);
		});
	}

	it.each([
		{ name: 'another item takes its index', labels: ['Lime', 'Pear', 'Plum'] },
		{ name: 'its index is out of range', labels: ['Lime'] },
	])('selects the highlighted item after a refresh when $name [cbx-859]', async ({ labels }) => {
		const created = TestBed.createComponent(RefreshHost);
		fixture = created;
		await settle(created);
		await userEvent.click(input());
		await opened();
		await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}');
		await settle(fixture);
		expect(get('Lime').hasAttribute('data-highlighted')).toBe(true);
		const items = labels.map(fruit);
		created.componentInstance.items.set(items);
		created.componentInstance.equal.set((item, value) => item.label === value.label);
		await settle(fixture);
		expect(get('Lime').hasAttribute('data-highlighted')).toBe(true);
		await userEvent.keyboard('{Enter}');
		await settle(fixture);
		expect(created.componentInstance.values.at(-1)).toBe(items[0]);
	});

	it('does not call comparator with null when clearing the value [cbx-623]', async () => {
		const created = TestBed.createComponent(ClearHost);
		fixture = created;
		await settle(created);
		const hidden = document.querySelector<HTMLInputElement>('input[name="country"]');
		expect(hidden?.value).toBe('ca');
		await userEvent.click(get('clear'));
		await until(fixture, () => {
			expect(hidden?.value).toBe('');
		});
		const calls = created.componentInstance.calls;
		expect(calls.length).toBeGreaterThan(0);
		expect(calls.filter(([, value]) => value === null)).toEqual([]);
	});

	it('does not call comparator with undefined when items load asynchronously after opening [cbx-624]', async () => {
		const created = TestBed.createComponent(AsyncItemsHost);
		fixture = created;
		await settle(created);
		await userEvent.click(input());
		await settle(fixture);
		created.componentInstance.items.set(COUNTRIES);
		await until(fixture, () => {
			expect(visibleOptions()).toHaveLength(2);
		});
		hover(get('ca'));
		await until(fixture, () => {
			expect(get('ca').hasAttribute('data-highlighted')).toBe(true);
		});
		await userEvent.keyboard('{ArrowDown}');
		await until(fixture, () => {
			expect(get('us').hasAttribute('data-highlighted')).toBe(true);
		});
		const calls = created.componentInstance.calls;
		expect(calls.length).toBeGreaterThan(0);
		expect(calls.flat().filter((side) => side === null || side === undefined)).toEqual([]);
	});

	it('keeps showing items after selecting in controlled input-inside-popup async load flow [cbx-625]', async () => {
		const created = TestBed.createComponent(AsyncControlledHost);
		fixture = created;
		await settle(created);
		await userEvent.click(get('trigger'));
		created.componentInstance.countries.set(COUNTRIES);
		await until(fixture, () => {
			expect(find('ca')?.checkVisibility()).toBe(true);
		});
		hover(get('ca'));
		await until(fixture, () => {
			expect(get('ca').hasAttribute('data-highlighted')).toBe(true);
		});
		await userEvent.click(get('ca'));
		await until(fixture, () => {
			expect(document.querySelector('[role="listbox"]')?.checkVisibility() ?? false).toBe(false);
		});
		await userEvent.click(get('trigger'));
		await until(fixture, () => {
			expect(find('ca')?.checkVisibility()).toBe(true);
			expect(find('us')?.checkVisibility()).toBe(true);
		});
	});
});
