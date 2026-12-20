import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnPopoverChangeDetails, BrnSide, BrnSideCollision } from '@spartan-ng/brain/popover-next';
import { page, userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { find, get, settle, until } from './brn-menu-testing.test';

const EDGE_TOLERANCE = 1;

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [modal]="false" side="bottom" align="start">
			<button
				brnMenuTrigger
				data-testid="root-trigger"
				style="position: fixed; top: 10px; left: 210px; width: 100px; height: 30px"
			>
				Open Menu
			</button>
			<div brnMenuPopup *brnMenuPortal data-testid="root-menu" style="width: 185px">
				<button brnMenuItem data-testid="item-1">Item 1</button>
				<ng-container brnSubmenu [side]="side()" [align]="align()" [sideCollision]="sideCollision()">
					<button brnSubmenuTrigger data-testid="submenu-trigger">Open Submenu</button>
					<div brnMenuPopup *brnMenuPortal data-testid="submenu" style="width: 200px; height: 80px">
						<button brnMenuItem data-testid="submenu-item-1">Submenu Item 1</button>
					</div>
				</ng-container>
			</div>
		</div>
	`,
})
class PlacementHost {
	public readonly side = signal<BrnSide | undefined>(undefined);
	public readonly align = signal<'start' | 'center' | 'end' | undefined>(undefined);
	public readonly sideCollision = signal<BrnSideCollision | undefined>(undefined);
}

describe('BrnSubmenu viewport awareness', () => {
	let fixture: ComponentFixture<PlacementHost>;
	let host: PlacementHost;

	beforeEach(async () => {
		await page.viewport(400, 600);
		fixture = TestBed.createComponent(PlacementHost);
		host = fixture.componentInstance;
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	async function openMenuAndSubmenu(): Promise<HTMLElement> {
		await userEvent.click(get('root-trigger'));
		await until(fixture, () => {
			expect(find('submenu-trigger')).not.toBeNull();
		});
		await userEvent.click(get('submenu-trigger'));
		await until(fixture, () => {
			expect(get('submenu').hasAttribute('data-side')).toBe(true);
		});
		return get('submenu');
	}

	function box(id: string): DOMRect {
		return get(id).getBoundingClientRect();
	}

	it('should flip submenu placement before shift when positioned near viewport edge [ngmenu-275, ngmenu-277]', async () => {
		const submenu = await openMenuAndSubmenu();
		expect(Math.round(box('root-menu').right)).toBe(window.innerWidth - 5);
		await until(fixture, () => {
			expect(submenu.getAttribute('data-side')).toBe('inline-start');
		});
		expect(box('submenu').right).toBeLessThanOrEqual(box('submenu-trigger').left + EDGE_TOLERANCE);
		expect(box('submenu').left).toBeGreaterThanOrEqual(0);
	});

	it('should not flip when flip is disabled even near viewport edge [ngmenu-276, ngmenu-278]', async () => {
		host.sideCollision.set('none');
		const submenu = await openMenuAndSubmenu();
		await until(fixture, () => {
			expect(submenu.getAttribute('data-side')).toBe('inline-end');
		});
		expect(Math.abs(box('submenu').left - box('submenu-trigger').right)).toBeLessThanOrEqual(EDGE_TOLERANCE);
	});

	it('should use left-start placement when specified [ngmenu-279]', async () => {
		host.side.set('left');
		host.align.set('start');
		const submenu = await openMenuAndSubmenu();
		await until(fixture, () => {
			expect(submenu.getAttribute('data-side')).toBe('left');
			expect(submenu.getAttribute('data-align')).toBe('start');
		});
		expect(Math.abs(box('submenu').right - box('submenu-trigger').left)).toBeLessThanOrEqual(EDGE_TOLERANCE);
		expect(Math.abs(box('submenu').top - box('submenu-trigger').top)).toBeLessThanOrEqual(EDGE_TOLERANCE);
	});

	it('should apply custom placement when specified [ngmenu-280]', async () => {
		await page.viewport(1000, 600);
		host.side.set('right');
		host.align.set('start');
		const submenu = await openMenuAndSubmenu();
		await until(fixture, () => {
			expect(submenu.getAttribute('data-side')).toBe('right');
			expect(submenu.getAttribute('data-align')).toBe('start');
		});
		expect(Math.abs(box('submenu').left - box('submenu-trigger').right)).toBeLessThanOrEqual(EDGE_TOLERANCE);
	});
});

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div id="submenu-dynamic-a" data-testid="host-a"></div>
		<div id="submenu-dynamic-b" data-testid="host-b"></div>
		<div brnMenu [modal]="false">
			<button brnMenuTrigger data-testid="root-trigger">Open Menu</button>
			<div brnMenuPopup *brnMenuPortal data-testid="root-menu">
				<ng-container brnSubmenu>
					<button brnSubmenuTrigger data-testid="submenu-trigger">Open Submenu</button>
					<div brnMenuPopup *brnMenuPortal="let ctx; container: container()" data-testid="submenu">
						<button brnMenuItem data-testid="submenu-item-1">Submenu Item 1</button>
					</div>
				</ng-container>
			</div>
		</div>
	`,
})
class ContainerHost {
	public readonly container = signal('#submenu-dynamic-a');
}

describe('BrnSubmenu container', () => {
	let fixture: ComponentFixture<ContainerHost>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(ContainerHost);
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	async function openSubmenu(): Promise<void> {
		get('submenu-trigger').focus();
		await userEvent.keyboard('{ArrowRight}');
		await until(fixture, () => {
			expect(find('submenu')).not.toBeNull();
		});
	}

	it('should attach the submenu to a custom container when provided via the input (fixes #792) [ngmenu-281]', async () => {
		await userEvent.click(get('root-trigger'));
		await settle(fixture);
		await openSubmenu();
		expect(get('host-a').contains(get('submenu'))).toBe(true);
		expect(get('host-a').querySelector('[role="menu"]')).toBe(get('submenu'));
	});

	it('should render submenu into updated container when [ngpSubmenuTriggerContainer] changes between opens [ngmenu-283]', async () => {
		await userEvent.click(get('root-trigger'));
		await settle(fixture);
		await openSubmenu();
		expect(get('host-a').contains(get('submenu'))).toBe(true);

		await userEvent.keyboard('{ArrowLeft}');
		await until(fixture, () => {
			expect(find('submenu')).toBeNull();
		});

		fixture.componentInstance.container.set('#submenu-dynamic-b');
		await settle(fixture);
		await openSubmenu();
		expect(get('host-b').contains(get('submenu'))).toBe(true);
		expect(get('host-a').querySelector('[data-testid="submenu"]')).toBeNull();
	});
});

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [modal]="false">
			<button brnMenuTrigger data-testid="root-trigger">Open Menu</button>
			<div brnMenuPopup *brnMenuPortal>
				<ng-container brnSubmenu>
					<button brnSubmenuTrigger data-testid="submenu-trigger">Open Submenu</button>
					@if (useFirst()) {
						<div brnMenuPopup *brnMenuPortal data-testid="submenu">
							<button brnMenuItem>First item</button>
						</div>
					} @else {
						<div brnMenuPopup *brnMenuPortal data-testid="submenu">
							<button brnMenuItem>Second item</button>
						</div>
					}
				</ng-container>
			</div>
		</div>
	`,
})
class DynamicContentHost {
	public readonly useFirst = signal(true);
}

describe('BrnSubmenu dynamic content', () => {
	it('should swap the open submenu when the reference changes [ngmenu-284]', async () => {
		const fixture = TestBed.createComponent(DynamicContentHost);
		await settle(fixture);
		await userEvent.click(get('root-trigger'));
		await settle(fixture);
		await userEvent.click(get('submenu-trigger'));
		await until(fixture, () => {
			expect(find('submenu')?.textContent?.trim()).toBe('First item');
		});

		fixture.componentInstance.useFirst.set(false);
		await until(fixture, () => {
			const submenus = document.querySelectorAll('[data-testid="submenu"]');
			expect(submenus).toHaveLength(1);
			expect(submenus[0]?.textContent?.trim()).toBe('Second item');
		});
		fixture.destroy();
	});
});

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [modal]="false" [open]="open()" [keepMounted]="true">
			<button brnMenuTrigger>Open</button>
			<div brnMenuPopup *brnMenuPortal>
				<ng-container brnSubmenu (openChangeDetails)="changes.push($event)">
					<button brnSubmenuTrigger data-testid="more">More</button>
					<div brnMenuPopup *brnMenuPortal data-testid="submenu-popup"></div>
				</ng-container>
			</div>
		</div>
	`,
})
class ControlledParentHost {
	public readonly open = signal(true);
	public readonly changes: BrnPopoverChangeDetails[] = [];
}

describe('BrnSubmenu of a controlled parent', () => {
	it('closes an open submenu when its controlled parent closes', async () => {
		const fixture = TestBed.createComponent(ControlledParentHost);
		const host = fixture.componentInstance;
		await settle(fixture);
		get('more').focus();
		await userEvent.keyboard('{ArrowRight}');
		await until(fixture, () => {
			expect(find('submenu-popup')).not.toBeNull();
		});
		expect(host.changes.map((change) => change.open)).toEqual([true]);

		host.open.set(false);
		await until(fixture, () => {
			expect(host.changes.map((change) => change.open)).toEqual([true, false]);
		});
		await until(fixture, () => {
			expect(find('submenu-popup')).toBeNull();
		});
		expect(get('more').getAttribute('aria-expanded')).toBe('false');
		fixture.destroy();
	});
});
