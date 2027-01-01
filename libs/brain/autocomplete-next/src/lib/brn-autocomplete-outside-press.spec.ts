import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnPopoverChangeDetails } from '@spartan-ng/brain/popover-next';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnAutocompleteImports } from '../index';
import { find, get, settle, until } from './brn-autocomplete-testing.test';

@Component({
	imports: [BrnAutocompleteImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnAutocomplete [openOnInputClick]="true" (openChangeDetails)="changes.push($event)">
			<input brnAutocompleteInput data-testid="input" />
			<div brnAutocompletePopup *brnAutocompletePortal data-testid="popup">
				<div brnAutocompleteList><div brnAutocompleteItem value="item">Item</div></div>
			</div>
		</div>
		<div data-testid="outside" style="margin-top: 200px">Outside</div>
	`,
})
class OutsidePressHost {
	public readonly changes: BrnPopoverChangeDetails[] = [];
}

function fire(target: Element, type: string, init: PointerEventInit = {}): void {
	const options = { bubbles: true, cancelable: true, composed: true, ...init };
	target.dispatchEvent(type.startsWith('pointer') ? new PointerEvent(type, options) : new MouseEvent(type, options));
}

function touch(target: Element, type: string, clientX: number, active: boolean): void {
	const point = new Touch({ identifier: 1, target, clientX, clientY: 0 });
	target.dispatchEvent(
		new TouchEvent(type, {
			bubbles: true,
			cancelable: true,
			composed: true,
			touches: active ? [point] : [],
			changedTouches: [point],
		}),
	);
}

describe('an outside press on an open autocomplete, as Base UI dismisses it (root/AriaCombobox.tsx:1402-1410)', () => {
	let fixture: ComponentFixture<OutsidePressHost>;
	let host: OutsidePressHost;

	beforeEach(async () => {
		fixture = TestBed.createComponent(OutsidePressHost);
		host = fixture.componentInstance;
		await settle(fixture);
		await userEvent.click(get('input'));
		await until(fixture, () => {
			expect(find('popup')?.hasAttribute('data-open')).toBe(true);
		});
		await settle(fixture);
		host.changes.splice(0);
	});

	afterEach(() => {
		fixture.destroy();
	});

	const reasons = () => host.changes.map(({ open, reason }) => ({ open, reason }));

	it.each(['mouse', 'pen'])('closes on the outside %s press, before its click', (pointerType) => {
		const outside = get('outside');
		fire(outside, 'pointerdown', { pointerType, button: 0 });
		fire(outside, 'mousedown', { button: 0 });

		expect(reasons()).toEqual([{ open: false, reason: 'outside-press' }]);
	});

	it('stays open while an outside touch scrolls, then closes on a fresh tap', async () => {
		const outside = get('outside');
		fire(outside, 'pointerdown', { pointerType: 'touch', button: 0 });
		touch(outside, 'touchstart', 0, true);
		touch(outside, 'touchmove', 12, true);
		fire(outside, 'pointercancel', { pointerType: 'touch' });
		touch(outside, 'touchcancel', 12, false);
		await settle(fixture);
		expect(host.changes).toEqual([]);

		fire(outside, 'pointerdown', { pointerType: 'touch', button: 0 });
		touch(outside, 'touchstart', 0, true);
		fire(outside, 'pointerup', { pointerType: 'touch' });
		touch(outside, 'touchend', 0, false);
		fire(outside, 'mousedown');
		fire(outside, 'mouseup');
		outside.dispatchEvent(
			new PointerEvent('click', { bubbles: true, cancelable: true, composed: true, pointerType: 'touch', detail: 1 }),
		);

		expect(reasons()).toEqual([{ open: false, reason: 'outside-press' }]);
	});
});
