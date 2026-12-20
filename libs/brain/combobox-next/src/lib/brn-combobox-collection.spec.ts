import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports, type BrnComboboxItems, brnComboboxItems } from '../index';
import { get, input, settle, until, visibleOptions } from './brn-combobox-testing.test';

interface User {
	readonly id: number;
	readonly name: string;
}

const alice: User = { id: 1, name: 'Alice' };
const bob: User = { id: 2, name: 'Bob' };
const carol: User = { id: 3, name: 'Carol' };
const users: readonly User[] = [alice, bob, carol];

const userAccessors = { getValue: (user: User) => user.id, getLabel: (user: User) => user.name };
const userItems = brnComboboxItems(users, userAccessors);

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox [items]="['alpha', 'beta', 'alpine']" defaultOpen>
			<input brnComboboxInput />
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList>
					<div *brnComboboxCollection="let item" brnComboboxItem [value]="item" [attr.data-testid]="'item-' + item">
						{{ item }}
					</div>
				</div>
			</div>
		</div>
	`,
})
class PlainHost {}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox defaultOpen>
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList>
					<div brnComboboxGroup data-testid="group">
						<span *brnComboboxCollection="let item">{{ item }}</span>
					</div>
				</div>
			</div>
		</div>
	`,
})
class EmptyGroupHost {}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnCombobox
			[items]="items()"
			[multiple]="multiple()"
			[defaultValue]="initial()"
			[itemToStringLabel]="toLabel()"
			[defaultOpen]="open()"
			(valueChange)="values.push($event)"
		>
			<input brnComboboxInput data-testid="input" />
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList>
					<div
						*brnComboboxCollection="let user of users()"
						brnComboboxItem
						[value]="user.id"
						[attr.data-testid]="user.name"
					>
						{{ user.name }}
					</div>
				</div>
			</div>
		</div>
	`,
})
class UsersHost {
	public readonly items = signal<BrnComboboxItems<User | null, number>>(userItems);
	public readonly users = signal<readonly User[]>(users);
	public readonly multiple = signal(false);
	public readonly open = signal(true);
	public readonly initial = signal<unknown>(null);
	public readonly toLabel = signal<((value: unknown) => string) | undefined>(undefined);
	public readonly values: unknown[] = [];
}

function option(name: string): HTMLElement {
	const found = visibleOptions().find((element) => element.textContent?.trim() === name);
	if (found === undefined) throw new Error(`no visible option "${name}"`);
	return found;
}

function optionNames(): readonly string[] {
	return visibleOptions().map((element) => element.textContent?.trim() ?? '');
}

describe('BrnComboboxCollection, ported from ComboboxCollection.test.tsx and createItems.test.tsx', () => {
	let fixture: ComponentFixture<unknown> | null = null;

	afterEach(() => {
		fixture?.destroy();
		fixture = null;
	});

	async function users$(setup: (host: UsersHost) => void = () => undefined): Promise<ComponentFixture<UsersHost>> {
		const created = TestBed.createComponent(UsersHost);
		fixture = created;
		setup(created.componentInstance);
		await settle(created);
		return created;
	}

	it('renders filtered items [cbx-65]', async () => {
		fixture = TestBed.createComponent(PlainHost);
		await settle(fixture);
		expect(get('item-alpha')).not.toBeNull();
		expect(get('item-beta')).not.toBeNull();
		expect(get('item-alpine')).not.toBeNull();
	});

	it('renders nothing when a nested group does not provide items [cbx-66]', async () => {
		fixture = TestBed.createComponent(EmptyGroupHost);
		await settle(fixture);
		const group = get('group');
		expect(Array.from(group.children).map((child) => child.localName)).toEqual(['brn-combobox-collection-view']);
		expect(group.firstElementChild?.childElementCount).toBe(0);
		expect(group.textContent?.trim()).toBe('');
	});

	it('uses the derived value for selection and resolves the label while closed [cbx-169]', async () => {
		const created = await users$();
		await userEvent.click(option('Bob'));
		await until(created, () => {
			expect(created.componentInstance.values.at(-1)).toBe(2);
			expect(input().value).toBe('Bob');
		});
	});

	it('resolves the label of an initially selected value [cbx-177]', async () => {
		await users$((host) => {
			host.open.set(false);
			host.initial.set(3);
		});
		expect(input().value).toBe('Carol');
	});

	it('renders an empty list while the data is undefined and fills in once it loads [cbx-178]', async () => {
		const created = await users$((host) => {
			host.items.set(brnComboboxItems<User, number>(undefined, userAccessors));
			host.users.set([]);
		});
		expect(document.querySelectorAll('[role="option"]')).toHaveLength(0);
		created.componentInstance.items.set(brnComboboxItems(users, userAccessors));
		created.componentInstance.users.set(users);
		await settle(created);
		expect(document.querySelectorAll('[role="option"]')).toHaveLength(3);
	});

	it('resolves and degrades the selected label as the data loads and shrinks [cbx-179]', async () => {
		const created = await users$((host) => {
			host.open.set(false);
			host.initial.set(3);
			host.items.set(brnComboboxItems<User, number>(undefined, userAccessors));
		});
		expect(input().value).toBe('3');
		created.componentInstance.items.set(brnComboboxItems(users, userAccessors));
		await settle(created);
		expect(input().value).toBe('Carol');
		created.componentInstance.items.set(brnComboboxItems([alice], userAccessors));
		await settle(created);
		expect(input().value).toBe('3');
	});

	it('filters items by their derived labels [cbx-183]', async () => {
		const created = await users$((host) => {
			host.items.set(brnComboboxItems(users, { getValue: (user) => user.id, getLabel: (user) => `${user.name}!` }));
		});
		await userEvent.type(input(), 'bob!');
		await until(created, () => {
			expect(optionNames()).toEqual(['Bob']);
		});
	});

	it('keeps filtering on the collection label when itemToStringLabel is provided [cbx-184]', async () => {
		const created = await users$((host) => {
			host.toLabel.set((id) => `User ${String(id)}`);
		});
		await userEvent.type(input(), 'bo');
		await until(created, () => {
			expect(optionNames()).toEqual(['Bob']);
		});
	});

	it('falls back to itemToStringLabel only for values the collection cannot resolve [cbx-185]', async () => {
		const labels = new Map([[99, 'Archived user']]);
		await users$((host) => {
			host.open.set(false);
			host.initial.set(2);
			host.toLabel.set((id) => labels.get(Number(id)) ?? `User ${String(id)}`);
		});
		expect(input().value).toBe('Bob');
		fixture?.destroy();
		await users$((host) => {
			host.open.set(false);
			host.initial.set(99);
			host.toLabel.set((id) => labels.get(Number(id)) ?? `User ${String(id)}`);
		});
		expect(input().value).toBe('Archived user');
	});

	it('labels a selected value that is not in the collection as itself [cbx-192]', async () => {
		await users$((host) => {
			host.open.set(false);
			host.initial.set(99);
			host.items.set(
				brnComboboxItems(users, { getValue: (user) => user.id, getLabel: (user) => user.name.toUpperCase() }),
			);
		});
		expect(input().value).toBe('99');
	});

	it('keeps nullish entries out of the accessors [cbx-173]', async () => {
		const seen: unknown[] = [];
		await users$((host) => {
			host.open.set(false);
			host.initial.set(1);
			host.items.set(
				brnComboboxItems<User | null, number>([null, alice], {
					getValue: (user) => {
						seen.push(user);
						return user?.id ?? 0;
					},
					getLabel: (user) => user?.name ?? '',
				}),
			);
		});
		expect(input().value).toBe('Alice');
		expect(seen.length).toBeGreaterThan(0);
		expect(seen.every((user) => user !== null && user !== undefined)).toBe(true);
	});

	it('toggles derived values in multiple mode [cbx-197]', async () => {
		const created = await users$((host) => host.multiple.set(true));
		await userEvent.click(option('Bob'));
		await until(created, () => {
			expect(created.componentInstance.values.at(-1)).toEqual([2]);
			expect(get('Bob').getAttribute('aria-selected')).toBe('true');
		});
		await userEvent.click(option('Carol'));
		await until(created, () => {
			expect(created.componentInstance.values.at(-1)).toEqual([2, 3]);
		});
		await userEvent.click(option('Bob'));
		await until(created, () => {
			expect(created.componentInstance.values.at(-1)).toEqual([3]);
			expect(get('Bob').getAttribute('aria-selected')).toBe('false');
		});
	});

	it('resolves a duplicated derived value to the first item regardless of lookup order [cbx-218]', async () => {
		const duplicated: readonly User[] = [
			{ id: 1, name: 'First' },
			{ id: 2, name: 'Bob' },
			{ id: 1, name: 'Clone' },
		];
		await users$((host) => {
			host.open.set(false);
			host.initial.set(1);
			host.items.set(brnComboboxItems(duplicated, userAccessors));
		});
		expect(input().value).toBe('First');
	});
});
