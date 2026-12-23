import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnFieldImports } from '@spartan-ng/brain/field-next';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { get, input, settle, until, visibleOptions } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports, BrnFieldImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField>
			<div brnCombobox multiple [defaultValue]="['a', 'b']" defaultOpen>
				<button brnComboboxTrigger data-testid="trigger">Open</button>
				<div brnComboboxPopup *brnComboboxPortal>
					<input brnComboboxInput data-testid="input" />
					<div brnComboboxList>
						<div brnComboboxItem value="a">a</div>
						<div brnComboboxItem value="b">b</div>
					</div>
				</div>
			</div>
		</div>
	`,
})
class FieldHost {}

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
			[value]="{ id: 2, name: 'Bob' }"
			[itemToStringLabel]="nameOf"
			[isItemEqualToValue]="sameId"
			defaultOpen
		>
			<input brnComboboxInput data-testid="input" />
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList>
					@for (user of users; track user.id) {
						<div brnComboboxItem [value]="user">{{ user.name }}</div>
					}
				</div>
			</div>
		</div>
	`,
})
class ObjectHost {
	public readonly users: readonly User[] = [
		{ id: 1, name: 'Alice' },
		{ id: 2, name: 'Bob' },
	];
	public readonly nameOf = (user: User) => user.name;
	public readonly sameId = (item: User, value: User) => item.id === value.id;
}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox>
			<input brnComboboxInput data-testid="input" />
			<button brnComboboxTrigger data-testid="trigger">Open</button>
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList>
					@for (item of ['apple', 'banana', 'cherry']; track item) {
						<div brnComboboxItem [value]="item">{{ item }}</div>
					}
				</div>
			</div>
		</div>
	`,
})
class PlainHost {}

function option(name: string): HTMLElement {
	const found = visibleOptions().find((element) => element.textContent.trim() === name);
	if (found === undefined) throw new Error(`no visible option "${name}"`);
	return found;
}

function pressWithScreenReader(element: HTMLElement): void {
	const init = { bubbles: true, cancelable: true, composed: true, pointerType: 'mouse' };
	element.dispatchEvent(new PointerEvent('pointerdown', { ...init, width: 1, height: 1, pressure: 0, buttons: 0 }));
	element.dispatchEvent(new PointerEvent('click', { ...init, detail: 0 }));
}

describe('ComboboxRoot.test.tsx › Field scenes on the rewrite', () => {
	let fixture: ComponentFixture<unknown>;

	afterEach(() => {
		fixture.destroy();
	});

	it('keeps [data-dirty] when the same values are reselected in a different order [cbx-598]', async () => {
		fixture = TestBed.createComponent(FieldHost);
		await settle(fixture);
		expect(get('trigger').hasAttribute('data-dirty')).toBe(false);
		await userEvent.click(option('a'));
		await until(fixture, () => {
			expect(get('trigger').hasAttribute('data-dirty')).toBe(true);
		});
		await userEvent.click(option('a'));
		await settle(fixture);
		expect(option('a').getAttribute('aria-selected')).toBe('true');
		expect(get('trigger').hasAttribute('data-dirty')).toBe(true);
	});

	it('matches object values using the provided comparator [cbx-620]', async () => {
		fixture = TestBed.createComponent(ObjectHost);
		await settle(fixture);
		expect(input().value).toBe('Bob');
		expect(option('Bob').getAttribute('aria-selected')).toBe('true');
		expect(option('Alice').getAttribute('aria-selected')).toBe('false');
	});

	it('keeps focus on the input after a screen reader press [cbx-690]', async () => {
		fixture = TestBed.createComponent(PlainHost);
		await settle(fixture);
		pressWithScreenReader(get('trigger'));
		await until(fixture, () => {
			expect(visibleOptions()).toHaveLength(3);
			expect(document.activeElement).toBe(input());
		});
	});
});
