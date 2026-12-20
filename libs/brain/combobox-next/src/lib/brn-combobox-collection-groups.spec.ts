import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports, brnComboboxItems } from '../index';
import { get, input, settle, until, visibleOptions } from './brn-combobox-testing.test';

interface User {
	readonly id: number;
	readonly name: string;
}

interface Team {
	readonly value: string;
	readonly items: readonly User[];
}

const alice: User = { id: 1, name: 'Alice' };
const bob: User = { id: 2, name: 'Bob' };
const carol: User = { id: 3, name: 'Carol' };
const users: readonly User[] = [alice, bob, carol];

const teams: readonly Team[] = [
	{ value: 'Engineering', items: [alice, bob] },
	{ value: 'Design', items: [carol] },
];

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnCombobox
			[items]="items"
			[defaultValue]="initial()"
			[defaultOpen]="open()"
			(valueChange)="values.push($event)"
		>
			<input brnComboboxInput data-testid="input" />
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList>
					<div *brnComboboxCollection="let team of teams" brnComboboxGroup [items]="team.items">
						<div brnComboboxGroupLabel [attr.data-testid]="team.value">{{ team.value }}</div>
						<div
							*brnComboboxCollection="let user of team.items"
							brnComboboxItem
							[value]="user.id"
							[attr.data-testid]="user.name"
						>
							{{ user.name }}
						</div>
					</div>
				</div>
			</div>
		</div>
	`,
})
class GroupedHost {
	public readonly teams = teams;
	public readonly items = brnComboboxItems<User, number>(teams, {
		getValue: (user: User) => user.id,
		getLabel: (user: User) => user.name,
	});
	public readonly open = signal(true);
	public readonly initial = signal<number | null>(null);
	public readonly values: unknown[] = [];
}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox [items]="items" (valueChange)="values.push($event)">
			<input brnComboboxInput data-testid="input" />
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList>
					<div *brnComboboxCollection="let user of users" brnComboboxItem [value]="user.id">{{ user.name }}</div>
				</div>
			</div>
		</div>
	`,
})
class KeyboardHost {
	public readonly users = users;
	public readonly items = brnComboboxItems(users, {
		getValue: (user: User) => user.id,
		getLabel: (user: User) => user.name,
	});
	public readonly values: unknown[] = [];
}

describe('BrnComboboxCollection grouped items, ported from createItems.test.tsx', () => {
	let fixture: ComponentFixture<unknown> | null = null;

	afterEach(() => {
		fixture?.destroy();
		fixture = null;
	});

	async function grouped(setup: (host: GroupedHost) => void = () => undefined): Promise<ComponentFixture<GroupedHost>> {
		const created = TestBed.createComponent(GroupedHost);
		fixture = created;
		setup(created.componentInstance);
		await settle(created);
		return created;
	}

	it('selects the derived value with the keyboard [cbx-219]', async () => {
		const created = TestBed.createComponent(KeyboardHost);
		fixture = created;
		await settle(created);
		await userEvent.click(input());
		await userEvent.keyboard('{ArrowDown}');
		await userEvent.keyboard('{Enter}');
		await until(created, () => {
			expect(created.componentInstance.values.at(-1)).toBe(1);
		});
	});

	it('uses the derived value for selection and resolves the label while closed [cbx-227]', async () => {
		const created = await grouped();
		await userEvent.click(get('Bob'));
		await until(created, () => {
			expect(created.componentInstance.values.at(-1)).toBe(2);
			expect(input().value).toBe('Bob');
		});
	});

	it('resolves the label of an initially selected value [cbx-228]', async () => {
		await grouped((host) => {
			host.open.set(false);
			host.initial.set(3);
		});
		expect(input().value).toBe('Carol');
	});

	it('filters items by their derived labels and drops empty groups [cbx-229]', async () => {
		const created = await grouped();
		await userEvent.type(input(), 'car');
		await until(created, () => {
			expect(visibleOptions().map((option) => option.textContent?.trim())).toEqual(['Carol']);
			expect(get('Engineering').checkVisibility()).toBe(false);
			expect(get('Design').checkVisibility()).toBe(true);
		});
	});
});
