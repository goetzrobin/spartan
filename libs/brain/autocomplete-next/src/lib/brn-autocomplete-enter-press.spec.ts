import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnFormControlChangeDetails } from '@spartan-ng/brain/form-control-next';
import type { BrnPopoverChangeDetails } from '@spartan-ng/brain/popover-next';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnAutocompleteImports } from '../index';
import { get, input, settle, until } from './brn-autocomplete-testing.test';

@Component({
	imports: [BrnAutocompleteImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnAutocomplete
			(openChangeDetails)="openChanges.push($event)"
			(valueChangeDetails)="valueChanges.push($event)"
		>
			<input brnAutocompleteInput data-testid="input" />
			<div brnAutocompletePopup *brnAutocompletePortal>
				<div brnAutocompleteList data-testid="list">
					@for (item of items; track item) {
						<div brnAutocompleteItem [value]="item" (click)="clicks.push(item)">{{ item }}</div>
					}
				</div>
			</div>
		</div>
	`,
})
class EnterHost {
	public readonly items = ['apple', 'banana'];
	public readonly clicks: string[] = [];
	public readonly openChanges: BrnPopoverChangeDetails[] = [];
	public readonly valueChanges: BrnFormControlChangeDetails<unknown>[] = [];
}

describe('BrnAutocomplete Enter on a highlighted item', () => {
	let fixture: ComponentFixture<EnterHost>;

	async function highlighted(): Promise<EnterHost> {
		fixture = TestBed.createComponent(EnterHost);
		await settle(fixture);
		await userEvent.click(input());
		await userEvent.keyboard('{ArrowDown}');
		await until(fixture, () => {
			expect(document.querySelector('[role="listbox"]')).not.toBeNull();
		});
		await userEvent.keyboard('{ArrowDown}');
		await until(fixture, () => {
			expect(document.querySelector('[role="option"][data-highlighted]')?.textContent.trim()).toBe('apple');
		});
		fixture.componentInstance.openChanges.length = 0;
		fixture.componentInstance.valueChanges.length = 0;
		return fixture.componentInstance;
	}

	function expectClosedByTheItem(host: EnterHost): void {
		expect(host.clicks).toEqual(['apple']);
		expect(host.openChanges).toHaveLength(1);
		expect(host.openChanges[0]?.open).toBe(false);
		expect(host.openChanges[0]?.reason).toBe('item-press');
		expect(host.openChanges[0]?.event instanceof KeyboardEvent).toBe(true);
		expect(host.valueChanges.map((change) => change.value)).toEqual(['apple']);
		expect(host.valueChanges[0]?.reason).toBe('item-press');
		expect(host.valueChanges[0]?.event instanceof KeyboardEvent).toBe(true);
	}

	afterEach(() => {
		fixture.destroy();
	});

	it('clicks the highlighted item on Enter in the input, and the item closes the popup', async () => {
		const host = await highlighted();
		await userEvent.keyboard('{Enter}');
		await until(fixture, () => {
			expect(input().getAttribute('aria-expanded')).toBe('false');
		});
		expectClosedByTheItem(host);
	});

	it('clicks the highlighted item on Enter in the list, and the item closes the popup', async () => {
		const host = await highlighted();
		get('list').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
		await until(fixture, () => {
			expect(input().getAttribute('aria-expanded')).toBe('false');
		});
		expectClosedByTheItem(host);
	});
});
