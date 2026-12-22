import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { BrnPopoverChangeDetails } from '@spartan-ng/brain/popover-next';
import { userEvent } from 'vitest/browser';
import { BrnMenu, BrnMenuImports } from '../index';
import { centre, find, get, pointer, settle, until } from './brn-menu-testing.test';

const PATIENT_CLICK_THRESHOLD = 500;

function enterWithMouse(element: Element): void {
	pointer('pointerenter', element, centre(element), document.body);
	pointer('pointermove', element);
}

function leaveWithMouse(element: Element, to: Element = document.body): void {
	pointer('pointerleave', element, { x: 0, y: 0 }, to);
}

function click(element: Element): void {
	element.dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'mouse', bubbles: true, button: 0 }));
	element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 }));
}

function backdrop(): Element | null {
	return document.querySelector('[data-brn-popover-backdrop]');
}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnMenu
			[modal]="modal()"
			[defaultOpen]="defaultOpen()"
			(openChangeDetails)="changes.set(changes().concat($event))"
		>
			<button
				brnMenuTrigger
				data-testid="trigger"
				[openOnHover]="openOnHover()"
				[delay]="delay()"
				[closeDelay]="closeDelay()"
			>
				Toggle
			</button>
			<div brnMenuPopup *brnMenuPortal data-testid="menu">
				<div brnMenuItem data-testid="item-1">Item 1</div>
				<div brnMenuItem data-testid="item-2">Item 2</div>
				<ng-container brnSubmenu>
					<div brnSubmenuTrigger data-testid="submenu-trigger" [delay]="0" [closeDelay]="submenuCloseDelay()">
						Item 4
					</div>
					<div brnMenuPopup *brnMenuPortal data-testid="submenu">
						<div brnMenuItem data-testid="item-4_1">Item 4.1</div>
					</div>
				</ng-container>
			</div>
		</div>
	`,
})
class HoverHost {
	public readonly menu = viewChild.required(BrnMenu);
	public readonly modal = signal<boolean | undefined>(undefined);
	public readonly defaultOpen = signal(false);
	public readonly openOnHover = signal(true);
	public readonly delay = signal(0);
	public readonly closeDelay = signal(0);
	public readonly submenuCloseDelay = signal(0);
	public readonly changes = signal<readonly BrnPopoverChangeDetails[]>([]);
}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [modal]="false" [sideOffset]="24">
			<button brnMenuTrigger data-testid="trigger" openOnHover [delay]="0">Open</button>
			<div brnMenuPopup *brnMenuPortal data-testid="popup">
				<div brnMenuItem data-testid="item">One</div>
			</div>
		</div>
	`,
})
class GapHost {}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [open]="open()" [modal]="false" (openChangeDetails)="onOpenChange($event)">
			<button brnMenuTrigger data-testid="trigger" openOnHover [delay]="0">Toggle</button>
			<div brnMenuPopup *brnMenuPortal data-testid="menu">
				<div brnMenuItem>Item</div>
			</div>
		</div>
	`,
})
class ControlledHost {
	public readonly open = signal(false);
	public readonly hover = signal<'apply' | 'cancel' | 'decline'>('apply');
	public readonly calls = signal<readonly (readonly [boolean, string])[]>([]);

	public onOpenChange(details: BrnPopoverChangeDetails): void {
		this.calls.set([...this.calls(), [details.open, details.reason]]);
		if (details.reason !== 'trigger-hover' || this.hover() === 'apply') this.open.set(details.open);
		else if (this.hover() === 'cancel') details.cancel();
	}
}

describe('BrnMenuTrigger openOnHover', () => {
	it('stays open while the pointer crosses the gap from the trigger to the popup [menu-3]', async () => {
		const fixture = TestBed.createComponent(GapHost);
		await settle(fixture);
		const trigger = get('trigger');
		enterWithMouse(trigger);
		await until(fixture, () => expect(trigger.getAttribute('aria-expanded')).toBe('true'));
		await settle(fixture);

		const triggerRect = trigger.getBoundingClientRect();
		const item = get('item');
		const itemRect = item.getBoundingClientRect();
		expect(itemRect.top - triggerRect.bottom).toBeGreaterThanOrEqual(20);
		const x = Math.min(triggerRect.right, itemRect.right) - 5;

		pointer('pointerleave', trigger, { x, y: triggerRect.bottom + 1 }, document.body);
		for (let y = triggerRect.bottom + 4; y < itemRect.top; y += 4) {
			pointer('pointermove', document.body, { x, y });
		}
		pointer('pointerenter', get('popup'), { x, y: itemRect.top + 2 }, document.body);
		pointer('pointermove', item, { x, y: itemRect.top + 2 });
		await settle(fixture);

		expect(trigger.getAttribute('aria-expanded')).toBe('true');
		expect(get('popup').checkVisibility()).toBe(true);
		fixture.destroy();
	});

	it('does not close after hovering out of a popup opened without trigger hover [menu-55]', async () => {
		const fixture = TestBed.createComponent(HoverHost);
		fixture.componentInstance.defaultOpen.set(true);
		await settle(fixture);
		await until(fixture, () => expect(find('menu')).not.toBeNull());

		const menu = get('menu');
		pointer('pointerenter', menu, centre(menu), document.body);
		pointer('pointerleave', menu, { x: 0, y: 0 }, document.body);
		await settle(fixture, 50);

		expect(find('menu')).not.toBeNull();
		fixture.destroy();
	});

	it('closes after hovering out of a popup opened by its trigger [menu-58]', async () => {
		const fixture = TestBed.createComponent(ControlledHost);
		await settle(fixture);
		const trigger = get('trigger');
		enterWithMouse(trigger);
		await until(fixture, () => expect(find('menu')).not.toBeNull());

		const menu = get('menu');
		pointer('pointerleave', trigger, centre(menu), menu);
		pointer('pointerenter', menu, centre(menu), trigger);
		pointer('pointerleave', menu, { x: 0, y: 0 }, document.body);

		await until(fixture, () => expect(find('menu')).toBeNull());
		fixture.destroy();
	});

	it('keeps a hover-opened menu open while the pointer moves into its open submenu [menu-66]', async () => {
		const fixture = TestBed.createComponent(HoverHost);
		await settle(fixture);
		await userEvent.hover(get('trigger'));
		await until(fixture, () => expect(find('menu')).not.toBeNull());
		await userEvent.hover(get('item-1'));
		await userEvent.hover(get('submenu-trigger'));
		await until(fixture, () => expect(find('submenu')).not.toBeNull());

		await userEvent.hover(get('item-4_1'));
		await settle(fixture, 100);

		expect(find('menu')).not.toBeNull();
		expect(find('submenu')).not.toBeNull();
		fixture.destroy();
	});

	it('opens when the trigger is hovered and closes when it is no longer hovered [menu-67]', async () => {
		const fixture = TestBed.createComponent(HoverHost);
		await settle(fixture);
		const trigger = get('trigger');
		trigger.focus();

		enterWithMouse(trigger);
		await until(fixture, () => expect(find('menu')).not.toBeNull());

		leaveWithMouse(trigger);
		await until(fixture, () => expect(find('menu')).toBeNull());
		fixture.destroy();
	});

	it('cancels a pending hover open when the `close` action is called [menu-68]', async () => {
		const fixture = TestBed.createComponent(HoverHost);
		fixture.componentInstance.delay.set(100);
		await settle(fixture);

		enterWithMouse(get('trigger'));
		fixture.componentInstance.menu().api.close();
		await settle(fixture, 200);

		expect(fixture.componentInstance.changes()).toEqual([]);
		expect(find('menu')).toBeNull();
		fixture.destroy();
	});

	it('should not close when submenu is hovered after root menu is hovered [menu-72]', async () => {
		const fixture = TestBed.createComponent(HoverHost);
		await settle(fixture);
		const trigger = get('trigger');
		trigger.focus();
		await userEvent.hover(trigger);
		await until(fixture, () => expect(find('menu')).not.toBeNull());

		const menu = get('menu');
		await userEvent.hover(menu);
		await userEvent.hover(get('submenu-trigger'));
		await until(fixture, () => expect(find('submenu')).not.toBeNull());

		const submenu = get('submenu');
		pointer('pointermove', menu);
		pointer('pointerleave', menu, centre(submenu), submenu);
		await userEvent.hover(submenu);
		await settle(fixture, 100);

		expect(find('menu')).not.toBeNull();
		expect(find('submenu')).not.toBeNull();
		fixture.destroy();
	});

	it('reopens on hover after an impatient click closes via item press [menu-74]', async () => {
		const fixture = TestBed.createComponent(HoverHost);
		fixture.componentInstance.delay.set(100);
		await settle(fixture);
		const trigger = get('trigger');

		enterWithMouse(trigger);
		await until(fixture, () => expect(find('menu')).not.toBeNull());

		click(trigger);
		await settle(fixture);
		expect(find('menu')).not.toBeNull();

		get('item-1').click();
		await until(fixture, () => expect(find('menu')).toBeNull());

		enterWithMouse(trigger);
		await until(fixture, () => expect(find('menu')).not.toBeNull());
		fixture.destroy();
	});

	it('treats hover-opened menus as modal after a click [menu-75]', async () => {
		const fixture = TestBed.createComponent(HoverHost);
		await settle(fixture);
		const trigger = get('trigger');

		enterWithMouse(trigger);
		await until(fixture, () => expect(find('menu')).not.toBeNull());
		expect(backdrop()).toBeNull();

		click(trigger);
		await until(fixture, () => expect(backdrop()).not.toBeNull());
		expect(find('menu')).not.toBeNull();
		fixture.destroy();
	});

	it('should close after delay [menu-76]', async () => {
		const fixture = TestBed.createComponent(HoverHost);
		fixture.componentInstance.closeDelay.set(300);
		await settle(fixture);
		const trigger = get('trigger');

		enterWithMouse(trigger);
		await until(fixture, () => expect(find('item-1')).not.toBeNull());

		leaveWithMouse(trigger);
		await settle(fixture, 100);
		expect(find('item-1')).not.toBeNull();

		await until(fixture, () => expect(find('item-1')).toBeNull());
		fixture.destroy();
	});

	it('should not restart closeDelay on repeated mousemove over sibling items [menu-78]', async () => {
		const fixture = TestBed.createComponent(HoverHost);
		fixture.componentInstance.submenuCloseDelay.set(400);
		await settle(fixture);
		enterWithMouse(get('trigger'));
		await until(fixture, () => expect(find('menu')).not.toBeNull());

		const submenuTrigger = get('submenu-trigger');
		pointer('pointerenter', submenuTrigger);
		pointer('pointermove', submenuTrigger);
		await until(fixture, () => expect(find('submenu')).not.toBeNull());

		const sibling = get('item-1');
		const started = performance.now();
		pointer('pointermove', sibling);
		await settle(fixture, 250);
		expect(find('submenu')).not.toBeNull();

		pointer('pointermove', sibling);
		await until(fixture, () => expect(find('submenu')).toBeNull());
		expect(performance.now() - started).toBeLessThan(250 + 400 - 50);
		fixture.destroy();
	});

	it('reports no close after the parent declined a hover open without canceling it, unlike Base UI [menu-112]', async () => {
		const fixture = TestBed.createComponent(ControlledHost);
		fixture.componentInstance.hover.set('decline');
		await settle(fixture);
		const trigger = get('trigger');

		enterWithMouse(trigger);
		await until(fixture, () => expect(fixture.componentInstance.calls()).toContainEqual([true, 'trigger-hover']));
		expect(find('menu')).toBeNull();
		leaveWithMouse(trigger);
		await settle(fixture, 100);

		expect(fixture.componentInstance.calls()).toEqual([[true, 'trigger-hover']]);
		fixture.destroy();
	});

	it('does not report a close after the parent canceled a hover open [menu-113]', async () => {
		const fixture = TestBed.createComponent(ControlledHost);
		fixture.componentInstance.hover.set('cancel');
		await settle(fixture);
		const trigger = get('trigger');

		enterWithMouse(trigger);
		await until(fixture, () => expect(fixture.componentInstance.calls()).toContainEqual([true, 'trigger-hover']));
		leaveWithMouse(trigger);
		await settle(fixture, 100);

		expect(fixture.componentInstance.calls()).toEqual([[true, 'trigger-hover']]);
		fixture.destroy();
	});

	it('does not close the menu if the user clicks too quickly [menu-551]', async () => {
		const fixture = TestBed.createComponent(HoverHost);
		await settle(fixture);
		const trigger = get('trigger');

		enterWithMouse(trigger);
		await until(fixture, () => expect(trigger.hasAttribute('data-popup-open')).toBe(true));

		click(trigger);
		await settle(fixture, 50);

		expect(trigger.hasAttribute('data-popup-open')).toBe(true);
		fixture.destroy();
	});

	it('closes the menu if the user clicks patiently [menu-552]', async () => {
		const fixture = TestBed.createComponent(HoverHost);
		await settle(fixture);
		const trigger = get('trigger');

		enterWithMouse(trigger);
		await until(fixture, () => expect(trigger.hasAttribute('data-popup-open')).toBe(true));
		await settle(fixture, PATIENT_CLICK_THRESHOLD + 50);

		click(trigger);
		await until(fixture, () => expect(trigger.hasAttribute('data-popup-open')).toBe(false));

		leaveWithMouse(trigger);
		await settle(fixture);
		expect(trigger.hasAttribute('data-popup-open')).toBe(false);
		fixture.destroy();
	});

	it('sticks if the user clicks impatiently [menu-553]', async () => {
		const fixture = TestBed.createComponent(HoverHost);
		await settle(fixture);
		const trigger = get('trigger');

		enterWithMouse(trigger);
		await until(fixture, () => expect(trigger.hasAttribute('data-popup-open')).toBe(true));

		click(trigger);
		leaveWithMouse(trigger);
		await settle(fixture);
		expect(trigger.hasAttribute('data-popup-open')).toBe(true);

		await settle(fixture, PATIENT_CLICK_THRESHOLD + 50);
		expect(trigger.hasAttribute('data-popup-open')).toBe(true);
		fixture.destroy();
	});

	it('sticks when clicked before the hover delay completes [menu-554]', async () => {
		const fixture = TestBed.createComponent(HoverHost);
		fixture.componentInstance.delay.set(300);
		await settle(fixture);
		const trigger = get('trigger');

		enterWithMouse(trigger);
		await settle(fixture, 100);
		expect(trigger.hasAttribute('data-popup-open')).toBe(false);

		click(trigger);
		await until(fixture, () => expect(trigger.hasAttribute('data-popup-open')).toBe(true));

		leaveWithMouse(trigger);
		await settle(fixture, 350);
		expect(trigger.hasAttribute('data-popup-open')).toBe(true);
		fixture.destroy();
	});

	it('should keep the menu open when re-hovered and clicked within the patient threshold [menu-555]', async () => {
		const fixture = TestBed.createComponent(HoverHost);
		fixture.componentInstance.delay.set(100);
		fixture.componentInstance.closeDelay.set(100);
		await settle(fixture);
		const trigger = get('trigger');

		enterWithMouse(trigger);
		await until(fixture, () => expect(find('menu')).not.toBeNull());
		await settle(fixture, PATIENT_CLICK_THRESHOLD + 50);

		leaveWithMouse(trigger);
		enterWithMouse(trigger);
		click(trigger);
		await settle(fixture, 150);

		expect(find('menu')).not.toBeNull();
		fixture.destroy();
	});

	it('keeps a hover-opened menu open when mouseup lands outside the trigger DOM but within its bounds [menu-556]', async () => {
		const fixture = TestBed.createComponent(HoverHost);
		await settle(fixture);
		const trigger = get('trigger');
		await userEvent.hover(trigger);
		await until(fixture, () => expect(find('menu')).not.toBeNull());

		const at = centre(trigger);
		document.body.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, clientX: at.x, clientY: at.y }));
		document.body.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, clientX: at.x, clientY: at.y }));
		await settle(fixture, 50);

		expect(find('menu')).not.toBeNull();
		fixture.destroy();
	});

	it('is not called when the pointer leaves the trigger before the hover delay ends [menu-576]', async () => {
		const fixture = TestBed.createComponent(HoverHost);
		fixture.componentInstance.delay.set(100);
		await settle(fixture);
		const trigger = get('trigger');

		enterWithMouse(trigger);
		leaveWithMouse(trigger);
		await settle(fixture, 200);

		expect(fixture.componentInstance.changes()).toEqual([]);
		expect(find('menu')).toBeNull();
		fixture.destroy();
	});

	it('opens once the hover delay ends without a `close` action [menu-577]', async () => {
		const fixture = TestBed.createComponent(HoverHost);
		fixture.componentInstance.delay.set(100);
		await settle(fixture);

		enterWithMouse(get('trigger'));
		await settle(fixture, 200);

		expect(fixture.componentInstance.changes().map((change) => change.open)).toEqual([true]);
		expect(find('menu')).not.toBeNull();
		fixture.destroy();
	});

	it.each([
		['pen', true],
		['touch', false],
	] as const)('a %s pointer over the trigger opens the menu: %s', async (pointerType, opens) => {
		const fixture = TestBed.createComponent(HoverHost);
		await settle(fixture);

		get('trigger').dispatchEvent(new PointerEvent('pointerenter', { pointerType }));
		await settle(fixture, 100);

		expect(find('menu') !== null).toBe(opens);
		fixture.destroy();
	});

	it('closes the menu when the pointer leaves the trigger and never reaches the panel [ngmenu-80]', async () => {
		const fixture = TestBed.createComponent(GapHost);
		await settle(fixture);
		const trigger = get('trigger');
		enterWithMouse(trigger);
		await until(fixture, () => expect(find('popup')).not.toBeNull());
		await settle(fixture);

		const box = trigger.getBoundingClientRect();
		pointer('pointerleave', trigger, { x: box.left + 5, y: box.top - 1 }, document.body);
		pointer('pointermove', document.body, { x: box.left + 5, y: box.top - 30 });

		await until(fixture, () => expect(find('popup')).toBeNull());
		fixture.destroy();
	});

	it('keeps the menu open and drops the bridge when the pointer returns to the trigger [ngmenu-83]', async () => {
		const fixture = TestBed.createComponent(HoverHost);
		fixture.componentInstance.closeDelay.set(200);
		await settle(fixture);
		const trigger = get('trigger');
		enterWithMouse(trigger);
		await until(fixture, () => expect(find('menu')).not.toBeNull());

		leaveWithMouse(trigger);
		enterWithMouse(trigger);
		await settle(fixture, 300);

		expect(find('menu')).not.toBeNull();
		fixture.destroy();
	});

	it('does not open on hover when openOnHover is not set', async () => {
		const fixture = TestBed.createComponent(HoverHost);
		fixture.componentInstance.openOnHover.set(false);
		await settle(fixture);

		enterWithMouse(get('trigger'));
		await settle(fixture, 100);

		expect(find('menu')).toBeNull();
		fixture.destroy();
	});
});
