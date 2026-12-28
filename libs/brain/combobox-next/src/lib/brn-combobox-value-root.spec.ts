import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { find, get, input, settle, shownOnPage, until } from './brn-combobox-testing.test';

interface User {
	readonly id: number;
	readonly name: string;
}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnCombobox
			defaultOpen
			[items]="users"
			[value]="value"
			[itemToStringLabel]="nameOf"
			[itemToStringValue]="idOf"
			[isItemEqualToValue]="sameId"
		>
			<input brnComboboxInput data-testid="input" />
			<span data-testid="value"><brn-combobox-value /></span>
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
class ComparatorHost {
	public readonly users: readonly User[] = [
		{ id: 1, name: 'Alice' },
		{ id: 2, name: 'Bob' },
	];
	public readonly value: User = { id: 2, name: 'Bob' };
	public readonly nameOf = (user: User): string => user.name;
	public readonly idOf = (user: User): string => String(user.id);
	public readonly sameId = (item: User, value: User): boolean => item.id === value.id;
}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox multiple [items]="items">
			<button brnComboboxTrigger data-testid="trigger"><brn-combobox-value /></button>
			<div brnComboboxPopup *brnComboboxPortal data-testid="popup">
				<input brnComboboxInput data-testid="input" />
				<div brnComboboxList>
					@for (item of items; track item) {
						<div brnComboboxItem [value]="item" [attr.data-testid]="item">{{ item }}</div>
					}
				</div>
			</div>
		</div>
	`,
})
class PopupInputHost {
	public readonly items = ['apple', 'apricot', 'banana'];
}

describe('<Combobox.Value /> inside a combobox that is in use', () => {
	let fixture: ComponentFixture<unknown>;

	afterEach(() => {
		fixture.destroy();
	});

	it('matches object values using the provided comparator [cbx-620]', async () => {
		fixture = TestBed.createComponent(ComparatorHost);
		await settle(fixture);

		expect(get('value').textContent.trim()).toBe('Bob');
		await until(fixture, () => {
			expect(get('Bob').getAttribute('aria-selected')).toBe('true');
		});
		expect(get('Alice').getAttribute('aria-selected')).toBe('false');
	});

	it('keeps the popup input focused through keyboard selection and restores the last selection [cbx-483]', async () => {
		fixture = TestBed.createComponent(PopupInputHost);
		await settle(fixture);
		const trigger = get('trigger');

		await userEvent.click(trigger);
		await until(fixture, () => {
			expect(find('input')).not.toBeNull();
		});
		await userEvent.type(input(), 'ban');
		await userEvent.keyboard('{ArrowDown}{Enter}');

		await until(fixture, () => {
			expect(trigger.textContent.trim()).toBe('banana');
		});
		expect(get('popup').getAttribute('role')).toBe('dialog');
		expect(shownOnPage(get('popup'))).toBe(true);
		expect(document.activeElement).toBe(input());
		expect(input().value).toBe('');
		expect(get('banana').getAttribute('aria-selected')).toBe('true');

		await userEvent.keyboard('{Escape}');
		await until(fixture, () => {
			expect(shownOnPage(find('popup'))).toBe(false);
		});
		expect(document.activeElement).toBe(trigger);

		await userEvent.click(trigger);
		await until(fixture, () => {
			expect(find('banana')).not.toBeNull();
			expect(get('banana').hasAttribute('data-highlighted')).toBe(true);
		});
		expect(input().value).toBe('');
		expect(get('banana').getAttribute('aria-selected')).toBe('true');
	});
});
