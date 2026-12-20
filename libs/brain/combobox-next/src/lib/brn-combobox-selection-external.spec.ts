import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports, type BrnComboboxHighlightDetails } from '../index';
import { find, get, input, settle, until } from './brn-combobox-testing.test';

interface Fruit {
	readonly id: number;
	readonly label: string;
}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox [value]="value()" (valueChange)="value.set($event)" (itemHighlighted)="highlights.push($event)">
			<input brnComboboxInput data-testid="input" />
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList data-testid="list">
					@for (item of items; track item) {
						<div brnComboboxItem [value]="item" [attr.data-testid]="item">{{ item }}</div>
					}
				</div>
			</div>
		</div>
	`,
})
class ControlledHost {
	public readonly items = ['apple', 'banana', 'cherry'];
	public readonly value = signal<unknown>('banana');
	public readonly highlights: BrnComboboxHighlightDetails[] = [];
}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnCombobox
			[value]="value()"
			[isItemEqualToValue]="sameId"
			[itemToStringLabel]="label"
			(itemHighlighted)="highlights.push($event)"
		>
			<input brnComboboxInput data-testid="input" />
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList data-testid="list">
					@for (fruit of fruits; track fruit.id) {
						<div brnComboboxItem [value]="fruit" [attr.data-testid]="fruit.label">{{ fruit.label }}</div>
					}
				</div>
			</div>
		</div>
	`,
})
class RecreatedValueHost {
	public readonly fruits: readonly Fruit[] = [
		{ id: 1, label: 'apple' },
		{ id: 2, label: 'banana' },
		{ id: 3, label: 'cherry' },
	];
	public readonly value = signal<Fruit>({ id: 2, label: 'banana' });
	public readonly highlights: BrnComboboxHighlightDetails[] = [];
	public readonly sameId = (a: Fruit, b: Fruit) => a.id === b.id;
	public readonly label = (fruit: Fruit) => fruit.label;
}

describe('BrnCombobox with a value written from outside, ported from ComboboxRoot.test.tsx', () => {
	let fixture: ComponentFixture<unknown> | null = null;

	afterEach(() => {
		fixture?.destroy();
		fixture = null;
	});

	async function controlled(): Promise<ComponentFixture<ControlledHost>> {
		const created = TestBed.createComponent(ControlledHost);
		fixture = created;
		await settle(created);
		return created;
	}

	async function opened(created: ComponentFixture<unknown>): Promise<void> {
		await userEvent.click(input());
		await until(created, () => {
			expect(find('list')).not.toBeNull();
		});
	}

	async function escaped(created: ComponentFixture<unknown>): Promise<void> {
		await userEvent.keyboard('{Escape}');
		await until(created, () => {
			expect(find('list')).toBeNull();
		});
	}

	async function reopenedAfterWrite(value: unknown): Promise<void> {
		const created = await controlled();
		await opened(created);
		await until(created, () => {
			expect(get('banana').hasAttribute('data-highlighted')).toBe(true);
		});
		await escaped(created);
		created.componentInstance.value.set(value);
		await settle(created);
		await opened(created);
		expect(get('banana').hasAttribute('data-highlighted')).toBe(false);
		expect(input().hasAttribute('aria-activedescendant')).toBe(false);
	}

	it('clears selectedIndex when the value is cleared externally while closed (no items prop) [cbx-340]', async () => {
		await reopenedAfterWrite(null);
	});

	it('clears selectedIndex when the value is set to an unmatched value while closed (no items prop) [cbx-341]', async () => {
		await reopenedAfterWrite('dragonfruit');
	});

	it('does not highlight the previous item after the value changes while open (no items prop) [cbx-343]', async () => {
		const created = await controlled();
		await opened(created);
		created.componentInstance.value.set('cherry');
		await settle(created);
		expect(find('list')).not.toBeNull();
		await escaped(created);
		const highlights = created.componentInstance.highlights;
		highlights.length = 0;
		await opened(created);
		await until(created, () => {
			expect(get('cherry').hasAttribute('data-highlighted')).toBe(true);
		});
		expect(get('banana').hasAttribute('data-highlighted')).toBe(false);
		expect(highlights.some((details) => details.value === 'banana')).toBe(false);
	});

	it('re-highlights the selection on reopen when the value object is recreated with equal contents (no items prop) [cbx-344]', async () => {
		const created = TestBed.createComponent(RecreatedValueHost);
		fixture = created;
		await settle(created);
		await opened(created);
		await until(created, () => {
			expect(get('banana').hasAttribute('data-highlighted')).toBe(true);
		});
		await escaped(created);
		created.componentInstance.value.set({ id: 2, label: 'banana' });
		await settle(created);
		const highlights = created.componentInstance.highlights;
		highlights.length = 0;
		await opened(created);
		await until(created, () => {
			expect(get('banana').hasAttribute('data-highlighted')).toBe(true);
		});
		const banana = created.componentInstance.fruits[1];
		expect(highlights.some((details) => details.value !== null && details.value !== banana)).toBe(false);
	});
});
