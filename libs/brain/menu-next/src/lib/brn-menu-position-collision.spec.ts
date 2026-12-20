import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnContextMenuImports } from '@spartan-ng/brain/context-menu-next';
import { BrnMenubarImports } from '@spartan-ng/brain/menubar-next';
import type { BrnOffset } from '@spartan-ng/brain/popover-next';
import { page, userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { find, get, settle, until } from './brn-menu-testing.test';

const TALL_POPUP = 'display: block; width: 100px; height: 380px';
const POINT = { x: 300, y: 150 };
const EDGE_TOLERANCE = 1;

const positionerOf = (id: string): HTMLElement =>
	get(id).closest<HTMLElement>('[data-brn-popover-positioner]') ?? get(id);

@Component({
	imports: [BrnContextMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnContextMenu align="center">
			<div brnContextMenuTrigger data-testid="area" style="position: fixed; inset: 0">Area</div>
			<div brnMenuPopup *brnMenuPortal data-testid="menu" style="${TALL_POPUP}">
				<button brnMenuItem>Cut</button>
			</div>
		</div>
	`,
})
class ContextMenuDefaultHost {}

@Component({
	imports: [BrnContextMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnContextMenu side="right" align="center" [sideOffset]="11" [alignOffset]="13">
			<div brnContextMenuTrigger data-testid="area" style="position: fixed; inset: 0">Area</div>
			<div brnMenuPopup *brnMenuPortal data-testid="menu" style="display: block; width: 100px; height: 60px">Popup</div>
		</div>
	`,
})
class ContextMenuPlacementHost {}

@Component({
	imports: [BrnMenubarImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenubar style="position: fixed; top: 0; left: 300px; display: flex">
			<div brnMenubarMenu align="center" [open]="true" [sideOffset]="sideOffset">
				<button brnMenubarTrigger data-testid="file" style="width: 72px; height: 30px">File</button>
				<div brnMenuPopup *brnMenuPortal data-testid="menu" style="${TALL_POPUP}">
					<div brnMenuItem>Open</div>
				</div>
			</div>
		</div>
	`,
})
class MenubarHost {
	public readonly sides: string[] = [];
	public readonly sideOffset: BrnOffset = (data) => {
		this.sides.push(data.side);
		return 0;
	};
}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [modal]="false" [open]="true">
			<button brnMenuTrigger data-testid="trigger" style="position: fixed; top: 200px; left: 20px; height: 30px">
				Actions
			</button>
			<div brnMenuPopup *brnMenuPortal data-testid="menu" style="display: block; width: 100px; height: 150px">
				<button brnMenuItem>Item</button>
			</div>
		</div>
	`,
})
class PlainMenuHost {}

describe('BrnMenu collision avoidance defaults', () => {
	let fixture: ComponentFixture<unknown>;

	beforeEach(async () => {
		await page.viewport(800, 400);
	});

	afterEach(() => {
		fixture.destroy();
	});

	async function openContextMenu(host: typeof ContextMenuDefaultHost | typeof ContextMenuPlacementHost): Promise<void> {
		fixture = TestBed.createComponent(host);
		await settle(fixture);
		await userEvent.click(get('area'), { button: 'right', position: POINT });
		await until(fixture, () => {
			expect(find('menu')?.hasAttribute('data-side')).toBe(true);
		});
	}

	it('uses the dropdown default for a context menu [menu-463]', async () => {
		await openContextMenu(ContextMenuDefaultHost);
		await settle(fixture);
		expect(positionerOf('menu').getAttribute('data-side')).toBe('bottom');
		expect(get('menu').getAttribute('data-side')).toBe('bottom');
	});

	it('uses the dropdown default for a menubar menu [menu-464]', async () => {
		fixture = TestBed.createComponent(MenubarHost);
		await until(fixture, () => {
			expect(find('menu')?.hasAttribute('data-side')).toBe(true);
		});
		await settle(fixture);
		expect(positionerOf('menu').getAttribute('data-side')).toBe('bottom');
		expect(get('menu').getAttribute('data-side')).toBe('bottom');
	});

	it('preserves explicit context-menu placement and offsets [menu-470]', async () => {
		await openContextMenu(ContextMenuPlacementHost);
		await until(fixture, () => {
			expect(get('menu').getAttribute('data-side')).toBe('right');
			expect(get('menu').getAttribute('data-align')).toBe('center');
		});
		const box = positionerOf('menu').getBoundingClientRect();
		expect(Math.abs(box.left - (POINT.x + 11))).toBeLessThanOrEqual(EDGE_TOLERANCE);
		expect(Math.abs(box.top + box.height / 2 - (POINT.y + 13))).toBeLessThanOrEqual(EDGE_TOLERANCE);
	});

	it('leaves lazy flipping off for a plain menu [menu-467]', async () => {
		await page.viewport(800, 300);
		fixture = TestBed.createComponent(PlainMenuHost);
		await until(fixture, () => {
			expect(find('menu')?.getAttribute('data-side')).toBe('top');
		});

		await page.viewport(800, 700);
		await until(fixture, () => {
			expect(get('menu').getAttribute('data-side')).toBe('bottom');
		});
		const trigger = get('trigger').getBoundingClientRect();
		expect(Math.abs(positionerOf('menu').getBoundingClientRect().top - trigger.bottom)).toBeLessThanOrEqual(
			EDGE_TOLERANCE,
		);

		await page.viewport(800, 300);
		await until(fixture, () => {
			expect(get('menu').getAttribute('data-side')).toBe('top');
		});
	});
});

describe('BrnMenu in a menubar', () => {
	it('uses bottom as the default side when the menubar is horizontal [menu-481]', async () => {
		await page.viewport(800, 600);
		const fixture = TestBed.createComponent(MenubarHost);
		await until(fixture, () => {
			expect(fixture.componentInstance.sides.length).toBeGreaterThan(0);
		});
		expect(fixture.componentInstance.sides.at(-1)).toBe('bottom');
		fixture.destroy();
	});
});
