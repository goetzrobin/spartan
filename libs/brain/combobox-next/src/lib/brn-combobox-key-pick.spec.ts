import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnFormControlChangeDetails } from '@spartan-ng/brain/form-control-next';
import type { BrnPopoverChangeDetails } from '@spartan-ng/brain/popover-next';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { get, input, settle, until } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox (openChangeDetails)="openChanges.push($event)" (valueChangeDetails)="valueChanges.push($event)">
			<input brnComboboxInput data-testid="input" />
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList data-testid="list">
					@for (item of items; track item) {
						<div brnComboboxItem [value]="item" (click)="clicks.push(item)">{{ item }}</div>
					}
				</div>
			</div>
		</div>
	`,
})
class KeyPickHost {
	public readonly items = ['apple', 'banana'];
	public readonly clicks: string[] = [];
	public readonly openChanges: BrnPopoverChangeDetails[] = [];
	public readonly valueChanges: BrnFormControlChangeDetails<unknown>[] = [];
}

describe('BrnCombobox keyboard pick of the highlighted item', () => {
	let fixture: ComponentFixture<KeyPickHost>;

	async function highlighted(): Promise<KeyPickHost> {
		fixture = TestBed.createComponent(KeyPickHost);
		await settle(fixture);
		await userEvent.click(input());
		await userEvent.keyboard('{ArrowDown}');
		await until(fixture, () => {
			expect(document.querySelector('[role="option"][data-highlighted]')?.textContent.trim()).toBe('apple');
		});
		fixture.componentInstance.openChanges.length = 0;
		return fixture.componentInstance;
	}

	function expectPickedByKey(host: KeyPickHost): void {
		expect(host.clicks).toEqual(['apple']);
		expect(host.valueChanges.map((change) => [change.value, change.reason])).toEqual([['apple', 'item-press']]);
		expect(host.valueChanges[0]?.event instanceof KeyboardEvent).toBe(true);
		expect(host.openChanges.map((change) => [change.open, change.reason])).toEqual([[false, 'item-press']]);
		expect(host.openChanges[0]?.event instanceof KeyboardEvent).toBe(true);
	}

	afterEach(() => {
		fixture.destroy();
	});

	it('clicks the highlighted item on Enter in the input, and the pick carries the key event', async () => {
		const host = await highlighted();
		await userEvent.keyboard('{Enter}');
		await until(fixture, () => {
			expect(input().getAttribute('aria-expanded')).toBe('false');
		});
		expectPickedByKey(host);
	});

	it('clicks the highlighted item on Enter in the list, and the pick carries the key event', async () => {
		const host = await highlighted();
		get('list').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
		await until(fixture, () => {
			expect(input().getAttribute('aria-expanded')).toBe('false');
		});
		expectPickedByKey(host);
	});

	it('clicks the highlighted item on Space with an empty input, through the same pick as Enter', async () => {
		const host = await highlighted();
		await userEvent.keyboard(' ');
		await until(fixture, () => {
			expect(input().getAttribute('aria-expanded')).toBe('false');
		});
		expectPickedByKey(host);
	});

	it('gives a pointer press of an item its own mouse event', async () => {
		const host = await highlighted();
		await userEvent.click(get('list').querySelectorAll<HTMLElement>('[role="option"]')[1] as HTMLElement);
		await until(fixture, () => {
			expect(input().getAttribute('aria-expanded')).toBe('false');
		});
		expect(host.valueChanges[0]?.event instanceof MouseEvent).toBe(true);
		expect(host.openChanges[0]?.event instanceof MouseEvent).toBe(true);
	});
});
