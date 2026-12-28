import { ChangeDetectionStrategy, Component, type ElementRef, signal, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnPopoverImports } from '../index';
import { BrnPopover } from './brn-popover';
import type { BrnPopoverChangeDetails } from './brn-popover-api';
import { realTouch } from './brn-popover-dismiss-testing.test';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover [modal]="false" (openChangeDetails)="changed($event)">
			<input brnPopoverTrigger data-testid="trigger" />
			<button #clear data-testid="clear">Clear</button>
			<div #chips data-testid="chips" style="position: fixed; top: 400px; left: 20px">
				<button data-testid="remove" (mousedown)="$event.preventDefault()">Remove</button>
				<button data-testid="chip">Chip</button>
			</div>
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
	public readonly chips = viewChild.required<ElementRef<HTMLElement>>('chips');
	public readonly reasons = signal<readonly string[]>([]);

	protected changed(details: BrnPopoverChangeDetails): void {
		this.reasons.update((reasons) => [...reasons, `${details.open ? 'open' : 'close'}:${details.reason}`]);
	}
}

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover [modal]="false">
			<button brnPopoverTrigger data-testid="trigger">Outer</button>
			<div brnPopoverPopup *brnPopoverPortal data-testid="popup">
				<div brnPopover #inner="brnPopover" [modal]="false">
					<button brnPopoverTrigger data-testid="inner-trigger">Inner</button>
					<div brnPopoverPopup *brnPopoverPortal data-testid="inner"><button data-testid="item">Item</button></div>
				</div>
			</div>
		</div>
		<div data-testid="chips" style="position: fixed; top: 400px; left: 20px">
			<button data-testid="remove" (mousedown)="$event.preventDefault()">Remove</button>
		</div>
	`,
})
class NestedInsideHost {
	public readonly inner = viewChild.required<BrnPopover>('inner');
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
		host.popover().parts.registerInside(host.clear().nativeElement, 'press-and-focus');
		await click(fixture, get('clear'));
		expect(isOpen()).toBe(true);
		expect(host.reasons()).toEqual(['open:trigger-press']);
	});

	it('stays open when focus moves from the popup to an element registered as inside, and closes when it moves on', async () => {
		host.popover().parts.registerInside(host.clear().nativeElement, 'press-and-focus');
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
		host.popover().parts.registerInside(host.clear().nativeElement, 'press-and-focus');
		expect(host.popover().parts.triggerElements()).toEqual([get('trigger')]);
		await click(fixture, get('clear'));
		await click(fixture, get('clear'));
		expect(isOpen()).toBe(true);
		expect(host.reasons()).toEqual(['open:trigger-press']);
	});

	it('counts the element as outside again once its registration is undone', async () => {
		const unregister = host.popover().parts.registerInside(host.clear().nativeElement, 'press-and-focus');
		unregister();
		await click(fixture, get('clear'));
		expect(isOpen()).toBe(false);
		expect(host.reasons().at(-1)).toBe('close:outside-press');
	});

	it('keeps the popover around it open too on a press on what a nested popover registered for the press', async () => {
		fixture.destroy();
		const nested = TestBed.createComponent(NestedInsideHost);
		await settle(nested);
		await userEvent.click(get('trigger'));
		await settle(nested);
		await userEvent.click(get('inner-trigger'));
		await settle(nested);
		nested.componentInstance.inner().parts.registerInside(get('chips'), 'press');
		await userEvent.click(get('remove'));
		await settle(nested);
		expect(document.querySelector('[data-testid="inner"]')).not.toBeNull();
		expect(isOpen()).toBe(true);
		nested.destroy();
	});

	describe('registered for the press only', () => {
		let unregister: () => void;

		beforeEach(async () => {
			unregister = host.popover().parts.registerInside(host.chips().nativeElement, 'press');
			get('item').focus();
			await settle(fixture);
		});

		it('stays open on a real press on something in it, and keeps the focus', async () => {
			await userEvent.click(get('remove'));
			await settle(fixture);
			expect(isOpen()).toBe(true);
			expect(document.activeElement).toBe(get('item'));
			expect(host.reasons()).toEqual(['open:trigger-press']);
		});

		it('stays open on a real tap on something in it', async () => {
			await realTouch('touchStart', get('remove'));
			await realTouch('touchEnd', get('remove'));
			await settle(fixture);
			expect(isOpen()).toBe(true);
			expect(host.reasons()).toEqual(['open:trigger-press']);
		});

		it('closes when the focus moves to something in it', async () => {
			get('chip').focus();
			await settle(fixture);
			expect(isOpen()).toBe(false);
			expect(host.reasons().at(-1)).toBe('close:focus-out');
		});

		it('closes on a real press that moves the focus to something in it', async () => {
			await userEvent.click(get('chip'));
			await settle(fixture);
			expect(isOpen()).toBe(false);
			expect(host.reasons().at(-1)).toBe('close:focus-out');
		});

		it('stays open when the focus moves to something in it that is also in an element registered for both', async () => {
			host.popover().parts.registerInside(get('chip'), 'press-and-focus');
			get('chip').focus();
			await settle(fixture);
			expect(isOpen()).toBe(true);
		});

		it('closes on a press on it once its registration is undone', async () => {
			unregister();
			await userEvent.click(get('remove'));
			await settle(fixture);
			expect(isOpen()).toBe(false);
			expect(host.reasons().at(-1)).toBe('close:outside-press');
		});
	});
});
