import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { find, get, input, settle, shownOnPage, until } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox [defaultValue]="initial()" (valueChange)="values.push($event)">
			<button brnComboboxTrigger data-testid="trigger">Open</button>
			<div brnComboboxPopup *brnComboboxPortal data-testid="popup" aria-label="Fruits">
				<input brnComboboxInput data-testid="input" />
				<div brnComboboxList data-testid="list">
					@for (item of items; track item) {
						<div brnComboboxItem [value]="item" [attr.data-testid]="item">{{ item }}</div>
					}
				</div>
			</div>
		</div>
	`,
})
class PopupInputHost {
	public readonly items = ['Apple', 'Banana', 'Cherry'];
	public readonly initial = signal<string | null>(null);
	public readonly values: unknown[] = [];
}

describe('BrnCombobox, ported from ComboboxRoot.test.tsx', () => {
	let fixture: ComponentFixture<unknown> | null = null;

	afterEach(() => {
		fixture?.destroy();
		fixture = null;
	});

	async function popupInput(initial: string | null): Promise<ComponentFixture<PopupInputHost>> {
		const created = TestBed.createComponent(PopupInputHost);
		fixture = created;
		created.componentInstance.initial.set(initial);
		await settle(created);
		return created;
	}

	it('does not focus input when closing via trigger click (input inside popup) [cbx-292]', async () => {
		const created = await popupInput(null);
		await userEvent.click(get('trigger'));
		await until(created, () => {
			expect(find('list')).not.toBeNull();
			expect(document.activeElement).toBe(input());
		});
		await userEvent.click(get('trigger'));
		await until(created, () => {
			expect(document.activeElement).toBe(get('trigger'));
		});
	});

	it('selects with the keyboard, restores focus, and resets the query on reopen [cbx-293]', async () => {
		const created = await popupInput(null);
		await userEvent.click(get('trigger'));
		await until(created, () => {
			expect(document.activeElement).toBe(input());
		});
		await userEvent.type(input(), 'ban');
		await userEvent.keyboard('{ArrowDown}{Enter}');
		await until(created, () => {
			expect(shownOnPage(find('popup'))).toBe(false);
		});
		expect(document.activeElement).toBe(get('trigger'));
		expect(created.componentInstance.values).toEqual(['Banana']);
		await userEvent.click(get('trigger'));
		await until(created, () => {
			expect(find('input')).not.toBeNull();
		});
		expect(input().value).toBe('');
		const banana = get('Banana');
		expect(banana.getAttribute('aria-selected')).toBe('true');
		await until(created, () => {
			expect(banana.hasAttribute('data-highlighted')).toBe(true);
		});
	});

	it('discards an uncommitted query on Escape and preserves the selection [cbx-294]', async () => {
		const created = await popupInput('Apple');
		await userEvent.click(get('trigger'));
		await until(created, () => {
			expect(document.activeElement).toBe(input());
		});
		await userEvent.type(input(), 'ban');
		await userEvent.keyboard('{Escape}');
		await until(created, () => {
			expect(shownOnPage(find('popup'))).toBe(false);
		});
		expect(document.activeElement).toBe(get('trigger'));
		expect(created.componentInstance.values).toEqual([]);
		await userEvent.click(get('trigger'));
		await until(created, () => {
			expect(find('input')).not.toBeNull();
		});
		expect(input().value).toBe('');
		expect(get('Apple').getAttribute('aria-selected')).toBe('true');
		expect(find('Banana')).not.toBeNull();
	});
});
