import { NgComponentOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, type Type } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { page, userEvent } from 'vitest/browser';
import { BrnMenuImports, BrnMenuItem, BrnMenuPopup } from '../index';
import { get, settle, until } from './brn-menu-testing.test';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [modal]="false">
			<button brnMenuTrigger data-testid="trigger">Open Menu</button>
			<div brnMenuPopup *brnMenuPortal data-testid="menu">
				<button brnMenuItem>Item 1</button>
				<button brnMenuItem>Item 2</button>
			</div>
		</div>
	`,
})
class TemplateMenuHost {}

@Component({
	selector: 'brn-test-preset-menu',
	imports: [BrnMenuItem],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [BrnMenuPopup],
	template: `
		<button brnMenuItem>Preset Item 1</button>
		<button brnMenuItem>Preset Item 2</button>
	`,
})
class PresetMenu {}

@Component({
	imports: [BrnMenuImports, PresetMenu],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [modal]="false">
			<button brnMenuTrigger data-testid="trigger">Open Menu</button>
			<brn-test-preset-menu *brnMenuPortal data-testid="menu" />
		</div>
	`,
})
class HostDirectiveMenuHost {}

@Component({
	selector: 'brn-test-wrapped-menu',
	imports: [BrnMenuPopup, BrnMenuItem],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenuPopup data-testid="menu">
			<button brnMenuItem>Wrapped Item 1</button>
			<button brnMenuItem>Wrapped Item 2</button>
		</div>
	`,
})
class WrappedMenu {}

@Component({
	imports: [BrnMenuImports, WrappedMenu],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [modal]="false">
			<button brnMenuTrigger data-testid="trigger">Open Menu</button>
			<brn-test-wrapped-menu *brnMenuPortal data-testid="wrapper" />
		</div>
	`,
})
class WrappedMenuHost {}

@Component({
	imports: [BrnMenuImports, NgComponentOutlet],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [modal]="false">
			<button brnMenuTrigger data-testid="trigger">Open Menu</button>
			<ng-container *brnMenuPortal [ngComponentOutlet]="menu" />
		</div>
	`,
})
class ComponentClassMenuHost {
	public readonly menu = WrappedMenu;
}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [modal]="false" side="bottom" align="start">
			<button
				brnMenuTrigger
				data-testid="trigger"
				style="position: fixed; top: calc(100vh - 32px); left: 20px; width: 120px; height: 24px"
			>
				Open Menu
			</button>
			<div brnMenuPopup *brnMenuPortal data-testid="menu" style="width: 160px; height: 96px">
				<button brnMenuItem>Item 1</button>
				<button brnMenuItem>Item 2</button>
			</div>
		</div>
	`,
})
class FlippedMenuHost {}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [open]="true">
			<div brnMenuPopup></div>
		</div>
	`,
})
class MissingPortalHost {}

describe('BrnMenu popup outside its portal', () => {
	it('throws when rendered outside Menu.Portal [menu-461]', () => {
		expect(() => {
			const fixture = TestBed.createComponent(MissingPortalHost);
			fixture.detectChanges();
			fixture.destroy();
		}).toThrow(
			'BrnMenu: brnMenuPopup must be placed inside an element with *brnMenuPortal. ' +
				'The portal renders the popup in the overlay. ' +
				'Fix: put `brnMenuPopup` on the top-level element of the `*brnMenuPortal` template.',
		);
	});
});

describe('BrnMenu outlet element positioning', () => {
	let fixture: ComponentFixture<unknown>;

	beforeEach(async () => {
		await page.viewport(800, 600);
	});

	afterEach(() => {
		fixture.destroy();
	});

	async function openMenu(host: Type<unknown>): Promise<HTMLElement> {
		fixture = TestBed.createComponent(host);
		await settle(fixture);
		await userEvent.click(get('trigger'));
		await until(fixture, () => {
			expect(get('menu').hasAttribute('data-side')).toBe(true);
		});
		return get('menu');
	}

	function expectPositioned(menu: HTMLElement): void {
		expect(menu.getAttribute('role')).toBe('menu');
		expect(menu.getAttribute('data-side')).toBe('bottom');
		expect(menu.getAttribute('data-align')).toBe('center');
		const positioner = menu.closest('[data-brn-popover-positioner]');
		expect(positioner).not.toBeNull();
		expect(positioner?.getAttribute('data-side')).toBe('bottom');
	}

	it('should position the [ngpMenu] element for template-based menus [ngmenu-180]', async () => {
		expectPositioned(await openMenu(TemplateMenuHost));
	});

	it('should position the host element for hostDirective-based menus [ngmenu-181]', async () => {
		const menu = await openMenu(HostDirectiveMenuHost);
		expect(menu.tagName.toLowerCase()).toBe('brn-test-preset-menu');
		expectPositioned(menu);
	});

	it('should position the inner [ngpMenu] element for wrapped component menus [ngmenu-182]', async () => {
		expectPositioned(await openMenu(WrappedMenuHost));
		expect(get('wrapper').hasAttribute('data-side')).toBe(false);
		expect(get('wrapper').hasAttribute('role')).toBe(false);
	});

	it('should position the inner [ngpMenu] element when a component class is passed directly [ngmenu-183]', async () => {
		const menu = await openMenu(ComponentClassMenuHost);
		expect(menu.parentElement?.tagName.toLowerCase()).toBe('brn-test-wrapped-menu');
		expectPositioned(menu);
	});

	it('should set data-placement on the [ngpMenu] element for wrapped menus [ngmenu-184]', async () => {
		const menu = await openMenu(WrappedMenuHost);
		await until(fixture, () => {
			expect(menu.getAttribute('data-side')).toBeTruthy();
			expect(menu.getAttribute('data-align')).toBeTruthy();
		});
	});

	it('should update transform origin from the flipped placement [ngmenu-185]', async () => {
		const menu = await openMenu(FlippedMenuHost);
		await until(fixture, () => {
			expect(menu.getAttribute('data-side')).toBe('top');
			expect(menu.getAttribute('data-align')).toBe('start');
			expect(getComputedStyle(menu).getPropertyValue('--transform-origin')).toBe('0% calc(100% + 0px)');
		});
		const trigger = get('trigger').getBoundingClientRect();
		const box = menu.getBoundingClientRect();
		expect(Math.round(box.bottom)).toBe(Math.round(trigger.top));
		expect(Math.round(box.left)).toBe(Math.round(trigger.left));
	});
});
