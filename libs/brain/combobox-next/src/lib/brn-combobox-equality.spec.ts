import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnSelectItemEquality } from '@spartan-ng/brain/select-next';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { get, settle, until } from './brn-combobox-testing.test';

interface User {
	readonly id: number;
	readonly name: string;
	readonly source?: string;
}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnCombobox
			multiple
			[items]="users"
			[defaultValue]="initial()"
			[itemToStringLabel]="label"
			[itemToStringValue]="stringValue"
			[isItemEqualToValue]="equal()"
			[defaultOpen]="true"
		>
			<input brnComboboxInput data-testid="input" />
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList>
					@for (user of users; track user.id) {
						<div brnComboboxItem [value]="user" [attr.data-testid]="user.name">{{ user.name }}</div>
					}
				</div>
			</div>
		</div>
	`,
})
class MultipleEqualityHost {
	public users: readonly User[] = [
		{ id: 1, name: 'Alice' },
		{ id: 2, name: 'Bob' },
	];
	public readonly initial = signal<readonly User[]>([{ id: 2, name: 'Bob' }]);
	public readonly equal = signal<BrnSelectItemEquality>((item, value) => (item as User).id === (value as User).id);
	public readonly label = (item: User) => item.name;
	public readonly stringValue = (item: User) => String(item.id);
}

describe('ComboboxRoot.test.tsx › prop: isItemEqualToValue on the rewrite', () => {
	let fixture: ComponentFixture<unknown>;

	afterEach(() => {
		fixture.destroy();
	});

	it('properly deselects object values using the provided comparator [cbx-621]', async () => {
		fixture = TestBed.createComponent(MultipleEqualityHost);
		await settle(fixture);
		await userEvent.click(get('Bob'));
		await until(fixture, () => {
			expect(get('Bob').getAttribute('aria-selected')).toBe('false');
		});
	});

	it('passes item as the first comparator argument in multiple mode [cbx-622]', async () => {
		const created = TestBed.createComponent(MultipleEqualityHost);
		fixture = created;
		const host = created.componentInstance;
		host.users = [
			{ id: 1, name: 'Alice', source: 'item' },
			{ id: 2, name: 'Bob', source: 'item' },
		];
		host.initial.set([{ id: 2, name: 'Bob', source: 'selected' }]);
		host.equal.set((item, value) => {
			const left = item as User;
			const right = value as User;
			return left.id === right.id && left.source === 'item' && right.source === 'selected';
		});
		await settle(fixture);
		expect(get('Bob').getAttribute('aria-selected')).toBe('true');
		await userEvent.click(get('Bob'));
		await until(fixture, () => {
			expect(get('Bob').getAttribute('aria-selected')).toBe('false');
		});
	});
});
