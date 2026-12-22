import { ChangeDetectionStrategy, Component, input, inputBinding, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { brnTouchEvent } from '@spartan-ng/brain/testing';
import { type BrnPopoverContainer, BrnPopoverImports } from '../index';
import type { BrnPopoverChangeDetails } from './brn-popover-api';
import {
	clickMouse,
	find,
	fire,
	get,
	moveTouch,
	reasons,
	settle,
	startTouch,
	until,
} from './brn-popover-dismiss-testing.test';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="opener" (pointerdown)="open.set(true)">Opener</button>
		<div brnPopover [modal]="false" [open]="open()" (openChangeDetails)="changed($event)">
			<button brnPopoverTrigger data-testid="trigger">Toggle</button>
			<div brnPopoverPopup *brnPopoverPortal data-testid="popup">Popup</div>
		</div>
		<div data-testid="outside">Outside</div>
	`,
})
class ControlledHost {
	public readonly open = signal(false);
	public readonly changes: BrnPopoverChangeDetails[] = [];

	protected changed(details: BrnPopoverChangeDetails): void {
		this.changes.push(details);
		this.open.set(details.open);
	}
}

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover [modal]="false" (openChangeDetails)="changes.push($event)">
			<button brnPopoverTrigger data-testid="trigger">Toggle</button>
			<div brnPopoverPopup *brnPopoverPortal="let ctx; container: container()" data-testid="popup">Popup</div>
		</div>
		<div data-testid="outside">Outside</div>
	`,
})
class ShadowHost {
	public readonly container = input.required<BrnPopoverContainer>();
	public readonly changes: BrnPopoverChangeDetails[] = [];
}

describe.each(brnChangeDetectionModes)('BrnPopover popup dismiss conformance, reopening (%s)', (_mode, providers) => {
	let fixture: ComponentFixture<ControlledHost>;
	let host: ControlledHost;

	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
		fixture = TestBed.createComponent(ControlledHost);
		host = fixture.componentInstance;
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('stays open on the rest of the press that opened it [dismiss-conformance-23]', async () => {
		await settle(fixture);
		const opener = get('opener');
		fire(opener, 'pointerdown', { pointerType: 'mouse', button: 0 });
		await until(fixture, () => find('popup') !== null);

		fire(opener, 'mousedown');
		fire(opener, 'mouseup');
		fire(opener, 'click', { detail: 1 });
		expect(host.changes).toEqual([]);

		clickMouse(get('outside'));
		expect(reasons(host.changes)).toEqual([{ open: false, reason: 'outside-press' }]);
	});

	it.each([6, 12])(
		'ignores a touch that began before the popup reopened and moves %s px [dismiss-conformance-31]',
		async (distance) => {
			host.open.set(true);
			await until(fixture, () => find('popup') !== null);
			const outside = get('outside');
			startTouch(outside);
			host.open.set(false);
			await until(fixture, () => find('popup') === null);
			host.open.set(true);
			await until(fixture, () => find('popup') !== null);

			const moved = moveTouch(outside, distance);
			outside.dispatchEvent(brnTouchEvent('touchend', { bubbles: true, touches: [], changedTouches: [moved] }));
			expect(host.changes).toEqual([]);

			startTouch(outside);
			moveTouch(outside, 12);
			expect(reasons(host.changes)).toEqual([{ open: false, reason: 'outside-press' }]);
		},
	);
});

describe.each(brnChangeDetectionModes)('BrnPopover popup dismiss conformance, shadow root (%s)', (_mode, providers) => {
	let shadowHost: HTMLElement;
	let shadowRoot: ShadowRoot;
	let fixture: ComponentFixture<ShadowHost>;

	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
		shadowHost = document.body.appendChild(document.createElement('div'));
		shadowRoot = shadowHost.attachShadow({ mode: 'open' });
		fixture = TestBed.createComponent(ShadowHost, { bindings: [inputBinding('container', () => shadowRoot)] });
		shadowRoot.appendChild(fixture.nativeElement);
	});

	afterEach(() => {
		fixture.destroy();
		shadowHost.remove();
	});

	const inShadow = (id: string) => shadowRoot.querySelector<HTMLElement>(`[data-testid="${id}"]`);

	it.each([
		{ name: 'another element in the same shadow root', target: () => inShadow('outside') },
		{ name: 'the page outside the shadow root', target: () => document.body },
	])('closes on a press on $name when rendered in a shadow root [dismiss-conformance-12]', async ({ target }) => {
		await settle(fixture);
		const trigger = inShadow('trigger');
		if (trigger === null) throw new Error('no trigger in the shadow root');
		clickMouse(trigger);
		await until(fixture, () => inShadow('popup') !== null);
		const host = fixture.componentInstance;
		host.changes.splice(0);
		const pressed = target();
		if (pressed === null) throw new Error('no press target');

		clickMouse(pressed);

		expect(reasons(host.changes)).toEqual([{ open: false, reason: 'outside-press' }]);
		expect(host.changes[0]?.triggerId).toBe(trigger.id);
	});
});
