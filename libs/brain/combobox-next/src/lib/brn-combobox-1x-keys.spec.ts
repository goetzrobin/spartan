import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { provideBrnComboboxConfig } from './brn-combobox-config';
import { get, input, settle, visibleOptions } from './brn-combobox-testing.test';

const ITEMS = Array.from({ length: 25 }, (_, index) => `item ${index}`);

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox [skipDisabledItems]="skip()" [jumpKeys]="jump()" [readOnly]="readOnly()" [defaultValue]="value()">
			<input brnComboboxInput data-testid="input" />
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList>
					@for (item of items; track item) {
						<div brnComboboxItem [value]="item" [disabled]="disabled().includes(item)">{{ item }}</div>
					}
				</div>
			</div>
		</div>
	`,
})
class KeysHost {
	public readonly items = ITEMS;
	public readonly skip = signal<boolean | undefined>(undefined);
	public readonly jump = signal<boolean | undefined>(undefined);
	public readonly readOnly = signal(false);
	public readonly value = signal<string | null>(null);
	public readonly disabled = signal<readonly string[]>([]);
}

describe('the two inputs that bring the list keys of 1.x back', () => {
	let fixture: ComponentFixture<KeysHost>;

	afterEach(() => {
		fixture.destroy();
	});

	async function open(setup: (host: KeysHost) => void = () => undefined): Promise<void> {
		fixture = TestBed.createComponent(KeysHost);
		setup(fixture.componentInstance);
		await settle(fixture);
		get('input').focus();
		await press('ArrowDown');
	}

	async function press(...keys: readonly string[]): Promise<void> {
		for (const key of keys) await userEvent.keyboard(`{${key}}`);
		await settle(fixture);
	}

	function highlighted(): string | null {
		return (
			visibleOptions()
				.find((item) => item.hasAttribute('data-highlighted'))
				?.textContent.trim() ?? null
		);
	}

	it('stops on a disabled item without skipDisabledItems, and skips it with it, in both directions', async () => {
		await open((host) => host.disabled.set(['item 1', 'item 2']));
		await press('ArrowDown');
		expect(highlighted()).toBe('item 1');
		fixture.componentInstance.skip.set(true);
		await press('ArrowUp', 'ArrowDown');
		expect(highlighted()).toBe('item 3');
		await press('ArrowUp');
		expect(highlighted()).toBe('item 0');
	});

	it('moves the caret and not the highlight without jumpKeys', async () => {
		await open((host) => host.value.set('item 12'));
		const seen: (string | number | null)[] = [];
		for (const key of ['Home', 'End', 'PageUp', 'PageDown']) {
			await press(key);
			seen.push(input().selectionStart, highlighted());
		}
		expect(seen).toEqual([0, 'item 12', 7, 'item 12', 7, 'item 12', 7, 'item 12']);
	});

	it('moves the highlight with Home, End and the page keys with jumpKeys', async () => {
		await open((host) => host.jump.set(true));
		const seen: (string | null)[] = [];
		for (const key of ['PageDown', 'PageDown', 'PageDown', 'PageUp', 'Home', 'End', 'PageUp', 'PageUp', 'PageUp']) {
			await press(key);
			seen.push(highlighted());
		}
		expect(seen).toEqual([10, 20, 24, 14, 0, 24, 14, 4, 0].map((index) => `item ${index}`));
	});

	it('jumps to the nearest enabled item with both inputs', async () => {
		await open((host) => {
			host.jump.set(true);
			host.skip.set(true);
			host.disabled.set(['item 0', 'item 11', 'item 24']);
		});
		const seen: (string | null)[] = [];
		for (const key of ['End', 'Home', 'PageDown', 'PageUp']) {
			await press(key);
			seen.push(highlighted());
		}
		expect(seen).toEqual(['item 23', 'item 1', 'item 10', 'item 1']);
	});

	it('leaves Home and End to the caret while the popup is closed', async () => {
		await open((host) => {
			host.jump.set(true);
			host.value.set('item 12');
		});
		await press('Escape');
		expect(visibleOptions()).toEqual([]);
		input().setSelectionRange(2, 2);
		await press('End');
		expect(input().selectionStart).toBe(7);
		await press('Home');
		expect(input().selectionStart).toBe(0);
		expect(visibleOptions()).toEqual([]);
	});

	it('leaves Shift with End to the text while the popup is open', async () => {
		await open((host) => {
			host.jump.set(true);
			host.value.set('item 12');
		});
		input().setSelectionRange(2, 2);
		await userEvent.keyboard('{Shift>}{End}{/Shift}');
		await settle(fixture);
		expect([input().selectionStart, input().selectionEnd]).toEqual([2, 7]);
		expect(highlighted()).toBe('item 12');
	});

	it('jumps in a read-only combobox, as the arrow keys move there', async () => {
		await open((host) => host.jump.set(true));
		fixture.componentInstance.readOnly.set(true);
		await settle(fixture);
		await press('End');
		expect(highlighted()).toBe('item 24');
	});

	it('takes both from the config of the app, and the input of a root wins', async () => {
		TestBed.configureTestingModule({
			providers: [provideBrnComboboxConfig({ skipDisabledItems: true, jumpKeys: true })],
		});
		await open((host) => host.disabled.set(['item 1']));
		await press('ArrowDown');
		expect(highlighted()).toBe('item 2');
		await press('End');
		expect(highlighted()).toBe('item 24');
		fixture.componentInstance.jump.set(false);
		await press('Home');
		expect(highlighted()).toBe('item 24');
	});
});
