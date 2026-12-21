import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { BrnComboboxImports, brnComboboxItems } from '../index';
import { input, settle, until } from './brn-combobox-testing.test';

interface User {
	readonly id: number;
	readonly name: string;
}

const users: readonly User[] = [
	{ id: 1, name: 'Alice' },
	{ id: 2, name: 'Bob' },
	{ id: 3, name: 'Carol' },
];

const userItems = brnComboboxItems(users, { getValue: (user: User) => user.id, getLabel: (user: User) => user.name });

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnCombobox
			[items]="items"
			[multiple]="multiple()"
			[name]="name()"
			[defaultValue]="initial()"
			[itemToStringValue]="toValue()"
			(valueChange)="values.push($event)"
		>
			<input brnComboboxInput data-testid="input" />
		</div>
	`,
})
class DerivedHost {
	public readonly items = userItems;
	public readonly multiple = signal(false);
	public readonly name = signal('user');
	public readonly initial = signal<unknown>(null);
	public readonly toValue = signal<((value: unknown) => string) | undefined>(undefined);
	public readonly values: unknown[] = [];
}

function displayed(value: string): readonly HTMLInputElement[] {
	return [...document.querySelectorAll('input')].filter((element) => element.value === value);
}

describe('createItems.test.tsx serialization on the rewrite', () => {
	let fixture: ComponentFixture<DerivedHost>;

	afterEach(() => {
		fixture.destroy();
	});

	async function derived(setup: (host: DerivedHost) => void): Promise<ComponentFixture<DerivedHost>> {
		fixture = TestBed.createComponent(DerivedHost);
		setup(fixture.componentInstance);
		await settle(fixture);
		return fixture;
	}

	it('serializes derived values in multiple mode [cbx-198]', async () => {
		await derived((host) => {
			host.multiple.set(true);
			host.name.set('users');
			host.initial.set([1, 2]);
		});
		expect(displayed('1').map((element) => element.getAttribute('name'))).toEqual(['users']);
		expect(displayed('2').map((element) => element.getAttribute('name'))).toEqual(['users']);
	});

	it('serializes a derived value in single mode [cbx-199]', async () => {
		await derived((host) => {
			host.initial.set(2);
		});
		expect(displayed('2').map((element) => element.getAttribute('name'))).toEqual(['user']);
	});

	it('serializes the derived value with itemToStringValue [cbx-200]', async () => {
		await derived((host) => {
			host.initial.set(2);
			host.toValue.set((id) => `user-${String(id)}`);
		});
		expect(displayed('user-2').map((element) => element.getAttribute('name'))).toEqual(['user']);
	});

	it.each([
		['the serialized derived value', '2'],
		['a derived label', 'Bob'],
	])('matches browser autofill against %s [cbx-201]', async (_, autofilled) => {
		const created = await derived(() => undefined);
		const hidden = displayed('').find((element) => element.getAttribute('name') === 'user');
		if (hidden === undefined) throw new Error('no hidden input named "user"');
		hidden.value = autofilled;
		hidden.dispatchEvent(new Event('input', { bubbles: true }));
		await until(created, () => {
			expect(created.componentInstance.values.at(-1)).toBe(2);
			expect(input().value).toBe('Bob');
		});
	});
});
