import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { BRN_SAFE_POLYGON_IDLE_MS, BRN_SAFE_POLYGON_REST_MS } from './brn-menu-store';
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
				style="display: flex; flex-direction: column; width: 200px; height: 160px; background: white"
			>
				<ng-container brnSubmenu [sideOffset]="4">
					<div brnSubmenuTrigger [delay]="0" data-testid="submenu-trigger" style="height: 32px">Open Submenu</div>
					<div brnMenuPopup *brnMenuPortal data-testid="submenu" style="width: 180px; height: 240px; background: white">
						<div brnMenuItem data-testid="submenu-item-1">Submenu Item 1</div>
					</div>
				</ng-container>
				<div brnMenuItem data-testid="item-1" style="height: 40px">Item 1</div>
			</div>
		</div>
	`,
})
class CorridorHost {}

/** An abandoned submenu closes after its `closeDelay` of 0, a timer of its own that takes 1 ms at least. */
const CLOSE_MS = 1;

describe('BrnSubmenu corridor', () => {
	let fixture: ComponentFixture<CorridorHost>;

	beforeEach(async () => {
		await page.viewport(1000, 700);
		fixture = TestBed.createComponent(CorridorHost);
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

	async function openSubmenu(): Promise<DOMRect> {
		if (find('root-menu') === null) {
			await userEvent.click(get('root-trigger'));
			await until(fixture, () => expect(find('submenu-trigger')).not.toBeNull());
		}
		const trigger = get('submenu-trigger').getBoundingClientRect();
		await moveTo({ x: trigger.left + trigger.width / 2, y: trigger.top + trigger.height / 2 });
		await until(fixture, () => expect(find('submenu')).not.toBeNull());
		return trigger;
	}

	/** From here only the test moves time on, so a slow machine cannot let the pointer rest on the way. */
	function holdClock(): void {
		vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
	}

	async function pass(ms: number): Promise<void> {
		vi.advanceTimersByTime(ms);
		await settle(fixture);
	}

	async function leaveDownward(): Promise<DOMRect> {
		const trigger = await openSubmenu();
		holdClock();
		await moveTo({ x: trigger.left + trigger.width / 2, y: trigger.bottom + 1 });
		return trigger;
	}

	it('closes the submenu once the pointer settles over a sibling row [ngmenu-89]', async () => {
		const trigger = await leaveDownward();
		const row = get('item-1').getBoundingClientRect();

		await moveTo({ x: trigger.left + 140, y: row.top + row.height / 2 });
		await pass(BRN_SAFE_POLYGON_REST_MS - 1);
		expect(find('submenu')).not.toBeNull();

		await pass(1);
		expect(find('submenu')).toBeNull();
		expect(focused()).toBe('item-1');
	});

	it('keeps the submenu open while the pointer rests on the padding beside a row [ngmenu-91]', async () => {
		const trigger = await leaveDownward();
		const row = get('item-1').getBoundingClientRect();

		await moveTo({ x: trigger.left + 140, y: row.bottom + 4 });
		await pass(BRN_SAFE_POLYGON_REST_MS * 4);

		expect(find('submenu')).not.toBeNull();
	});

	it('closes once the pointer parks on the panel well clear of its rows [ngmenu-92]', async () => {
		const trigger = await leaveDownward();
		const row = get('item-1').getBoundingClientRect();

		await moveTo({ x: trigger.left + 140, y: row.bottom + 38 });
		await pass(BRN_SAFE_POLYGON_IDLE_MS - 1);
		expect(find('submenu')).not.toBeNull();

		await pass(1 + CLOSE_MS);
		expect(find('submenu')).toBeNull();
		expect(find('root-menu')).not.toBeNull();
	});

	it('closes the submenu via the idle fallback when the pointer leaves and stops [ngmenu-86]', async () => {
		const trigger = await openSubmenu();
		const gap = { x: trigger.right + 2, y: trigger.top + trigger.height / 2 };
		const under = document.elementFromPoint(gap.x, gap.y);
		expect(get('root-menu').contains(under)).toBe(false);
		expect(get('submenu').contains(under)).toBe(false);

		holdClock();
		await moveTo(gap);
		await pass(BRN_SAFE_POLYGON_IDLE_MS - 1);
		expect(find('submenu')).not.toBeNull();

		await pass(1 + CLOSE_MS);
		expect(find('submenu')).toBeNull();
		expect(find('root-menu')).not.toBeNull();
	});

	it('closes the submenu on the next hover cycle after being closed with the pointer inside it [ngmenu-87]', async () => {
		await openSubmenu();
		await userEvent.hover(get('submenu-item-1'));
		await settle(fixture, BRN_SAFE_POLYGON_REST_MS * 2);
		expect(find('submenu')).not.toBeNull();

		await userEvent.hover(get('item-1'));
		await until(fixture, () => expect(find('submenu')).toBeNull());

		const trigger = await openSubmenu();
		await moveTo({ x: trigger.right + 2, y: trigger.top + trigger.height / 2 });

		await until(fixture, () => expect(find('submenu')).toBeNull());
	});
});
