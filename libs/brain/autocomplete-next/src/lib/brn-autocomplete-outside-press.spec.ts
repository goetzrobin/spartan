import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { type BrnPopoverChangeDetails, BrnPopoverImports } from '@spartan-ng/brain/popover-next';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { BrnAutocompleteImports } from '../index';
import {
	cancelTouch,
	clickOfTouch,
	fire,
	moveTouch,
	pressMouse,
	reasons,
	startTouch,
	touchBeforeClick,
} from './brn-autocomplete-press-testing.test';
import { find, get, settle, until } from './brn-autocomplete-testing.test';

@Component({
	imports: [BrnAutocompleteImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnAutocomplete [open]="open()" [outsidePress]="outsidePress()" (openChangeDetails)="changed($event)">
			<input brnAutocompleteInput />
			<div brnAutocompletePopup *brnAutocompletePortal data-testid="popup">
				<div brnAutocompleteList><div brnAutocompleteItem value="item">Item</div></div>
			</div>
		</div>
		<div data-testid="outside">Outside</div>
	`,
})
class PressHost {
	public readonly open = signal(true);
	public readonly outsidePress = signal<'intentional' | undefined>(undefined);
	public readonly changes: BrnPopoverChangeDetails[] = [];

	protected changed(details: BrnPopoverChangeDetails): void {
		this.changes.push(details);
		this.open.set(details.open);
	}
}

@Component({
	imports: [BrnAutocompleteImports, BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover [open]="outer()" (openChangeDetails)="outerChanges.push($event)">
			<button brnPopoverTrigger>Popover</button>
			<div brnPopoverPopup *brnPopoverPortal data-testid="outer">
				<p data-testid="beside">Beside the autocomplete</p>
				<div brnAutocomplete [open]="inner()" (openChangeDetails)="changed($event)">
					<input brnAutocompleteInput />
					<div brnAutocompletePopup *brnAutocompletePortal data-testid="popup">
						<div brnAutocompleteList><div brnAutocompleteItem value="item">Item</div></div>
					</div>
				</div>
			</div>
		</div>
	`,
})
class NestedHost {
	public readonly outer = signal(false);
	public readonly inner = signal(false);
	public readonly outerChanges: BrnPopoverChangeDetails[] = [];
	public readonly changes: BrnPopoverChangeDetails[] = [];

	protected changed(details: BrnPopoverChangeDetails): void {
		this.changes.push(details);
		this.inner.set(details.open);
	}
}

const CLOSED_BY_PRESS = [{ open: false, reason: 'outside-press' }];

function shown(id = 'popup'): boolean {
	return find(id)?.hasAttribute('data-open') ?? false;
}

describe('the outside press of an autocomplete', () => {
	let fixture: ComponentFixture<PressHost>;
	let host: PressHost;

	beforeEach(async () => {
		fixture = TestBed.createComponent(PressHost);
		host = fixture.componentInstance;
		await until(fixture, () => {
			expect(shown()).toBe(true);
		});
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it.each(['mouse', 'pen'] as const)('closes on the outside %s press, before its click', (pointerType) => {
		pressMouse(get('outside'), pointerType);
		expect(reasons(host.changes)).toEqual(CLOSED_BY_PRESS);
	});

	it.each([
		{ name: 'scrolls', distance: 12 },
		{ name: 'is canceled', distance: 0 },
	])('stays open when an outside touch $name, then dismisses on a fresh tap', async ({ distance }) => {
		const outside = get('outside');
		fire(outside, 'pointerdown', { pointerType: 'touch', button: 0 });
		startTouch(outside);
		moveTouch(outside, distance);
		cancelTouch(outside, distance);
		await settle(fixture);
		expect(host.changes).toEqual([]);
		expect(shown()).toBe(true);
		touchBeforeClick(outside);
		clickOfTouch(outside);
		expect(reasons(host.changes)).toEqual(CLOSED_BY_PRESS);
	});

	it("closes on the click of an outside mouse press, and not on the press, with outsidePress 'intentional'", async () => {
		host.outsidePress.set('intentional');
		await settle(fixture);
		pressMouse(get('outside'));
		expect(host.changes).toEqual([]);
		fire(get('outside'), 'pointerup', { pointerType: 'mouse' });
		fire(get('outside'), 'mouseup');
		fire(get('outside'), 'click', { detail: 1 });
		expect(reasons(host.changes)).toEqual(CLOSED_BY_PRESS);
	});
});

describe('an autocomplete open inside an open popover', () => {
	let fixture: ComponentFixture<NestedHost>;
	let host: NestedHost;

	beforeEach(async () => {
		fixture = TestBed.createComponent(NestedHost);
		host = fixture.componentInstance;
		host.outer.set(true);
		await until(fixture, () => {
			expect(shown('outer')).toBe(true);
		});
		host.inner.set(true);
		await until(fixture, () => {
			expect(shown()).toBe(true);
		});
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('closes on a press inside the popover but outside the autocomplete, and the click after it leaves the popover open', async () => {
		pressMouse(get('beside'));
		expect(reasons(host.changes)).toEqual(CLOSED_BY_PRESS);
		await until(fixture, () => {
			expect(shown()).toBe(false);
		});
		fire(get('beside'), 'pointerup', { pointerType: 'mouse' });
		fire(get('beside'), 'mouseup');
		fire(get('beside'), 'click', { detail: 1 });
		await settle(fixture);
		expect(reasons(host.changes)).toEqual(CLOSED_BY_PRESS);
		expect(host.outerChanges).toEqual([]);
		expect(shown('outer')).toBe(true);
	});
});
