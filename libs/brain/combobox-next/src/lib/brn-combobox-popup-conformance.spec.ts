import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnPopoverChangeDetails } from '@spartan-ng/brain/popover-next';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { clickOfTouch, reasons, touchBeforeClick } from './brn-combobox-press-testing.test';
import { find, get, settle, until } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox [open]="open()" (openChangeDetails)="changes.push($event)">
			<input brnComboboxInput data-testid="trigger" />
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList [id]="listId()" data-testid="popup"><div brnComboboxItem value="item">Item</div></div>
			</div>
		</div>
	`,
})
class PopupHost {
	public readonly open = signal<boolean | undefined>(undefined);
	public readonly listId = signal<string | undefined>(undefined);
	public readonly changes: BrnPopoverChangeDetails[] = [];
}

describe('ComboboxRoot.test.tsx › popupConformanceTests on the rewrite', () => {
	let fixture: ComponentFixture<PopupHost>;
	let host: PopupHost;

	beforeEach(() => {
		fixture = TestBed.createComponent(PopupHost);
		host = fixture.componentInstance;
	});

	afterEach(() => {
		fixture.destroy();
	});

	async function setOpen(open: boolean): Promise<void> {
		host.open.set(open);
		await settle(fixture);
	}

	it('opens the popup with the open input [cbx-750]', async () => {
		await setOpen(false);
		expect(find('popup')).toBeNull();
		await setOpen(true);
		expect(find('popup')).not.toBeNull();
	});

	it('opens on a tap on the trigger [cbx-860]', async () => {
		await settle(fixture);
		touchBeforeClick(get('trigger'));
		clickOfTouch(get('trigger'));
		await until(fixture, () => {
			expect(find('popup')?.checkVisibility()).toBe(true);
		});
		expect(reasons(host.changes).at(-1)).toEqual({ open: true, reason: 'input-press' });
	});

	it('has the listbox role on the popup [cbx-769]', async () => {
		await setOpen(true);
		expect(get('popup').getAttribute('role')).toBe('listbox');
	});

	it('has the aria-controls attribute on the trigger [cbx-770]', async () => {
		await setOpen(true);
		expect(get('popup').id).not.toBe('');
		expect(get('trigger').getAttribute('aria-controls')).toBe(get('popup').id);
	});

	it('opens on trigger click and sets aria-expanded on the trigger [cbx-771]', async () => {
		await settle(fixture);
		expect(find('popup')).toBeNull();
		expect(get('trigger').getAttribute('aria-expanded')).toBe('false');
		await userEvent.click(get('trigger'));
		await until(fixture, () => {
			expect(find('popup')?.getAttribute('role')).toBe('listbox');
		});
		expect(get('trigger').getAttribute('aria-expanded')).toBe('true');
	});

	it('has the aria-haspopup attribute on the trigger [cbx-772]', async () => {
		await setOpen(false);
		expect(get('trigger').getAttribute('aria-haspopup')).toBe('listbox');
		await setOpen(true);
		expect(get('trigger').getAttribute('aria-haspopup')).toBe('listbox');
	});

	it('allows a custom id input [cbx-773]', async () => {
		host.listId.set('TestId');
		await setOpen(true);
		expect(get('popup').id).toBe('TestId');
		expect(get('trigger').getAttribute('aria-controls')).toBe('TestId');
	});

	it('follows a changed id of the list, and names its own again without one', async () => {
		await setOpen(true);
		const generated = get('popup').id;
		for (const id of ['first', 'second', '', undefined]) {
			host.listId.set(id);
			await settle(fixture);
			expect(get('popup').id).toBe(id || generated);
			expect(get('trigger').getAttribute('aria-controls')).toBe(id || generated);
		}
	});

	it('removes the popup when there is no exit animation defined [cbx-781]', async () => {
		await setOpen(true);
		expect(find('popup')).not.toBeNull();
		host.open.set(false);
		await until(fixture, () => {
			expect(find('popup')).toBeNull();
		});
	});
});
