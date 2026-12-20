import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import {
	BRN_COMBOBOX_ITEMS_NOT_A_COLLECTION,
	BrnComboboxImports,
	type BrnComboboxItems,
	brnComboboxItems,
} from '../index';
import { get, input, settle, until } from './brn-combobox-testing.test';

interface Row {
	readonly id: number | string;
	readonly name: string;
}

const users: readonly Row[] = [
	{ id: 1, name: 'Alice' },
	{ id: 2, name: 'Bob' },
	{ id: 3, name: 'Carol' },
];

function isRow(value: unknown): value is Row {
	return typeof value === 'object' && value !== null && 'id' in value && 'name' in value;
}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnCombobox
			[items]="items()"
			[defaultValue]="initial()"
			[defaultOpen]="open()"
			(valueChange)="values.push($event)"
		>
			<input brnComboboxInput data-testid="input" />
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList>
					@for (row of rows(); track row.id) {
						<div brnComboboxItem [value]="row.id" [attr.data-testid]="row.name">{{ row.name }}</div>
					}
				</div>
			</div>
		</div>
	`,
})
class DataHost {
	public readonly items = signal<BrnComboboxItems<unknown, unknown>>(
		brnComboboxItems(users, { getValue: (row: Row) => row.id, getLabel: (row: Row) => row.name }),
	);
	public readonly rows = signal<readonly Row[]>(users);
	public readonly open = signal(true);
	public readonly initial = signal<unknown>(null);
	public readonly values: unknown[] = [];
}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox [items]="items">
			<input brnComboboxInput data-testid="input" />
		</div>
	`,
})
class NotCollectionHost {
	public readonly items: unknown = { a: 'A' };
}

describe('BrnCombobox items data, ported from createItems.test.tsx', () => {
	let fixture: ComponentFixture<DataHost> | null = null;

	afterEach(() => {
		fixture?.destroy();
		fixture = null;
	});

	async function mount(setup: (host: DataHost) => void = () => undefined): Promise<ComponentFixture<DataHost>> {
		const created = TestBed.createComponent(DataHost);
		fixture = created;
		setup(created.componentInstance);
		await settle(created);
		return created;
	}

	it('rejects an items object that is not a collection [cbx-167]', async () => {
		const created = TestBed.createComponent(NotCollectionHost);
		await expect(settle(created)).rejects.toThrow(BRN_COMBOBOX_ITEMS_NOT_A_COLLECTION);
		created.destroy();
	});

	it('treats a non-array items field as item data rather than as a group [cbx-174]', async () => {
		const records = [
			{ id: 1, name: 'Alice', items: undefined },
			{ id: 2, name: 'Bob', items: 3 },
		];
		const created = await mount((host) => {
			host.items.set(brnComboboxItems(records, { getValue: (record) => record.id, getLabel: (record) => record.name }));
			host.rows.set(records);
		});
		expect(document.querySelectorAll('[role="option"]')).toHaveLength(2);
		await userEvent.click(get('Bob'));
		await until(created, () => {
			expect(created.componentInstance.values.at(-1)).toBe(2);
			expect(input().value).toBe('Bob');
		});
	});

	it('treats an array-valued items field as a group when its declared type is unknown [cbx-175]', async () => {
		const records: readonly { readonly id: string; readonly items: unknown }[] = [{ id: 'people', items: [users[0]] }];
		await mount((host) => {
			host.open.set(false);
			host.initial.set(1);
			host.items.set(
				brnComboboxItems(records, {
					getValue: (row) => (isRow(row) ? row.id : ''),
					getLabel: (row) => (isRow(row) ? row.name : ''),
				}),
			);
		});
		expect(input().value).toBe('Alice');
	});

	it('renders a sentinel item for the empty selection like any other item [cbx-176]', async () => {
		const withSentinel: readonly Row[] = [{ id: 'none', name: 'None' }, ...users];
		await mount((host) => {
			host.open.set(false);
			host.initial.set('none');
			host.items.set(brnComboboxItems(withSentinel, { getValue: (row) => row.id, getLabel: (row) => row.name }));
		});
		expect(input().value).toBe('None');
	});

	it('highlights an initially selected derived value when opened [cbx-180]', async () => {
		const created = await mount((host) => {
			host.open.set(false);
			host.initial.set(3);
		});
		await userEvent.click(input());
		await until(created, () => {
			expect(get('Carol').hasAttribute('data-highlighted')).toBe(true);
		});
	});

	it('uses the default label fallback outside the collection [cbx-193]', async () => {
		await mount((host) => {
			host.open.set(false);
			host.initial.set('New tag');
		});
		expect(input().value).toBe('New tag');
	});

	it('uses explicit item values in the derived value domain [cbx-221]', async () => {
		const created = await mount();
		await userEvent.click(get('Bob'));
		await until(created, () => {
			expect(created.componentInstance.values.at(-1)).toBe(2);
		});
	});

	it('only projects the leaf items of the data [cbx-225]', async () => {
		const seen: unknown[] = [];
		const created = await mount((host) => {
			host.initial.set(3);
			host.items.set(
				brnComboboxItems(users, {
					getValue: (row) => {
						seen.push(row);
						return row.id;
					},
					getLabel: (row) => row.name,
				}),
			);
		});
		expect(input().value).toBe('Carol');
		expect(new Set(seen)).toEqual(new Set(users));
		await userEvent.clear(input());
		await userEvent.type(input(), 'car');
		await until(created, () => {
			expect(get('Carol').hidden).toBe(false);
			expect(get('Alice').hidden).toBe(true);
		});
		expect(new Set(seen)).toEqual(new Set(users));
	});
});
