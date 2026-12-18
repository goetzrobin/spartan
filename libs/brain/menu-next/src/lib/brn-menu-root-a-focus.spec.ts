import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnPopoverChangeDetails } from '@spartan-ng/brain/popover-next';
import { userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { find, focused, get, settle, until } from './brn-menu-testing.test';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [modal]="false" [open]="open()" (openChangeDetails)="onChange($event)">
			<button brnMenuTrigger data-testid="trigger">Toggle</button>
			<div brnMenuPopup *brnMenuPortal data-testid="menu">
				<div brnMenuItem data-testid="item">Item</div>
			</div>
		</div>
	`,
})
class IgnoresFocusOutHost {
	public readonly open = signal(false);

	public onChange(details: BrnPopoverChangeDetails): void {
		if (details.reason !== 'focus-out') this.open.set(details.open);
	}
}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu defaultOpen (openChangeDetails)="onChange($event)">
			<button brnMenuTrigger data-testid="trigger">Toggle</button>
			<div brnMenuPopup *brnMenuPortal data-testid="menu">
				<div brnMenuItem data-testid="item">Item</div>
			</div>
		</div>
	`,
})
class CancelsCloseHost {
	public onChange(details: BrnPopoverChangeDetails): void {
		if (!details.open) details.cancel();
	}
}

describe('BrnMenu root, a close it does not take', () => {
	it('returns focus on Escape after a controlled root ignores a Shift+Tab close [menu-1]', async () => {
		const fixture = TestBed.createComponent(IgnoresFocusOutHost);
		await settle(fixture);
		await userEvent.click(get('trigger'));
		await until(fixture, () => expect(focused()).toBe('menu'));

		await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
		await settle(fixture);
		expect(focused()).toBe('trigger');
		expect(get('trigger').getAttribute('aria-expanded')).toBe('true');

		await userEvent.keyboard('{ArrowDown}');
		await until(fixture, () => expect(focused()).toBe('item'));

		await userEvent.keyboard('{Escape}');
		await until(fixture, () => expect(find('menu')).toBeNull());
		expect(focused()).toBe('trigger');
		fixture.destroy();
	});

	it('keeps focus in the menu when a Shift+Tab close is canceled [menu-2]', async () => {
		const fixture = TestBed.createComponent(CancelsCloseHost);
		await settle(fixture);
		await until(fixture, () => expect(focused()).toBe('menu'));

		await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
		await settle(fixture);

		expect(focused()).toBe('menu');
		expect(get('trigger').getAttribute('aria-expanded')).toBe('true');
		fixture.destroy();
	});
});

const exitCss = `
	.brn-menu-root-a-exit { transition: transform 100ms ease-out, opacity 100ms ease-out !important; }
	.brn-menu-root-a-exit[data-ending-style] { opacity: 0; transform: scale(0.98); }
`;

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu>
			<button brnMenuTrigger data-testid="trigger">Toggle</button>
			<div brnMenuPopup *brnMenuPortal data-testid="menu" class="brn-menu-root-a-exit">
				<div brnMenuItem data-testid="item-1">Item 1</div>
				<div brnMenuItem data-testid="item-2">Item 2</div>
				<div brnMenuItem data-testid="item-3" disabled>Item 3</div>
				<ng-container brnSubmenu>
					<div brnSubmenuTrigger data-testid="submenu-trigger">Item 4</div>
					<div brnMenuPopup *brnMenuPortal data-testid="submenu">
						<div brnMenuItem data-testid="item-4_1">Item 4.1</div>
						<div brnMenuItem data-testid="item-4_2">Item 4.2</div>
					</div>
				</ng-container>
				<div brnMenuItem data-testid="item-5">Item 5</div>
			</div>
		</div>
	`,
})
class TestMenuHost {}

describe('BrnMenu root focus management', () => {
	const style = document.createElement('style');
	let fixture: ComponentFixture<TestMenuHost>;

	beforeAll(() => {
		style.textContent = exitCss;
		document.head.append(style);
	});

	afterAll(() => {
		style.remove();
	});

	beforeEach(async () => {
		fixture = TestBed.createComponent(TestMenuHost);
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('focuses the trigger after Escape when the closing menu receives mouseleave [menu-46]', async () => {
		await userEvent.click(get('trigger'));
		await until(fixture, () => expect(find('item-1')).not.toBeNull());
		await userEvent.hover(get('item-1'));
		await until(fixture, () => expect(focused()).toBe('item-1'));

		const menu = get('menu');
		await userEvent.keyboard('{Escape}');
		expect(menu.isConnected).toBe(true);
		expect(menu.hasAttribute('data-ending-style')).toBe(true);
		const positioner = menu.closest('[data-brn-popover-positioner]') ?? menu;
		for (const target of [positioner, menu]) {
			target.dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'mouse', relatedTarget: document.body }));
			target.dispatchEvent(new MouseEvent('mouseleave', { relatedTarget: document.body }));
		}

		await until(fixture, () => expect(find('menu')).toBeNull());
		expect(focused()).toBe('trigger');
	});

	it('does not close the parent menu when the Escape key is pressed while focus is outside the menus [menu-51]', async () => {
		get('trigger').focus();
		await userEvent.keyboard('{ArrowDown}');
		await until(fixture, () => expect(focused()).toBe('item-1'));

		await userEvent.keyboard('{ArrowDown}');
		await userEvent.keyboard('{ArrowDown}');
		await userEvent.keyboard('{ArrowDown}');
		await until(fixture, () => expect(focused()).toBe('submenu-trigger'));

		await userEvent.keyboard('{ArrowRight}');
		await until(fixture, () => expect(focused()).toBe('item-4_1'));

		get('item-4_1').blur();
		expect(document.activeElement).toBe(document.body);

		await userEvent.keyboard('{Escape}');
		await until(fixture, () => expect(find('submenu')).toBeNull());
		expect(find('menu')).not.toBeNull();
	});
});
