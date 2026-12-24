import { ChangeDetectionStrategy, Component, type Type } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { page, userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { BRN_SAFE_POLYGON_REST_MS } from './brn-menu-store';
import { find, get, holdClock, pass, releaseClock, settle, until, untilPassed } from './brn-menu-testing.test';

const ROW = 'display: block; width: 100px; height: 32px; padding: 0; margin: 0; border: 0';
const POPUP = 'width: 140px; height: 80px; background: white';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu side="right" align="start" [sideOffset]="60" [modal]="false">
			<button brnMenuTrigger openOnHover [delay]="0" data-testid="trigger-a" style="${ROW}">Trigger A</button>
			<div brnMenuPopup *brnMenuPortal data-testid="menu-a" style="${POPUP}">
				<ng-container brnSubmenu [sideOffset]="60">
					<div brnSubmenuTrigger [delay]="0" data-testid="nested-a1" style="${ROW}">Nested A1</div>
					<div brnMenuPopup *brnMenuPortal data-testid="submenu-a1" style="${POPUP}">
						<div brnMenuItem>A1 Item 1</div>
					</div>
				</ng-container>
				<ng-container brnSubmenu>
					<div brnSubmenuTrigger [delay]="0" data-testid="nested-a2" style="${ROW}">Nested A2</div>
					<div brnMenuPopup *brnMenuPortal data-testid="submenu-a2" style="${POPUP}">
						<div brnMenuItem>A2 Item 1</div>
					</div>
				</ng-container>
			</div>
		</div>
		<div brnMenu side="right" align="start" [modal]="false">
			<button brnMenuTrigger openOnHover [delay]="0" data-testid="trigger-b" style="${ROW}">Trigger B</button>
			<div brnMenuPopup *brnMenuPortal data-testid="menu-b" style="${POPUP}">
				<div brnMenuItem>B Item 1</div>
			</div>
		</div>
	`,
})
class NestedHost {}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<input data-testid="before" style="display: block" />
		<div brnMenu side="right" align="start" [modal]="false">
			<button brnMenuTrigger openOnHover [delay]="0" data-testid="first" style="${ROW}">First</button>
			<button brnMenuTrigger openOnHover [delay]="0" data-testid="second" style="${ROW}">Second</button>
			<div brnMenuPopup *brnMenuPortal data-testid="menu" style="${POPUP}"><div brnMenuItem>Item</div></div>
		</div>
	`,
})
class GroupHost {}

describe('BrnMenu hover bridge from a root trigger', () => {
	let fixture: ComponentFixture<unknown>;
	const open = (id: string) => find(id)?.hasAttribute('data-open') ?? false;

	afterEach(() => {
		releaseClock();
		fixture.destroy();
	});

	async function render(host: Type<unknown>): Promise<void> {
		await page.viewport(1000, 700);
		fixture = TestBed.createComponent(host);
		await settle(fixture);
	}

	async function moveTo(x: number, y: number): Promise<void> {
		const target = document.elementFromPoint(x, y) ?? document.body;
		const box = target.getBoundingClientRect();
		await userEvent.hover(target, { position: { x: x - box.left, y: y - box.top }, force: true });
	}

	async function onto(id: string): Promise<DOMRect> {
		const box = get(id).getBoundingClientRect();
		await moveTo(box.left + 10, box.top + 16);
		return box;
	}

	it('keeps the menu open once the pointer reaches the panel (FEII-580 crossing) [ngmenu-82]', async () => {
		await render(NestedHost);
		const trigger = await onto('trigger-a');
		await until(fixture, () => expect(open('menu-a')).toBe(true));
		await settle(fixture);
		const menu = get('menu-a').getBoundingClientRect();
		expect(menu.left - trigger.right).toBeGreaterThan(40);

		holdClock();
		await moveTo(trigger.right + 20, trigger.top + 16);
		await moveTo(menu.left + 120, menu.top + 75);
		await pass(fixture, 300);

		expect(open('menu-a')).toBe(true);
	});

	it('a nested corridor suppresses its own sibling without leaving the root group inert [ngmenu-70]', async () => {
		await render(NestedHost);
		await onto('trigger-a');
		await until(fixture, () => expect(open('menu-a')).toBe(true));
		await settle(fixture);
		const a1 = await onto('nested-a1');
		await until(fixture, () => expect(open('submenu-a1')).toBe(true));
		await settle(fixture);
		const a2 = get('nested-a2').getBoundingClientRect();
		const submenu = get('submenu-a1').getBoundingClientRect();

		holdClock();
		await moveTo(a1.left + 10, a2.top + 2);
		await moveTo(a1.left + 50, a2.top + a2.height / 2);
		await moveTo(submenu.left + 10, submenu.bottom - 10);
		await pass(fixture, 300);
		expect(open('submenu-a2')).toBe(false);
		expect(open('submenu-a1')).toBe(true);

		await onto('trigger-b');
		await untilPassed(fixture, () => expect(open('menu-b')).toBe(true));
	});

	it('leaves the crossed sibling row hit-testable but closed and unfocused while the corridor is active, unlike ng-primitives [ngmenu-72]', async () => {
		await render(NestedHost);
		await onto('trigger-a');
		await until(fixture, () => expect(open('menu-a')).toBe(true));
		await settle(fixture);
		const a1 = await onto('nested-a1');
		await until(fixture, () => expect(open('submenu-a1')).toBe(true));
		await settle(fixture);
		const a2 = get('nested-a2').getBoundingClientRect();
		const crossing = { x: a1.left + 10, y: a2.top + 2 };

		holdClock();
		await moveTo(crossing.x, crossing.y);
		await pass(fixture, BRN_SAFE_POLYGON_REST_MS - 1);

		expect(document.elementFromPoint(crossing.x, crossing.y)).toBe(get('nested-a2'));
		expect(open('submenu-a2')).toBe(false);
		expect(open('submenu-a1')).toBe(true);
		expect(document.activeElement).not.toBe(get('nested-a2'));
	});

	it('leaves focus where it was across a trigger group handoff [ngmenu-95]', async () => {
		await render(GroupHost);
		get('before').focus();

		await onto('first');
		await until(fixture, () => expect(get('first').hasAttribute('data-popup-open')).toBe(true));
		await onto('second');
		await until(fixture, () => expect(get('second').hasAttribute('data-popup-open')).toBe(true));
		await moveTo(900, 650);
		await until(fixture, () => expect(find('menu')).toBeNull());

		expect(document.activeElement).toBe(get('before'));
	});
});
