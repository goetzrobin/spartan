import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { find, get, input, settle, until } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnCombobox
			[multiple]="multiple()"
			[defaultValue]="defaultValue()"
			[defaultInputValue]="defaultInputValue()"
			[defaultOpen]="defaultOpen()"
			[readOnly]="readOnly()"
			(valueChange)="onValue($event)"
		>
			@for (chip of chips(); track chip) {
				<span brnComboboxChip [attr.data-testid]="'chip-' + chip">{{ chip }}</span>
			}
			<input brnComboboxInput data-testid="input" />
			<button brnComboboxClear data-testid="clear">clear</button>
			<div brnComboboxPopup *brnComboboxPortal data-testid="popup">
				<div brnComboboxList data-testid="list">
					<div brnComboboxItem value="a" data-testid="a">a</div>
					<div brnComboboxItem value="b" data-testid="b">b</div>
				</div>
			</div>
		</div>
	`,
})
class ClearHost {
	public readonly multiple = signal(false);
	public readonly defaultValue = signal<unknown>(null);
	public readonly defaultInputValue = signal<string | undefined>(undefined);
	public readonly defaultOpen = signal(false);
	public readonly readOnly = signal(false);
	public readonly chips = signal<readonly string[]>([]);

	public onValue(value: unknown): void {
		this.chips.set(Array.isArray(value) ? value.map(String) : []);
	}
}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox defaultValue="a">
			<button brnComboboxTrigger data-testid="trigger">open</button>
			@if (!clearInside()) {
				<button brnComboboxClear data-testid="clear">clear</button>
			}
			<div brnComboboxPopup *brnComboboxPortal data-testid="popup">
				<input brnComboboxInput data-testid="input" />
				@if (clearInside()) {
					<button brnComboboxClear data-testid="clear">clear</button>
				}
				<div brnComboboxList>
					<div brnComboboxItem value="a" data-testid="a">a</div>
					<div brnComboboxItem value="b" data-testid="b">b</div>
				</div>
			</div>
		</div>
	`,
})
class PopupInputClearHost {
	public readonly clearInside = signal(true);
}

function shown(element: HTMLElement | null): boolean {
	return element !== null && element.checkVisibility();
}

describe('BrnComboboxClear, ported from ComboboxClear.test.tsx', () => {
	let fixture: ComponentFixture<unknown> | null = null;

	afterEach(() => {
		fixture?.destroy();
		fixture = null;
	});

	async function mount(setup: (host: ClearHost) => void): Promise<ComponentFixture<ClearHost>> {
		const created = TestBed.createComponent(ClearHost);
		fixture = created;
		setup(created.componentInstance);
		await settle(created);
		return created;
	}

	async function mountPopupInput(clearInside = true): Promise<ComponentFixture<PopupInputClearHost>> {
		const created = TestBed.createComponent(PopupInputClearHost);
		fixture = created;
		created.componentInstance.clearInside.set(clearInside);
		await settle(created);
		return created;
	}

	it('renders and clears the typed value in no-selection mode [cbx-54]', async () => {
		const host = await mount((setup) => setup.defaultInputValue.set('apple'));
		expect(input().value).toBe('apple');
		await userEvent.click(get('clear'));
		await settle(host);
		expect(input().value).toBe('');
		expect(document.activeElement).toBe(input());
	});

	it('renders and clears chips in multiple mode [cbx-55]', async () => {
		const host = await mount((setup) => {
			setup.multiple.set(true);
			setup.defaultValue.set(['apple']);
			setup.chips.set(['apple']);
		});
		expect(get('chip-apple').textContent?.trim()).toBe('apple');
		await userEvent.click(get('clear'));
		await until(host, () => {
			expect(find('chip-apple')).toBeNull();
		});
	});

	it('clears after pointer interaction marks keyboard navigation inactive [cbx-57]', async () => {
		const host = await mount((setup) => setup.defaultValue.set('a'));
		input().dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerType: 'mouse' }));
		await userEvent.click(get('clear'));
		await settle(host);
		expect(shown(get('clear'))).toBe(false);
	});

	it('does not dismiss the popup on click (outsidePress is blocked) [cbx-58]', async () => {
		const host = await mount((setup) => {
			setup.defaultOpen.set(true);
			setup.defaultValue.set('a');
		});
		expect(find('list')).not.toBeNull();
		await userEvent.click(get('clear'));
		await settle(host);
		expect(find('list')).not.toBeNull();
	});

	it('does not dismiss a popup input when the clear button is rendered outside it [cbx-59]', async () => {
		const host = await mountPopupInput(false);
		await userEvent.click(get('trigger'));
		await until(host, () => {
			expect(document.activeElement).toBe(input());
		});
		await userEvent.click(get('clear'));
		await settle(host);
		expect(get('popup').getAttribute('role')).toBe('dialog');
		expect(document.activeElement).toBe(input());
		expect(get('a').getAttribute('aria-selected')).toBe('false');
	});

	it('when root is readOnly it does nothing on click [cbx-61]', async () => {
		const host = await mount((setup) => {
			setup.defaultValue.set('a');
			setup.readOnly.set(true);
		});
		get('clear').dispatchEvent(new MouseEvent('click', { bubbles: true }));
		await settle(host);
		expect(shown(get('clear'))).toBe(true);
		expect(input().value).toBe('a');
	});

	it('clears selection without closing and restores popup input focus [cbx-62]', async () => {
		const host = await mountPopupInput();
		await userEvent.click(get('trigger'));
		await until(host, () => {
			expect(get('popup').hasAttribute('data-open')).toBe(true);
		});
		const clear = get('clear');
		expect(shown(clear)).toBe(true);
		await userEvent.click(clear);
		await until(host, () => {
			expect(shown(clear)).toBe(false);
		});
		expect(get('popup').getAttribute('role')).toBe('dialog');
		expect(document.activeElement).toBe(input());
		expect(get('a').getAttribute('aria-selected')).toBe('false');
	});
});
