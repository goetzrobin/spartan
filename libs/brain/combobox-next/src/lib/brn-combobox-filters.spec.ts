import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports, brnComboboxItems } from '../index';
import { brnComboboxFilters } from './brn-combobox-filters';
import type { BrnComboboxFilter } from './brn-combobox-matching';
import { get, settle, visibleOptions } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox [filter]="filter()" [defaultValue]="initial()" [inputValue]="text()" [defaultOpen]="open()">
			<input brnComboboxInput data-testid="input" />
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList>
					@for (item of items(); track item) {
						<div brnComboboxItem [value]="item">{{ item }}</div>
					}
				</div>
			</div>
		</div>
	`,
})
class FilterHost {
	public readonly items = signal<readonly string[]>(['T-Shirt', 'Shirt', 'Trousers']);
	public readonly filter = signal<BrnComboboxFilter | undefined>(undefined);
	public readonly initial = signal<string | null>(null);
	public readonly text = signal<string | undefined>(undefined);
	public readonly open = signal(false);
}

const users = [
	{ id: 1, name: 'Alice ' },
	{ id: 2, name: 'Bob ' },
];

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox [items]="items" [filter]="filter" [defaultValue]="2" defaultOpen>
			<input brnComboboxInput data-testid="input" />
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList>
					<div *brnComboboxCollection="let user of users" brnComboboxItem [value]="user.id">{{ user.name }}</div>
					<div brnComboboxItem value="other">Other</div>
				</div>
			</div>
		</div>
	`,
})
class DerivedHost {
	public readonly users = users;
	public readonly items = brnComboboxItems(users, {
		getValue: (user) => user.id,
		getLabel: (user) => user.name.trim(),
	});
	public readonly filter = brnComboboxFilters({ selected: () => 2 }).contains;
}

describe('createItems.test.tsx', () => {
	it('labels a derived selection when useFilter receives its value [cbx-190]', async () => {
		const fixture = TestBed.createComponent(DerivedHost);
		await settle(fixture);
		await userEvent.clear(get('input'));
		await userEvent.type(get('input'), 'ali');
		await settle(fixture);
		expect(visibleOptions().map((option) => option.textContent.trim())).toEqual(['Alice']);
		await userEvent.fill(get('input'), 'bob');
		await settle(fixture);
		expect(visibleOptions().map((option) => option.textContent.trim())).toEqual(['Alice', 'Bob', 'Other']);
		fixture.destroy();
	});
});

describe('useFilter.test.tsx › useComboboxFilter', () => {
	it('uses default options when called without arguments [cbx-654]', () => {
		expect(brnComboboxFilters().contains('Apple', 'app')).toBe(true);
	});

	it('matches the start and end of an item label [cbx-655]', () => {
		const { startsWith, endsWith } = brnComboboxFilters({ locale: 'en' });
		expect(startsWith('Éclair', 'ec')).toBe(true);
		expect(startsWith('Éclair', 'clair')).toBe(false);
		expect(startsWith('Éclair', '')).toBe(true);
		expect(startsWith('Tea', 'teapot')).toBe(false);
		expect(endsWith('Crème brûlée', 'BRULEE')).toBe(true);
		expect(endsWith('Crème brûlée', 'crème')).toBe(false);
		expect(endsWith('Crème brûlée', '')).toBe(true);
		expect(endsWith('Tea', 'iced tea')).toBe(false);
		expect(startsWith({ label: 'Banana' }, 'ban', (item) => item.label)).toBe(true);
	});

	it('filters selected and unselected items in single and multiple modes [cbx-656]', () => {
		const single = brnComboboxFilters({ locale: 'en', selected: () => 'Apple' });
		expect(single.contains('Banana', 'apple')).toBe(true);
		expect(single.contains('Banana', 'nan')).toBe(true);
		const multiple = brnComboboxFilters({ locale: 'en' });
		expect(multiple.contains('Banana', 'apple')).toBe(false);
		expect(multiple.contains('Banana', 'nan')).toBe(true);
	});

	it('reads the selected value again for every item, and compares its label without the space around it', () => {
		const selected = signal<{ name: string } | null>(null);
		const { contains } = brnComboboxFilters({ selected });
		const name = (item: { name: string }) => item.name;
		expect(contains({ name: 'Banana' }, 'apple', name)).toBe(false);
		selected.set({ name: ' Apple ' });
		expect(contains({ name: 'Banana' }, ' apple', name)).toBe(true);
		expect(contains({ name: 'Banana' }, 'appl', name)).toBe(false);
		expect(contains(null, '')).toBe(false);
	});

	it('ignores punctuation, unless the options say otherwise', () => {
		expect(brnComboboxFilters().contains('T-Shirt', 't shirt')).toBe(true);
		expect(brnComboboxFilters({ ignorePunctuation: false }).contains('T-Shirt', 't shirt')).toBe(false);
	});
});

describe('the filter of a combobox', () => {
	let fixture: ComponentFixture<FilterHost>;

	afterEach(() => {
		fixture.destroy();
	});

	async function type(text: string, setup: (host: FilterHost) => void = () => undefined): Promise<readonly string[]> {
		fixture = TestBed.createComponent(FilterHost);
		setup(fixture.componentInstance);
		await settle(fixture);
		await userEvent.click(get('input'));
		await userEvent.fill(get('input'), text);
		await settle(fixture);
		return visibleOptions().map((option) => option.textContent.trim());
	}

	it('ignores punctuation by default', async () => {
		expect(await type('t shirt')).toEqual(['T-Shirt']);
	});

	it('takes a function of brnComboboxFilters', async () => {
		const { startsWith } = brnComboboxFilters();
		expect(await type('shi', (host) => host.filter.set(startsWith))).toEqual(['Shirt']);
	});

	it.each([
		['t-shirt', ['T-Shirt', 'Shirt', 'Trousers']],
		['TShirt', []],
	])('compares the text %s with the selected label by its length too', async (text, options) => {
		fixture = TestBed.createComponent(FilterHost);
		fixture.componentInstance.initial.set('T-Shirt');
		fixture.componentInstance.text.set(text);
		fixture.componentInstance.open.set(true);
		await settle(fixture);
		expect(visibleOptions().map((option) => option.textContent.trim())).toEqual(options);
	});
});
