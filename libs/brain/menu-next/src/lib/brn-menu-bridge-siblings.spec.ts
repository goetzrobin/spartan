import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { find, focused, get, settle, until } from './brn-menu-testing.test';

interface Point {
	readonly x: number;
	readonly y: number;
}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [modal]="false">
			<button brnMenuTrigger data-testid="root-trigger" style="margin: 40px">Open Menu</button>
			<div
				brnMenuPopup
				*brnMenuPortal
				data-testid="root-menu"
				style="display: flex; flex-direction: column; background: white"
			>
				<ng-container brnSubmenu [sideOffset]="60">
					<div
						brnSubmenuTrigger
						[delay]="0"
						data-testid="trigger-a"
						style="width: 100px; height: 32px; padding: 0; margin: 0"
					>
						Trigger A
					</div>
					<div
						brnMenuPopup
						*brnMenuPortal
						data-testid="submenu-a"
						style="width: 140px; height: 80px; background: white"
					>
						<div brnMenuItem data-testid="submenu-a-item-1">A Item 1</div>
					</div>
				</ng-container>
				<ng-container brnSubmenu>
					<div
						brnSubmenuTrigger
						[delay]="0"
						data-testid="trigger-b"
						style="width: 100px; height: 32px; padding: 0; margin: 0"
					>
						Trigger B
					</div>
					<div
						brnMenuPopup
						*brnMenuPortal
						data-testid="submenu-b"
						style="width: 140px; height: 80px; background: white"
					>
						<div brnMenuItem data-testid="submenu-b-item-1">B Item 1</div>
					</div>
				</ng-container>
			</div>
		</div>
	`,
})
class SiblingTriggersHost {}

/** Between two pointer moves of a sweep, on the test clock: well inside the rest that ends the corridor. */
const MOVE_MS = 40;

describe('BrnSubmenu bridge over sibling submenu triggers', () => {
	let fixture: ComponentFixture<SiblingTriggersHost>;

	beforeEach(async () => {
		await page.viewport(1000, 700);
		fixture = TestBed.createComponent(SiblingTriggersHost);
		await settle(fixture);
	});

	afterEach(() => {
		vi.useRealTimers();
		fixture.destroy();
	});

	async function moveTo(point: Point): Promise<void> {
		const target = document.elementFromPoint(point.x, point.y) ?? document.body;
		const box = target.getBoundingClientRect();
		await userEvent.hover(target, { position: { x: point.x - box.left, y: point.y - box.top }, force: true });
	}

	/** Moves over the points at a fixed pace, so a slow machine cannot let the pointer rest on the way. */
	async function sweep(...points: readonly Point[]): Promise<void> {
		vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
		for (const [index, point] of points.entries()) {
			if (index > 0) vi.advanceTimersByTime(MOVE_MS);
			await moveTo(point);
		}
	}

	async function openSubmenuA(): Promise<HTMLElement> {
		await userEvent.click(get('root-trigger'));
		await until(fixture, () => expect(find('trigger-a')).not.toBeNull());
		const triggerA = get('trigger-a');
		const box = triggerA.getBoundingClientRect();
		await moveTo({ x: box.left + 10, y: box.top + 16 });
		await until(fixture, () => expect(find('submenu-a')).not.toBeNull());
		return triggerA;
	}

	it('does not open a sibling submenu trigger while the pointer transits toward the open submenu [ngmenu-71]', async () => {
		const triggerA = await openSubmenuA();
		const a = triggerA.getBoundingClientRect();
		const b = get('trigger-b').getBoundingClientRect();
		const submenu = get('submenu-a').getBoundingClientRect();

		await sweep(
			{ x: a.left + 10, y: b.top + 2 },
			{ x: a.left + 50, y: b.top + b.height / 2 },
			{ x: submenu.left + 10, y: submenu.bottom - 10 },
		);

		expect(find('submenu-b')).toBeNull();
		expect(find('submenu-a')).not.toBeNull();
		vi.advanceTimersByTime(150);
		await settle(fixture);
		expect(find('submenu-b')).toBeNull();
		expect(get('submenu-a').hasAttribute('data-open')).toBe(true);
	});

	it('does not open a sibling submenu when one fast sample jumps straight onto it [ngmenu-73]', async () => {
		await openSubmenuA();
		const b = get('trigger-b').getBoundingClientRect();

		await sweep({ x: b.left + 50, y: b.top + 16 });
		vi.advanceTimersByTime(50);
		await settle(fixture);

		expect(find('submenu-b')).toBeNull();
	});

	it('still opens the submenu the pointer landed on once the corridor ends [ngmenu-74]', async () => {
		await openSubmenuA();
		const b = get('trigger-b').getBoundingClientRect();

		await moveTo({ x: b.left + 50, y: b.top + 16 });

		await until(fixture, () => expect(find('submenu-b')).not.toBeNull());
		expect(find('submenu-a')).toBeNull();
	});

	it('opens the sibling submenu trigger normally once the corridor is abandoned [ngmenu-75]', async () => {
		await openSubmenuA();
		const b = get('trigger-b').getBoundingClientRect();

		await moveTo({ x: b.left, y: b.bottom + 400 });
		await until(fixture, () => expect(find('submenu-a')).toBeNull());

		await moveTo({ x: b.left + 10, y: b.top + 16 });
		await until(fixture, () => expect(find('submenu-b')).not.toBeNull());
	});

	it('keeps the open submenu trigger hit-testable inside the parent menu [ngmenu-76]', async () => {
		const triggerA = await openSubmenuA();
		const a = triggerA.getBoundingClientRect();
		const exit = { x: a.right + 2, y: a.bottom + 2 };
		const back = { x: a.left + 10, y: a.top + 10 };

		await moveTo(exit);
		await settle(fixture);
		expect(document.elementFromPoint(back.x, back.y)).toBe(triggerA);

		await moveTo(back);
		await settle(fixture);
		expect(find('submenu-a')).not.toBeNull();
	});

	it('lets a press reach the open submenu trigger after the pointer left it [ngmenu-77]', async () => {
		const triggerA = await openSubmenuA();
		const a = triggerA.getBoundingClientRect();
		await moveTo({ x: a.right + 2, y: a.bottom + 2 });
		await settle(fixture);

		const clicks: Event[] = [];
		triggerA.addEventListener('click', (event) => clicks.push(event));
		const at = { clientX: a.left + 10, clientY: a.top + 10 };
		const press = new PointerEvent('pointerdown', { ...at, pointerType: 'mouse', cancelable: true, bubbles: true });
		triggerA.dispatchEvent(press);
		triggerA.dispatchEvent(new MouseEvent('click', { ...at, detail: 1, cancelable: true, bubbles: true }));

		expect(press.defaultPrevented).toBe(false);
		expect(clicks).toHaveLength(1);
	});

	it('keeps the open submenu itself usable while the sibling row is passed [ngmenu-78]', async () => {
		const triggerA = await openSubmenuA();
		const a = triggerA.getBoundingClientRect();
		const b = get('trigger-b').getBoundingClientRect();
		const submenu = get('submenu-a').getBoundingClientRect();

		await sweep({ x: a.left + 10, y: b.top + 2 }, { x: submenu.left + 10, y: submenu.bottom - 10 });
		vi.advanceTimersByTime(150);
		vi.useRealTimers();
		await userEvent.hover(get('submenu-a-item-1'));

		await until(fixture, () => expect(focused()).toBe('submenu-a-item-1'));
		expect(find('submenu-a')).not.toBeNull();
		expect(find('submenu-b')).toBeNull();
	});
});
