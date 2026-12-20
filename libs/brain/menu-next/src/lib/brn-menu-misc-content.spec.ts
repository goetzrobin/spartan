import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnTooltipImports } from '@spartan-ng/brain/tooltip-next';
import { userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { find, get, settle, until } from './brn-menu-testing.test';

function menus(): HTMLElement[] {
	return Array.from(document.querySelectorAll<HTMLElement>('[data-testid="menu"]'));
}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu>
			<button brnMenuTrigger data-testid="trigger">Open Menu</button>
			@if (useFirst()) {
				<div brnMenuPopup *brnMenuPortal data-testid="menu">
					<button brnMenuItem>First item</button>
				</div>
			} @else {
				<div brnMenuPopup *brnMenuPortal data-testid="menu">
					<button brnMenuItem>Second item</button>
				</div>
			}
		</div>
	`,
})
class SwapHost {
	public readonly useFirst = signal(true);
}

describe('BrnMenu content that changes', () => {
	let fixture: ComponentFixture<SwapHost>;
	let host: SwapHost;

	beforeEach(async () => {
		fixture = TestBed.createComponent(SwapHost);
		host = fixture.componentInstance;
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('shows the new content when it changes while the menu is closed [ngmenu-248]', async () => {
		get('trigger').click();
		await until(fixture, () => {
			expect(find('menu')?.textContent?.trim()).toBe('First item');
		});

		get('trigger').click();
		await until(fixture, () => {
			expect(find('menu')).toBeNull();
		});

		host.useFirst.set(false);
		await settle(fixture);

		get('trigger').click();
		await until(fixture, () => {
			expect(find('menu')?.textContent?.trim()).toBe('Second item');
		});
	});

	it('swaps the open menu to the new content when it changes while open [ngmenu-249]', async () => {
		get('trigger').click();
		await until(fixture, () => {
			expect(find('menu')?.textContent?.trim()).toBe('First item');
		});

		host.useFirst.set(false);

		await until(fixture, () => {
			expect(menus()).toHaveLength(1);
			expect(menus()[0]?.textContent?.trim()).toBe('Second item');
		});
	});
});

@Component({
	imports: [BrnMenuImports, BrnTooltipImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<span brnTooltip>
			<span brnMenu [modal]="false">
				<button brnTooltipTrigger brnMenuTrigger data-testid="button-a">Button A</button>
				<div brnMenuPopup *brnMenuPortal data-testid="menu-a">
					<button brnMenuItem>Item A1</button>
					<button brnMenuItem>Item A2</button>
				</div>
			</span>
			<span brnTooltipPopup *brnTooltipPortal>Tooltip A</span>
		</span>
		<span brnTooltip>
			<span brnMenu [modal]="false">
				<button brnTooltipTrigger brnMenuTrigger data-testid="button-b">Button B</button>
				<div brnMenuPopup *brnMenuPortal data-testid="menu-b">
					<button brnMenuItem>Item B1</button>
					<button brnMenuItem>Item B2</button>
				</div>
			</span>
			<span brnTooltipPopup *brnTooltipPortal>Tooltip B</span>
		</span>
	`,
})
class TooltipMenuHost {}

describe('BrnMenu on a button that also has a tooltip', () => {
	it('closes the first menu when the second button opens its own [ngmenu-243]', async () => {
		const fixture = TestBed.createComponent(TooltipMenuHost);
		await settle(fixture);

		await userEvent.click(get('button-a'));
		await until(fixture, () => {
			expect(find('menu-a')).not.toBeNull();
		});

		await userEvent.click(get('button-b'));
		await until(fixture, () => {
			expect(find('menu-b')).not.toBeNull();
			expect(find('menu-a')).toBeNull();
		});
		fixture.destroy();
	});
});
