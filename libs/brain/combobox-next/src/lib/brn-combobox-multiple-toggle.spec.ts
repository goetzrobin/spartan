import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { type MultiplePopupHost, brnMultiplePopup, brnOpenedFromTrigger } from './brn-combobox-multiple-testing.test';
import { find, get, input, settle, shownOnPage, until } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox multiple [defaultValue]="initial">
			<button brnComboboxTrigger data-testid="trigger">Open</button>
			<div brnComboboxPopup *brnComboboxPortal>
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
class ManyItemsHost {
	public readonly items = Array.from({ length: 100 }, (_, index) => `item ${index}`);
	public readonly initial = ['item 90', 'item 80'];
}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox multiple [defaultValue]="initial">
			<input brnComboboxInput data-testid="input" />
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList>
					@for (item of items; track item) {
						<div brnComboboxItem [value]="item" [attr.data-testid]="item">{{ item }}</div>
					}
				</div>
			</div>
		</div>
	`,
})
class OutsideHost {
	public readonly items = ['apple', 'banana', 'cherry'];
	public readonly initial = ['apple', 'banana'];
}

function highlighted(id: string): boolean {
	return get(id).hasAttribute('data-highlighted');
}

describe('BrnCombobox multiple toggling and clearing, ported from ComboboxRoot.test.tsx', () => {
	let fixture: ComponentFixture<unknown> | null = null;

	afterEach(() => {
		fixture?.destroy();
		fixture = null;
		vi.restoreAllMocks();
	});

	async function opened(initial: readonly string[]): Promise<ComponentFixture<MultiplePopupHost>> {
		const created = await brnMultiplePopup(initial);
		fixture = created;
		await brnOpenedFromTrigger(created);
		return created;
	}

	async function filtered(created: ComponentFixture<unknown>, text: string, gone: string): Promise<void> {
		await userEvent.type(input(), text);
		await until(created, () => {
			expect(get(gone).hidden).toBe(true);
		});
	}

	it('keeps the toggled item highlighted when selecting with the keyboard while filtering [cbx-353]', async () => {
		const created = await opened(['apple', 'banana']);
		await filtered(created, 'cherry', 'apple');
		await userEvent.keyboard('{ArrowDown}');
		await until(created, () => {
			expect(highlighted('cherry')).toBe(true);
		});
		await userEvent.keyboard('{Enter}');
		await until(created, () => {
			expect(input().value).toBe('');
		});
		await until(created, () => {
			expect(highlighted('cherry')).toBe(true);
		});
		expect(highlighted('apple')).toBe(false);
	});

	it('restores the anchor rather than the toggled item when deselecting while filtering [cbx-356]', async () => {
		const created = await opened(['apple', 'banana']);
		await filtered(created, 'banana', 'apple');
		await userEvent.click(get('banana'));
		await until(created, () => {
			expect(input().value).toBe('');
		});
		await until(created, () => {
			expect(highlighted('apple')).toBe(true);
		});
		expect(highlighted('banana')).toBe(false);
	});

	it('restores the highlight to the first selected item when clearing (input inside popup) [cbx-357]', async () => {
		const created = await opened(['apple', 'banana']);
		await filtered(created, 'banana', 'apple');
		const highlights = created.componentInstance.highlights;
		highlights.length = 0;
		await userEvent.clear(input());
		const apple = get('apple');
		await until(created, () => {
			expect(apple.hasAttribute('data-highlighted')).toBe(true);
			expect(input().getAttribute('aria-activedescendant')).toBe(apple.id);
			expect(highlights).toContainEqual({ value: 'apple', index: 0, reason: 'none' });
		});
		expect(highlights.length).toBe(1);
	});

	it('keeps the popup open and highlights the newly selected item after clearing its query [cbx-358]', async () => {
		const created = await opened(['apple']);
		await filtered(created, 'cherry', 'apple');
		const cherry = get('cherry');
		const highlights = created.componentInstance.highlights;
		highlights.length = 0;
		await userEvent.click(cherry);
		await until(created, () => {
			expect(input().value).toBe('');
		});
		expect(find('list')).not.toBeNull();
		expect(get('apple').getAttribute('aria-selected')).toBe('true');
		await until(created, () => {
			expect(cherry.getAttribute('aria-selected')).toBe('true');
			expect(cherry.hasAttribute('data-highlighted')).toBe(true);
			expect(input().getAttribute('aria-activedescendant')).toBe(cherry.id);
			expect(highlights).toContainEqual({ value: 'cherry', index: 2, reason: 'none' });
		});
	});

	it('keeps the toggled item highlighted when deselecting a selected item [cbx-359]', async () => {
		const created = await opened(['apple', 'banana']);
		const apple = get('apple');
		const banana = get('banana');
		await until(created, () => {
			expect(apple.hasAttribute('data-highlighted')).toBe(true);
		});
		await userEvent.click(banana);
		await until(created, () => {
			expect(banana.getAttribute('aria-selected')).toBe('false');
		});
		expect(find('list')).not.toBeNull();
		expect(apple.getAttribute('aria-selected')).toBe('true');
		expect(apple.hasAttribute('data-highlighted')).toBe(false);
		expect(banana.hasAttribute('data-highlighted')).toBe(true);
		expect(input().getAttribute('aria-activedescendant')).toBe(banana.id);
	});

	it('clears the highlight when filtering deselects the only selected item [cbx-360]', async () => {
		const created = await opened(['banana']);
		await userEvent.type(input(), 'banana');
		const banana = get('banana');
		await userEvent.click(banana);
		await until(created, () => {
			expect(input().value).toBe('');
			expect(banana.getAttribute('aria-selected')).toBe('false');
		});
		expect(input().hasAttribute('aria-activedescendant')).toBe(false);
		expect(
			Array.from(document.querySelectorAll('[role="option"]')).some((item) => item.hasAttribute('data-highlighted')),
		).toBe(false);
	});

	it('clears a closing query and restores the first selected item on reopen [cbx-361]', async () => {
		const created = await opened(['apple', 'banana']);
		await filtered(created, 'cherry', 'banana');
		await userEvent.keyboard('{Escape}');
		await until(created, () => {
			expect(shownOnPage(find('list'))).toBe(false);
		});
		const highlights = created.componentInstance.highlights;
		highlights.length = 0;
		await brnOpenedFromTrigger(created);
		const apple = get('apple');
		expect(input().value).toBe('');
		await until(created, () => {
			expect(apple.hasAttribute('data-highlighted')).toBe(true);
			expect(input().getAttribute('aria-activedescendant')).toBe(apple.id);
			expect(highlights).toContainEqual({ value: 'apple', index: 0, reason: 'none' });
		});
	});

	it('scrolls the first selected item into view when clearing (input inside popup) [cbx-362]', async () => {
		const scrollIntoView = vi.spyOn(HTMLElement.prototype, 'scrollIntoView');
		const created = TestBed.createComponent(ManyItemsHost);
		fixture = created;
		await settle(created);
		await brnOpenedFromTrigger(created);
		await filtered(created, 'item 0', 'item 80');
		scrollIntoView.mockClear();
		await userEvent.clear(input());
		const selected = get('item 80');
		await until(created, () => {
			expect(selected.hasAttribute('data-highlighted')).toBe(true);
			expect(scrollIntoView.mock.contexts).toEqual([selected]);
		});
		expect(scrollIntoView).toHaveBeenCalledWith({ block: 'nearest', inline: 'nearest' });
	});

	it('restores the highlight when clearing with the input outside the popup [cbx-363]', async () => {
		const created = TestBed.createComponent(OutsideHost);
		fixture = created;
		await settle(created);
		await userEvent.click(input());
		await filtered(created, 'banana', 'apple');
		await userEvent.clear(input());
		const apple = get('apple');
		await until(created, () => {
			expect(apple.hasAttribute('data-highlighted')).toBe(true);
		});
		expect(input().getAttribute('aria-activedescendant')).toBe(apple.id);
	});
});
