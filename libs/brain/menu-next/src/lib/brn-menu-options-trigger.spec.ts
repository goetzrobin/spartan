import { ChangeDetectionStrategy, Component, Directive } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideBrnPopoverConfig } from '@spartan-ng/brain/popover-next';
import { userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { find, focused, get, settle, until, wait } from './brn-menu-testing.test';

@Directive({
	selector: '[brnTestCloseOnScroll]',
	providers: [provideBrnPopoverConfig({ scrollBehavior: 'close', side: 'right', align: 'start' })],
})
class CloseOnScrollMenu {}

@Component({
	imports: [BrnMenuImports, CloseOnScrollMenu],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div data-testid="scroller" style="height: 200px; overflow: auto">
			<div brnMenu brnTestCloseOnScroll [modal]="false">
				<button brnMenuTrigger data-testid="trigger">Open</button>
				<div
					brnMenuPopup
					*brnMenuPortal
					data-testid="menu"
					style="display: flex; flex-direction: column; max-height: 60px; overflow: auto"
				>
					<button brnMenuItem>Item 1</button>
					<button brnMenuItem>Item 2</button>
					<button brnMenuItem>Item 3</button>
					<button brnMenuItem>Item 4</button>
				</div>
			</div>
			<div style="height: 1000px"></div>
		</div>
	`,
})
class ConfigHost {}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu side="bottom" align="start" [sideOffset]="10" [alignOffset]="20" sideCollision="none">
			<button
				brnMenuTrigger
				data-testid="trigger"
				style="position: absolute; top: 100px; left: 100px; width: 80px; height: 30px"
			>
				Open
			</button>
			<div brnMenuPopup *brnMenuPortal data-testid="menu" style="width: 150px">
				<ng-container brnSubmenu side="inline-end" align="start" [sideOffset]="12" sideCollision="none">
					<button brnSubmenuTrigger [delay]="0" data-testid="submenu-trigger">More</button>
					<div brnMenuPopup *brnMenuPortal data-testid="submenu" style="width: 100px">
						<button brnMenuItem>Nested</button>
					</div>
				</ng-container>
			</div>
		</div>
	`,
})
class OffsetHost {}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu>
			<button brnMenuTrigger data-testid="trigger" style="margin: 200px">Open</button>
			<div brnMenuPopup *brnMenuPortal data-testid="menu">
				<button brnMenuItem data-testid="item-1">Item 1</button>
				<button brnMenuItem data-testid="item-2">Item 2</button>
			</div>
		</div>
	`,
})
class KeysHost {}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu>
			<button brnMenuTrigger openOnHover [delay]="300" data-testid="trigger" style="margin: 200px">Open</button>
			<div brnMenuPopup *brnMenuPortal data-testid="menu">
				<button brnMenuItem data-testid="item-1">Item 1</button>
			</div>
		</div>
	`,
})
class HoverDelayHost {}

describe('BrnMenu trigger options', () => {
	let fixture: ComponentFixture<unknown>;

	async function create(host: new () => unknown): Promise<void> {
		fixture = TestBed.createComponent(host);
		await settle(fixture);
	}

	afterEach(() => {
		fixture.destroy();
	});

	async function clickTrigger(): Promise<HTMLElement> {
		await userEvent.click(get('trigger'));
		await until(fixture, () => expect(find('menu')).not.toBeNull());
		return get('menu');
	}

	describe('config provided around the trigger', () => {
		it('applies the configured placement [ngmenu-225]', async () => {
			await create(ConfigHost);
			const menu = await clickTrigger();
			await until(fixture, () => {
				expect(menu.getAttribute('data-side')).toBe('right');
				expect(menu.getAttribute('data-align')).toBe('start');
			});
			const trigger = get('trigger').getBoundingClientRect();
			const box = menu.getBoundingClientRect();
			expect(box.left).toBeGreaterThanOrEqual(trigger.right - 1);
		});

		it('closes the menu when a scrollable ancestor scrolls [ngmenu-226]', async () => {
			await create(ConfigHost);
			await clickTrigger();
			get('scroller').scrollTop = 50;
			await until(fixture, () => expect(find('menu')).toBeNull());
		});

		it('stays open when a scroll event fires inside the menu content [ngmenu-227]', async () => {
			await create(ConfigHost);
			const menu = await clickTrigger();
			menu.scrollTop = 20;
			await until(fixture, () => expect(menu.scrollTop).toBe(20));
			await settle(fixture, 50);
			expect(find('menu')).toBe(menu);
			expect(menu.hasAttribute('data-open')).toBe(true);
		});
	});

	describe('offset', () => {
		it('applies an offset on both the main and cross axis [ngmenu-228]', async () => {
			await create(OffsetHost);
			const menu = await clickTrigger();
			await until(fixture, () => {
				const trigger = get('trigger').getBoundingClientRect();
				const box = menu.getBoundingClientRect();
				expect(box.top).toBeCloseTo(trigger.bottom + 10, 0);
				expect(box.left).toBeCloseTo(trigger.left + 20, 0);
			});
		});

		it('applies a numeric submenu offset along the main axis [ngmenu-229]', async () => {
			await create(OffsetHost);
			await clickTrigger();
			await userEvent.click(get('submenu-trigger'));
			await until(fixture, () => {
				const trigger = get('submenu-trigger').getBoundingClientRect();
				const submenu = get('submenu').getBoundingClientRect();
				expect(submenu.left).toBeCloseTo(trigger.right + 12, 0);
				expect(submenu.top).toBeCloseTo(trigger.top, 0);
			});
		});
	});

	describe('open triggers', () => {
		it('waits for the show delay before opening on hover [ngmenu-230]', async () => {
			await create(HoverDelayHost);
			get('trigger').dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));

			await wait(100);
			fixture.detectChanges();
			expect(find('menu')).toBeNull();
			await until(fixture, () => expect(find('menu')).not.toBeNull());
		});
	});

	describe('keys that open the menu', () => {
		it('opens on Down Arrow and focuses the first item, but not on Left Arrow [ngmenu-232]', async () => {
			await create(KeysHost);
			get('trigger').focus();
			await userEvent.keyboard('{ArrowLeft}');
			await settle(fixture, 50);
			expect(find('menu')).toBeNull();
			await userEvent.keyboard('{ArrowDown}');
			await until(fixture, () => expect(focused()).toBe('item-1'));
		});

		it('toggles on Enter [ngmenu-233]', async () => {
			await create(KeysHost);
			const trigger = get('trigger');
			trigger.focus();
			await userEvent.keyboard('{Enter}');
			await until(fixture, () => expect(find('menu')).not.toBeNull());

			await userEvent.keyboard('{Escape}');
			await until(fixture, () => expect(find('menu')).toBeNull());
			await until(fixture, () => expect(focused()).toBe('trigger'));

			await userEvent.keyboard('{Enter}');
			await until(fixture, () => expect(find('menu')).not.toBeNull());
			await settle(fixture);
			await until(fixture, () => expect(find('menu')?.contains(document.activeElement)).toBe(true));
			trigger.focus();
			await wait(20);
			await settle(fixture);
			expect(find('menu')).not.toBeNull();
			await userEvent.keyboard('{Enter}');
			await until(fixture, () => expect(find('menu')).toBeNull());
		});
	});
});
