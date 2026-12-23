import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnPopoverImports } from '@spartan-ng/brain/popover-next';
import { userEvent } from 'vitest/browser';
import { BrnNavigationMenuImports } from '../index';
import { find, get, settle } from './brn-navigation-menu-testing.test';

@Component({
	selector: 'brn-test-inline-menu',
	imports: [BrnNavigationMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnNavigationMenu [defaultValue]="opens()">
			<ul brnNavigationMenuList style="list-style: none">
				<li brnNavigationMenuItem value="one">
					<button brnNavigationMenuTrigger data-testid="trigger">One</button>
					<ng-template brnNavigationMenuContent>
						<div data-testid="content" style="padding: 8px"><button data-testid="button">Button</button></div>
					</ng-template>
				</li>
				@if (second()) {
					<li brnNavigationMenuItem value="two">
						<button brnNavigationMenuTrigger data-testid="second-trigger">Two</button>
						<ng-template brnNavigationMenuContent>Two</ng-template>
					</li>
				}
			</ul>
			<brn-navigation-menu-viewport />
		</div>
	`,
})
class InlineMenu {
	public readonly opens = input<string | null>(null);
	public readonly second = input(false);
}

@Component({
	imports: [BrnNavigationMenuImports, InlineMenu],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<nav brnNavigationMenu>
			<ul brnNavigationMenuList style="list-style: none">
				<li brnNavigationMenuItem value="outer">
					<button brnNavigationMenuTrigger data-testid="outer-trigger">Outer</button>
					<ng-template brnNavigationMenuContent>
						<div data-testid="outer-content" style="width: 300px">
							<brn-test-inline-menu [second]="true" />
							<button data-testid="outer-last">Last</button>
						</div>
					</ng-template>
				</li>
			</ul>
			<div *brnNavigationMenuPortal brnNavigationMenuPopup><brn-navigation-menu-viewport /></div>
		</nav>
	`,
})
class Nested {}

@Component({
	imports: [BrnNavigationMenuImports, BrnPopoverImports, InlineMenu],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover>
			<button brnPopoverTrigger data-testid="popover-trigger">Open</button>
			<div *brnPopoverPortal brnPopoverPopup data-testid="popover"><brn-test-inline-menu /></div>
		</div>
	`,
})
class InPopover {}

@Component({
	imports: [BrnNavigationMenuImports, InlineMenu],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="before">Before</button>
		<brn-test-inline-menu opens="one" />
		<button data-testid="after">After</button>
		<p data-testid="elsewhere" style="position: fixed; right: 0; bottom: 0">Elsewhere</p>
	`,
})
class Root {}

describe('BrnNavigationMenu, an inline menu and the keys, presses and pointer moves on it', () => {
	let fixture: ComponentFixture<unknown>;
	const click = async (id: string) => {
		await userEvent.click(get(id));
		await settle(fixture, 100);
	};
	const key = async (keys: string) => {
		await userEvent.keyboard(keys);
		await settle(fixture, 150);
	};
	const start = async (host: new () => unknown) => {
		fixture = TestBed.createComponent(host);
		await settle(fixture);
	};
	afterEach(async () => {
		await userEvent.unhover(document.body);
		fixture.destroy();
	});

	it('Escape in an inline menu that opened after the menu around it closes the outer menu', async () => {
		await start(Nested);
		await click('outer-trigger');
		await click('trigger');
		expect(find('content')).not.toBeNull();
		await key('{Escape}');
		expect(find('outer-content')).toBeNull();
	});
	it('Escape in an inline menu that opened in a popover closes the popover', async () => {
		await start(InPopover);
		await click('popover-trigger');
		await click('trigger');
		expect(find('content')).not.toBeNull();
		await key('{Escape}');
		expect(find('popover')).toBeNull();
	});
	it('Shift+Tab from the open trigger moves on and keeps the menu open', async () => {
		await start(Root);
		get('trigger').focus();
		await key('{Shift>}{Tab}{/Shift}');
		expect([find('content') !== null, document.activeElement?.getAttribute('data-testid')]).toEqual([true, 'before']);
	});
	it('a press on the open trigger keeps the menu open', async () => {
		await start(Root);
		await click('trigger');
		expect(find('content')).not.toBeNull();
	});
	it('the pointer leaving the trigger keeps the menu open', async () => {
		await start(Root);
		await userEvent.hover(get('trigger'));
		await settle(fixture, 100);
		await userEvent.hover(get('elsewhere'));
		await settle(fixture, 400);
		expect(find('content')).not.toBeNull();
	});
	it('Tab from the open trigger moves on when the content holds nothing to focus', async () => {
		await start(Root);
		get('button').remove();
		get('trigger').focus();
		await key('{Tab}');
		expect(document.activeElement?.getAttribute('data-testid')).toBe('after');
		expect(find('content')).not.toBeNull();
	});

	it('Tab from the last element of the content goes to the element after the menu and closes it', async () => {
		await start(Root);
		get('button').focus();
		await key('{Tab}');
		expect(document.activeElement?.getAttribute('data-testid')).toBe('after');
		expect(find('content')).toBeNull();
	});

	it('Tab from the last element of a nested content keeps the nested menu open', async () => {
		await start(Nested);
		await click('outer-trigger');
		await click('trigger');
		get('button').focus();
		await key('{Tab}');
		expect(document.activeElement?.getAttribute('data-testid')).toBe('outer-last');
		expect(find('content')).not.toBeNull();
	});

	it('Tab from the open trigger of a nested menu reaches a plain button in its content', async () => {
		await start(Nested);
		await click('outer-trigger');
		await click('trigger');
		get('trigger').focus();
		await key('{Tab}');
		expect(document.activeElement?.getAttribute('data-testid')).toBe('button');
	});

	it('Tab from the open trigger reaches a plain button in the content', async () => {
		await start(Root);
		get('trigger').focus();
		await key('{Tab}');
		expect(document.activeElement?.getAttribute('data-testid')).toBe('button');
	});
});
