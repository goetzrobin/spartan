import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnAutocompleteImports } from '../index';
import { provideBrnAutocompleteConfig } from './brn-autocomplete-config';
import { get, input, settle, visibleOptions } from './brn-autocomplete-testing.test';

const OPENS = 'ArrowDown';
const HIGHLIGHTS_THE_FIRST = 'ArrowDown';
const ITEMS = Array.from({ length: 25 }, (_, index) => `item ${index}`);

@Component({
	imports: [BrnAutocompleteImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnAutocomplete [skipDisabledItems]="skip()" [jumpKeys]="jump()" [readOnly]="readOnly()">
			<input brnAutocompleteInput data-testid="input" />
			<div brnAutocompletePopup *brnAutocompletePortal>
				<div brnAutocompleteList>
					@for (item of items; track item) {
						<div brnAutocompleteItem [value]="item" [disabled]="disabled().includes(item)">{{ item }}</div>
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
		await press(OPENS, HIGHLIGHTS_THE_FIRST);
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

	it('leaves the highlight where it is with End and the page keys, without jumpKeys', async () => {
		await open();
		await press('PageDown');
		expect(highlighted()).toBe('item 0');
		await press('End');
		expect(highlighted()).toBe('item 0');
	});

	it('moves the caret with Home and End in an open list without jumpKeys', async () => {
		await open();
		await userEvent.keyboard('item');
		await settle(fixture);
		expect(visibleOptions()).toHaveLength(ITEMS.length);
		await press('Home');
		expect(input().selectionStart).toBe(0);
		await press('End');
		expect(input().selectionStart).toBe(4);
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
		await press('End');
		expect(highlighted()).toBe('item 23');
		await press('Home');
		expect(highlighted()).toBe('item 1');
		await press('PageDown');
		expect(highlighted()).toBe('item 10');
		await press('PageUp');
		expect(highlighted()).toBe('item 1');
	});

	it('leaves Home and End to the caret while the popup is closed', async () => {
		await open((host) => host.jump.set(true));
		await press('Escape');
		await userEvent.keyboard('item');
		await press('Escape');
		expect(visibleOptions()).toHaveLength(0);
		expect(input().value).toBe('item');
		input().setSelectionRange(2, 2);
		await press('Home');
		expect(input().selectionStart).toBe(0);
		await press('End');
		expect(input().selectionStart).toBe(4);
	});

	it('jumps in a read-only autocomplete, as the arrow keys move there', async () => {
		await open((host) => host.jump.set(true));
		fixture.componentInstance.readOnly.set(true);
		await settle(fixture);
		await press('End');
		expect(highlighted()).toBe('item 24');
	});

	it('takes both from the config of the app, and the input of a root wins', async () => {
		TestBed.configureTestingModule({
			providers: [provideBrnAutocompleteConfig({ skipDisabledItems: true, jumpKeys: true })],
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
