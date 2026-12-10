import { ChangeDetectionStrategy, Component, NgZone, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { itemAt } from '@spartan-ng/brain/testing';
import { BrnPopoverImports } from '../index';
import { brnChangeDetectionModes } from './brn-popover-test-modes';
import { brnAimZone } from './model/brn-popover-aim';

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover>
			<button brnPopoverTrigger id="first">First</button>
			<div brnPopoverContent *brnPopoverPortal data-testid="one">One</div>
		</div>
		<div brnPopover>
			<button brnPopoverTrigger id="second">Second</button>
			<div brnPopoverContent *brnPopoverPortal>Two</div>
		</div>
		@if (hover()) {
			<div brnPopover>
				<button brnPopoverTrigger id="hover" openOnHover [delay]="0" [closeDelay]="0">Hover</button>
				<div brnPopoverContent *brnPopoverPortal data-testid="three" style="width: 120px">Three</div>
			</div>
		}
	`,
})
class CostHost {
	public readonly hover = signal(false);
}

const treeEvents = ['pointerdown', 'click', 'keydown'];

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

async function press(fixture: ComponentFixture<unknown>, id: string): Promise<void> {
	const element = document.getElementById(id);
	element?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse' }));
	element?.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
	await settle(fixture);
}

function countTreeListeners(): { added: string[]; removed: string[]; stop: () => void } {
	const added: string[] = [];
	const removed: string[] = [];
	const add = vi.spyOn(document, 'addEventListener').mockImplementation(function (this: Document, ...args) {
		if (treeEvents.includes(args[0])) added.push(args[0]);
		return EventTarget.prototype.addEventListener.apply(this, args);
	});
	const remove = vi.spyOn(document, 'removeEventListener').mockImplementation(function (this: Document, ...args) {
		if (treeEvents.includes(args[0])) removed.push(args[0]);
		return EventTarget.prototype.removeEventListener.apply(this, args);
	});
	return {
		added,
		removed,
		stop: () => {
			add.mockRestore();
			remove.mockRestore();
		},
	};
}

describe.each(brnChangeDetectionModes)('BrnPopover page-wide cost (%s)', (_mode, providers) => {
	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
	});

	it('adds the document listeners once when a popover opens and removes them when the last one closes [ng-26]', async () => {
		const fixture = TestBed.createComponent(CostHost);
		await settle(fixture);
		const listeners = countTreeListeners();
		await press(fixture, 'first');
		expect([...listeners.added].sort()).toEqual([...treeEvents].sort());
		document.querySelector<HTMLElement>('[data-testid="one"]')?.click();
		await settle(fixture);
		expect(listeners.added).toHaveLength(treeEvents.length);
		expect(listeners.removed).toEqual([]);
		await press(fixture, 'first');
		expect([...listeners.removed].sort()).toEqual([...treeEvents].sort());
		listeners.stop();
	});
});

describe('BrnPopover page-wide cost in a zone.js app', () => {
	beforeEach(() => {
		TestBed.configureTestingModule({ providers: itemAt(brnChangeDetectionModes, 0, 'brnChangeDetectionModes')[1] });
	});

	it('pointer moves over the page do not run change detection while the pointer crosses to a hover popup [ng-2]', async () => {
		const fixture = TestBed.createComponent(CostHost);
		fixture.componentInstance.hover.set(true);
		await settle(fixture);
		const trigger = document.getElementById('hover');
		trigger?.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
		await settle(fixture);
		const popup = document.querySelector<HTMLElement>('[data-testid="three"]');
		const from = trigger?.getBoundingClientRect();
		const to = popup?.getBoundingClientRect();
		expect(from !== undefined && to !== undefined).toBe(true);
		const x = (from?.left ?? 0) + 4;
		const top = from?.bottom ?? 0;
		trigger?.dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'mouse', clientX: x, clientY: top }));
		let turns = 0;
		const subscription = TestBed.inject(NgZone).onUnstable.subscribe(() => turns++);
		for (let move = 1; move <= 10; move++) {
			const y = top + ((to?.top ?? top) - top) * (move / 12);
			document.body.dispatchEvent(
				new PointerEvent('pointermove', { bubbles: true, pointerType: 'mouse', clientX: x, clientY: y }),
			);
		}
		subscription.unsubscribe();
		expect(document.querySelector('[data-testid="three"]')).not.toBeNull();
		expect(turns).toBe(0);
	});

	it('pointer moves through the safe triangle do not run change detection either [ng-2]', async () => {
		const fixture = TestBed.createComponent(CostHost);
		fixture.componentInstance.hover.set(true);
		await settle(fixture);
		const trigger = document.getElementById('hover');
		trigger?.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
		await settle(fixture);
		const popup = document.querySelector<HTMLElement>('[data-testid="three"]');
		const from = trigger?.getBoundingClientRect();
		const to = popup?.getBoundingClientRect();
		if (from === undefined || to === undefined) throw new Error('the hover popup did not open');
		const exit = { x: from.left + 4, y: from.bottom };
		trigger?.dispatchEvent(
			new PointerEvent('pointerleave', { pointerType: 'mouse', clientX: exit.x, clientY: exit.y }),
		);
		const end = { x: to.right - 2, y: to.top };
		const samples = 120;
		const points = Array.from({ length: samples }, (_, index) => ({
			x: exit.x + ((end.x - exit.x) * index) / samples,
			y: exit.y + ((end.y - exit.y) * index) / samples,
		})).filter((point) => brnAimZone(from, to, exit, point) === 'triangle');
		expect(points.length).toBeGreaterThan(1);
		let turns = 0;
		const subscription = TestBed.inject(NgZone).onUnstable.subscribe(() => turns++);
		for (const point of points) {
			document.body.dispatchEvent(
				new PointerEvent('pointermove', { bubbles: true, pointerType: 'mouse', clientX: point.x, clientY: point.y }),
			);
		}
		subscription.unsubscribe();
		expect(document.querySelector('[data-testid="three"]')).not.toBeNull();
		expect(turns).toBe(0);
	});
});
