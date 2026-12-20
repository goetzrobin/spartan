import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports, type BrnComboboxHighlightDetails } from '../index';
import { find, get, input, settle, until } from './brn-combobox-testing.test';

const ITEMS = ['apple', 'banana', 'cherry'];

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnCombobox
			[value]="controlled() ? 'banana' : undefined"
			[defaultValue]="controlled() ? undefined : 'banana'"
			[defaultOpen]="defaultOpen()"
		>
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
class OutsideInputHost {
	public readonly items = ITEMS;
	public readonly defaultOpen = signal(false);
	public readonly controlled = signal(false);
}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnCombobox
			defaultValue="banana"
			[autoHighlight]="autoHighlight()"
			(itemHighlighted)="highlights.push($event)"
		>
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
class PopupInputHost {
	public readonly items = ITEMS;
	public readonly autoHighlight = signal(false);
	public readonly highlights: BrnComboboxHighlightDetails[] = [];
}

describe('BrnCombobox restoring the selected item, ported from ComboboxRoot.test.tsx', () => {
	let fixture: ComponentFixture<unknown> | null = null;

	afterEach(() => {
		fixture?.destroy();
		fixture = null;
		vi.restoreAllMocks();
	});

	async function outside(defaultOpen: boolean): Promise<ComponentFixture<OutsideInputHost>> {
		const created = TestBed.createComponent(OutsideInputHost);
		fixture = created;
		created.componentInstance.defaultOpen.set(defaultOpen);
		created.componentInstance.controlled.set(defaultOpen);
		await settle(created);
		return created;
	}

	async function inPopup(autoHighlight: boolean): Promise<ComponentFixture<PopupInputHost>> {
		const created = TestBed.createComponent(PopupInputHost);
		fixture = created;
		created.componentInstance.autoHighlight.set(autoHighlight);
		await settle(created);
		await userEvent.click(get('trigger'));
		await until(created, () => {
			expect(document.activeElement).toBe(input());
		});
		return created;
	}

	it('highlights and scrolls the selected item into view on first open (no items prop) [cbx-319]', async () => {
		const scrollIntoView = vi.spyOn(HTMLElement.prototype, 'scrollIntoView');
		const created = await outside(false);
		await userEvent.click(input());
		await until(created, () => {
			expect(find('banana')).not.toBeNull();
		});
		const selected = get('banana');
		await until(created, () => {
			expect(selected.hasAttribute('data-highlighted')).toBe(true);
			expect(input().getAttribute('aria-activedescendant')).toBe(selected.id);
			expect(scrollIntoView.mock.contexts).toEqual([selected]);
		});
		expect(scrollIntoView).toHaveBeenCalledWith({ block: 'nearest', inline: 'nearest' });
	});

	it('restores the highlight and scroll to the selected item when the query is cleared [cbx-331]', async () => {
		const scrollIntoView = vi.spyOn(HTMLElement.prototype, 'scrollIntoView');
		const created = await inPopup(false);
		await userEvent.type(input(), 'cherry');
		await until(created, () => {
			expect(get('banana').hidden).toBe(true);
		});
		scrollIntoView.mockClear();
		await userEvent.clear(input());
		const selected = get('banana');
		await until(created, () => {
			expect(selected.hasAttribute('data-highlighted')).toBe(true);
			expect(input().getAttribute('aria-activedescendant')).toBe(selected.id);
			expect(scrollIntoView).toHaveBeenCalledWith({ block: 'nearest', inline: 'nearest' });
		});
	});

	it('restores the selected item with the input outside the popup [cbx-334]', async () => {
		const created = await outside(true);
		await userEvent.type(input(), 'cherry');
		await until(created, () => {
			expect(get('banana').hidden).toBe(true);
		});
		await userEvent.clear(input());
		const banana = get('banana');
		await until(created, () => {
			expect(banana.hasAttribute('data-highlighted')).toBe(true);
		});
		expect(input().getAttribute('aria-activedescendant')).toBe(banana.id);
	});

	it('restores the selected item instead of the first item when clearing with autoHighlight [cbx-336]', async () => {
		const created = await inPopup(true);
		await userEvent.type(input(), 'a');
		await until(created, () => {
			expect(get('apple').hasAttribute('data-highlighted')).toBe(true);
		});
		await userEvent.clear(input());
		await until(created, () => {
			expect(get('banana').hasAttribute('data-highlighted')).toBe(true);
		});
		expect(get('apple').hasAttribute('data-highlighted')).toBe(false);
	});

	it('emits onItemHighlighted for the selected item when the query is cleared [cbx-337]', async () => {
		const created = await inPopup(false);
		await userEvent.type(input(), 'cherry');
		await settle(created);
		const highlights = created.componentInstance.highlights;
		highlights.length = 0;
		await userEvent.clear(input());
		await until(created, () => {
			expect(highlights).toContainEqual({ value: 'banana', index: 1, reason: 'none' });
		});
	});
});
