import { ChangeDetectionStrategy, Component, type ElementRef, signal, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnPopoverImports } from '../index';
import { BrnPopover } from './brn-popover';
import type { BrnPopoverChangeDetails } from './brn-popover-api';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover [modal]="false" (openChangeDetails)="changed($event)">
			<input brnPopoverTrigger data-testid="trigger" />
			<button #clear data-testid="clear">Clear</button>
			<div brnPopoverPopup *brnPopoverPortal data-testid="popup">
				<button data-testid="item">Item</button>
			</div>
		</div>
		<button data-testid="after">After</button>
	`,
})
class InsideHost {
	public readonly popover = viewChild.required(BrnPopover);
	public readonly clear = viewChild.required<ElementRef<HTMLElement>>('clear');
	public readonly reasons = signal<readonly string[]>([]);

	protected changed(details: BrnPopoverChangeDetails): void {
		this.reasons.update((reasons) => [...reasons, `${details.open ? 'open' : 'close'}:${details.reason}`]);
	}
}

function get(id: string): HTMLElement {
	const element = document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

const isOpen = () => document.querySelector('[data-testid="popup"]') !== null;

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

async function click(fixture: ComponentFixture<unknown>, element: HTMLElement): Promise<void> {
	element.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse', button: 0 }));
	element.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0 }));
	element.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerType: 'mouse', button: 0 }));
	element.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, button: 0 }));
	element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 }));
	await settle(fixture);
}

describe.each(brnChangeDetectionModes)('BrnPopover parts.registerInside (%s)', (_mode, providers) => {
	let fixture: ComponentFixture<InsideHost>;
	let host: InsideHost;

	beforeEach(async () => {
		TestBed.configureTestingModule({ providers });
		fixture = TestBed.createComponent(InsideHost);
		host = fixture.componentInstance;
		await settle(fixture);
		await click(fixture, get('trigger'));
		expect(isOpen()).toBe(true);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('closes on a press on an element outside the popup that was never registered', async () => {
		await click(fixture, get('clear'));
		expect(isOpen()).toBe(false);
		expect(host.reasons().at(-1)).toBe('close:outside-press');
	});

	it('stays open on a press on an element registered as inside', async () => {
		host.popover().parts.registerInside(host.clear().nativeElement);
		await click(fixture, get('clear'));
		expect(isOpen()).toBe(true);
		expect(host.reasons()).toEqual(['open:trigger-press']);
	});

	it('stays open when focus moves from the popup to an element registered as inside, and closes when it moves on', async () => {
		host.popover().parts.registerInside(host.clear().nativeElement);
		get('item').focus();
		await settle(fixture);
		get('clear').focus();
		await settle(fixture);
		expect(isOpen()).toBe(true);
		get('after').focus();
		await settle(fixture);
		expect(isOpen()).toBe(false);
		expect(host.reasons().at(-1)).toBe('close:focus-out');
	});

	it('never takes an inside element as a trigger: it is not a trigger element and a press on it does not toggle', async () => {
		host.popover().parts.registerInside(host.clear().nativeElement);
		expect(host.popover().parts.triggerElements()).toEqual([get('trigger')]);
		await click(fixture, get('clear'));
		await click(fixture, get('clear'));
		expect(isOpen()).toBe(true);
		expect(host.reasons()).toEqual(['open:trigger-press']);
	});

	it('counts the element as outside again once its registration is undone', async () => {
		const unregister = host.popover().parts.registerInside(host.clear().nativeElement);
		unregister();
		await click(fixture, get('clear'));
		expect(isOpen()).toBe(false);
		expect(host.reasons().at(-1)).toBe('close:outside-press');
	});
});
