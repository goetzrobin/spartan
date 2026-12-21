import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { find, input, settle, until } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox [items]="withItems() ? items() : undefined" [limit]="limit()" [defaultOpen]="true">
			<input brnComboboxInput data-testid="input" />
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList>
					@for (item of items(); track item) {
						<div brnComboboxItem [value]="item" [attr.data-testid]="item">{{ item }}</div>
					}
				</div>
			</div>
		</div>
	`,
})
class FlatLimitHost {
	public readonly items = signal<readonly string[]>(['apple', 'banana', 'cherry', 'date', 'elderberry']);
	public readonly limit = signal<number | undefined>(undefined);
	public readonly withItems = signal(true);
}

interface Group {
	readonly value: string;
	readonly label: string;
	readonly items: readonly string[];
}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox [items]="groups()" [limit]="limit()" [defaultOpen]="true">
			<input brnComboboxInput data-testid="input" />
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList>
					<div *brnComboboxCollection="let group of groups()" brnComboboxGroup [items]="group.items">
						<div brnComboboxGroupLabel [attr.data-testid]="group.value">{{ group.label }}</div>
						<div
							*brnComboboxCollection="let item of group.items"
							brnComboboxItem
							[value]="item"
							[attr.data-testid]="item"
						>
							{{ item }}
						</div>
					</div>
				</div>
			</div>
		</div>
	`,
})
class GroupedLimitHost {
	public readonly groups = signal<readonly Group[]>([]);
	public readonly limit = signal<number | undefined>(undefined);
}

function shown(id: string): boolean {
	const element = find(id);
	return element !== null && element.checkVisibility();
}

describe('ComboboxRoot.test.tsx › prop: limit on the rewrite', () => {
	let fixture: ComponentFixture<unknown>;

	afterEach(() => {
		fixture.destroy();
	});

	async function flat(setup: (host: FlatLimitHost) => void): Promise<FlatLimitHost> {
		const created = TestBed.createComponent(FlatLimitHost);
		fixture = created;
		setup(created.componentInstance);
		await settle(fixture);
		return created.componentInstance;
	}

	async function grouped(groups: readonly Group[], limit: number): Promise<void> {
		const created = TestBed.createComponent(GroupedLimitHost);
		fixture = created;
		created.componentInstance.groups.set(groups);
		created.componentInstance.limit.set(limit);
		await settle(fixture);
	}

	it('limits the number of items displayed when no groups are used [cbx-557]', async () => {
		await flat((host) => host.limit.set(3));
		expect(['apple', 'banana', 'cherry'].map(shown)).toEqual([true, true, true]);
		expect(['date', 'elderberry'].map(shown)).toEqual([false, false]);
	});

	it('limits the number of items displayed when groups are used [cbx-558]', async () => {
		await grouped(
			[
				{ value: 'citrus', label: 'citrus', items: ['orange', 'lemon', 'lime'] },
				{ value: 'berries', label: 'berries', items: ['strawberry', 'blueberry', 'raspberry'] },
			],
			4,
		);
		expect(['orange', 'lemon', 'lime', 'strawberry'].map(shown)).toEqual([true, true, true, true]);
		expect(['blueberry', 'raspberry'].map(shown)).toEqual([false, false]);
		expect(shown('citrus')).toBe(true);
		expect(shown('berries')).toBe(true);
	});

	it('respects limit when filtering items [cbx-559]', async () => {
		await flat((host) => {
			host.items.set(['apple', 'apricot', 'avocado', 'banana', 'blueberry']);
			host.limit.set(2);
		});
		await userEvent.type(input(), 'a');
		await until(fixture, () => {
			expect(shown('avocado')).toBe(false);
		});
		expect(['apple', 'apricot'].map(shown)).toEqual([true, true]);
		expect(['banana', 'blueberry'].map(shown)).toEqual([false, false]);
	});

	it('shows all items when limit is -1 (default) [cbx-561]', async () => {
		await flat((host) => host.limit.set(-1));
		expect(['apple', 'banana', 'cherry', 'date', 'elderberry'].map(shown)).toEqual([true, true, true, true, true]);
	});

	it('handles limit of 0 gracefully [cbx-562]', async () => {
		await flat((host) => {
			host.items.set(['apple', 'banana', 'cherry']);
			host.limit.set(0);
		});
		expect(['apple', 'banana', 'cherry'].map(shown)).toEqual([false, false, false]);
	});

	it('preserves order of items when applying limit across groups [cbx-563]', async () => {
		await grouped(
			[
				{ value: 'groupA', label: 'Group A', items: ['A1', 'A2'] },
				{ value: 'groupB', label: 'Group B', items: ['B1', 'B2', 'B3'] },
			],
			3,
		);
		expect(['A1', 'A2', 'B1'].map(shown)).toEqual([true, true, true]);
		expect(['B2', 'B3'].map(shown)).toEqual([false, false]);
	});

	it('does not limit items when not using items prop [cbx-564]', async () => {
		await flat((host) => {
			host.withItems.set(false);
			host.limit.set(2);
		});
		expect(['apple', 'banana', 'cherry', 'date', 'elderberry'].map(shown)).toEqual([true, true, true, true, true]);
	});

	it('updates displayed items when limit changes [cbx-565]', async () => {
		const host = await flat((created) => {
			created.items.set(['apple', 'banana', 'cherry', 'date']);
			created.limit.set(2);
		});
		expect(['apple', 'banana', 'cherry', 'date'].map(shown)).toEqual([true, true, false, false]);
		host.limit.set(3);
		await settle(fixture);
		expect(['apple', 'banana', 'cherry', 'date'].map(shown)).toEqual([true, true, true, false]);
	});
});
