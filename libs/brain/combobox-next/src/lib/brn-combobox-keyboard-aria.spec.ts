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
		<div brnCombobox [defaultOpen]="defaultOpen()" [id]="rootId()">
			<input brnComboboxInput data-testid="input" />
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList data-testid="list" style="padding: 8px">
					@for (item of items(); track item) {
						<div brnComboboxItem [value]="item" [attr.data-testid]="item">{{ item }}</div>
					}
				</div>
			</div>
		</div>
	`,
})
class OutsideHost {
	public readonly items = signal<readonly string[]>(['apple', 'banana', 'cherry']);
	public readonly defaultOpen = signal(false);
	public readonly rootId = signal<string | undefined>(undefined);
}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox defaultOpen>
			<button brnComboboxTrigger data-testid="trigger">trigger</button>
			<div brnComboboxPopup *brnComboboxPortal data-testid="popup" [id]="popupId()">
				<input brnComboboxInput data-testid="input" />
				<div brnComboboxList></div>
			</div>
		</div>
	`,
})
class TriggerHost {
	public readonly popupId = signal<string | undefined>(undefined);
}

describe('BrnCombobox keyboard and aria, ported from ComboboxRoot.test.tsx', () => {
	let fixture: ComponentFixture<unknown> | null = null;

	afterEach(() => {
		fixture?.destroy();
		fixture = null;
	});

	async function outside(items: readonly string[], defaultOpen: boolean): Promise<ComponentFixture<OutsideHost>> {
		const created = TestBed.createComponent(OutsideHost);
		fixture = created;
		created.componentInstance.items.set(items);
		created.componentInstance.defaultOpen.set(defaultOpen);
		await settle(created);
		return created;
	}

	async function trigger(popupId: string | undefined): Promise<ComponentFixture<TriggerHost>> {
		const created = TestBed.createComponent(TriggerHost);
		fixture = created;
		created.componentInstance.popupId.set(popupId);
		await settle(created);
		return created;
	}

	it('focuses first item on ArrowDown and last item on ArrowUp [cbx-371]', async () => {
		const created = await outside(['apple', 'banana', 'cherry'], false);
		input().focus();
		await userEvent.keyboard('{ArrowDown}');
		await until(created, () => {
			expect(input().getAttribute('aria-activedescendant')).toBe(get('apple').id);
		});
		await userEvent.keyboard('{Escape}');
		await until(created, () => {
			expect(find('list')).toBeNull();
		});
		await userEvent.keyboard('{ArrowUp}');
		await until(created, () => {
			expect(input().getAttribute('aria-activedescendant')).toBe(get('cherry').id);
		});
	});

	it('opens, navigates with ArrowDown, and Enter selects [cbx-372]', async () => {
		const created = await outside(['apple', 'banana', 'cherry'], false);
		await userEvent.click(input());
		await until(created, () => {
			expect(find('list')).not.toBeNull();
		});
		await userEvent.keyboard('{ArrowDown}');
		await userEvent.keyboard('{Enter}');
		await settle(created);
		expect(find('list')).toBeNull();
		expect(input().value).toBe('apple');
	});

	it('clicking on "listbox" keeps the focus on the input [cbx-374]', async () => {
		const created = await outside(['apple', 'banana', 'cherry'], false);
		await userEvent.click(input());
		await until(created, () => {
			expect(find('list')).not.toBeNull();
		});
		await userEvent.click(get('list'), { position: { x: 2, y: 2 } });
		expect(document.activeElement).toBe(input());
		await userEvent.keyboard('{ArrowDown}');
		await userEvent.keyboard('{Enter}');
		await until(created, () => {
			expect(input().value).toBe('apple');
		});
	});

	it('Escape closes the popup without committing when nothing highlighted [cbx-375]', async () => {
		const created = await outside(['a', 'b'], true);
		expect(find('list')).not.toBeNull();
		await userEvent.keyboard('{Escape}');
		await settle(created);
		expect(find('list')).toBeNull();
		expect(input().value).toBe('');
	});

	it('sets all aria attributes on the input when closed [cbx-380]', async () => {
		await outside([], false);
		const field = input();
		expect(field.getAttribute('role')).toBe('combobox');
		expect(field.getAttribute('aria-expanded')).toBe('false');
		expect(field.getAttribute('aria-autocomplete')).toBe('list');
		expect(field.getAttribute('aria-haspopup')).toBe('listbox');
		expect(field.hasAttribute('aria-controls')).toBe(false);
		expect(field.hasAttribute('aria-activedescendant')).toBe(false);
	});

	it('sets all aria attributes on the input when open [cbx-381]', async () => {
		await outside([], true);
		const field = input();
		expect(field.getAttribute('role')).toBe('combobox');
		expect(field.getAttribute('aria-expanded')).toBe('true');
		expect(field.getAttribute('aria-autocomplete')).toBe('list');
		expect(field.getAttribute('aria-haspopup')).toBe('listbox');
		expect(field.getAttribute('aria-controls')).toBe(get('list').id);
		expect(field.hasAttribute('aria-activedescendant')).toBe(false);
	});

	it('sets correct attributes on the item when highlighted [cbx-385]', async () => {
		const created = await outside(['a', 'b'], true);
		await userEvent.click(input());
		expect(input().hasAttribute('aria-activedescendant')).toBe(false);
		await userEvent.keyboard('{ArrowDown}');
		await until(created, () => {
			expect(get('a').getAttribute('aria-selected')).toBe('false');
		});
		expect(get('b').getAttribute('aria-selected')).toBe('false');
		expect(input().getAttribute('aria-activedescendant')).toBe(get('a').id);
		await userEvent.keyboard('{Enter}');
		await userEvent.click(input());
		await until(created, () => {
			expect(get('a').getAttribute('aria-selected')).toBe('true');
		});
		expect(get('b').getAttribute('aria-selected')).toBe('false');
	});

	it('sets aria-controls to the dialog popup on trigger [cbx-386]', async () => {
		const created = await trigger(undefined);
		const button = get('trigger');
		const popup = get('popup');
		expect(button.getAttribute('role')).toBe('combobox');
		expect(popup.getAttribute('role')).toBe('dialog');
		expect(popup.id).not.toBe('');
		expect(button.getAttribute('aria-controls')).toBe(popup.id);
		expect(button.getAttribute('aria-expanded')).toBe('true');
		await userEvent.click(button);
		await until(created, () => {
			expect(button.getAttribute('aria-expanded')).toBe('false');
		});
		expect(button.hasAttribute('aria-controls')).toBe(false);
	});

	it('points aria-controls at a custom popup id on the trigger [cbx-387]', async () => {
		await trigger('custom-popup-id');
		expect(get('popup').id).toBe('custom-popup-id');
		expect(get('trigger').getAttribute('aria-controls')).toBe('custom-popup-id');
	});

	it('does not open on programmatic input events [cbx-406]', async () => {
		const created = await outside(['Darlinghurst', 'Sydney'], false);
		const field = input();
		field.value = 'Darlinghurst';
		field.dispatchEvent(new Event('input', { bubbles: true }));
		await settle(created);
		expect(find('list')).toBeNull();
	});

	it('opens on paste input events [cbx-407]', async () => {
		const created = await outside(['Darlinghurst', 'Sydney'], false);
		const field = input();
		field.value = 'Darlinghurst';
		field.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertFromPaste' }));
		await until(created, () => {
			expect(find('list')).not.toBeNull();
		});
	});

	it('sets the id on the input when it is outside the popup [cbx-408]', async () => {
		const created = TestBed.createComponent(OutsideHost);
		fixture = created;
		created.componentInstance.rootId.set('test-id');
		await settle(created);
		await until(created, () => {
			expect(input().id).toBe('test-id');
		});
	});
});
