import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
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
						<div data-testid="content" style="padding: 8px">
							<button style="display: none">Hidden</button>
							@if (link()) {
								<a brnNavigationMenuLink href="#link" data-testid="link">Link</a>
							}
							<button data-testid="button">Button</button>
						</div>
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
	public readonly link = input(false);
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

@Component({
	imports: [BrnNavigationMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="before">Before</button>
		<nav brnNavigationMenu defaultValue="one">
			<ul brnNavigationMenuList style="list-style: none">
				<li brnNavigationMenuItem value="one">
					<button brnNavigationMenuTrigger data-testid="trigger">One</button>
					<ng-template brnNavigationMenuContent>
						<div style="padding: 8px">
							<button data-testid="first">First</button>
							<a brnNavigationMenuLink href="#link" data-testid="link">Link</a>
						</div>
					</ng-template>
				</li>
				<li brnNavigationMenuItem>
					<a brnNavigationMenuLink href="#docs" data-testid="docs">Docs</a>
				</li>
			</ul>
			<button data-testid="search">Search</button>
			<brn-navigation-menu-viewport />
		</nav>
		<button data-testid="after">After</button>
	`,
})
class LinkInList {}

@Component({
	imports: [BrnNavigationMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<nav brnNavigationMenu defaultValue="one">
			<ul brnNavigationMenuList style="list-style: none">
				<li brnNavigationMenuItem value="one">
					<button brnNavigationMenuTrigger data-testid="trigger">One</button>
					<button *brnNavigationMenuContent data-testid="first">First</button>
				</li>
			</ul>
			<brn-navigation-menu-viewport data-testid="viewport" />
			<button data-testid="search">Search</button>
		</nav>
		<button data-testid="after">After</button>
	`,
})
class ButtonAfterPanel {}

@Component({
	imports: [InlineMenu],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="before">Before</button>
		<brn-test-inline-menu opens="one" [second]="true" [link]="link()" />
		<button data-testid="after">After</button>
	`,
})
class TwoItems {
	public readonly link = signal(false);
}

@Component({
	imports: [BrnPopoverImports, InlineMenu],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover [modal]="false">
			<button brnPopoverTrigger data-testid="popover-trigger">Open</button>
			<div *brnPopoverPortal brnPopoverPopup data-testid="popover">
				<brn-test-inline-menu opens="one" [second]="second()" />
			</div>
		</div>
		<button data-testid="after">After</button>
	`,
})
class LastInPopover {
	public readonly second = signal(false);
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
						<brn-test-inline-menu opens="one" [second]="true" />
					</ng-template>
				</li>
				<li brnNavigationMenuItem value="other">
					<button brnNavigationMenuTrigger data-testid="outer-second">Other</button>
					<ng-template brnNavigationMenuContent>Other</ng-template>
				</li>
			</ul>
			<div *brnNavigationMenuPortal brnNavigationMenuPopup><brn-navigation-menu-viewport /></div>
		</nav>
	`,
})
class TwoOuterItems {}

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

	it('differs from Base UI (NavigationMenuTrigger.tsx:404-406): Tab out of the menu keeps it open', async () => {
		await start(Root);
		get('button').focus();
		await key('{Tab}');
		expect(document.activeElement?.getAttribute('data-testid')).toBe('after');
		expect(find('content')).not.toBeNull();
	});

	it('Tab from the last element of a nested content keeps the nested menu open', async () => {
		await start(Nested);
		await click('outer-trigger');
		await click('trigger');
		get('button').focus();
		await key('{Tab}');
		expect(document.activeElement?.getAttribute('data-testid')).toBe('second-trigger');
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

	const focused = () => document.activeElement?.getAttribute('data-testid');
	const walk = async (from: string, steps: number, keys = '{Tab}'): Promise<unknown[]> => {
		get(from).focus();
		const visited: unknown[] = [];
		for (let index = 0; index < steps; index++) {
			await key(keys);
			visited.push(focused());
		}
		return visited;
	};

	it.each([
		{ link: false, order: ['button', 'second-trigger', 'after'] },
		{ link: true, order: ['link', 'button', 'second-trigger', 'after'] },
	])(
		'Tab goes through the panel, the next trigger and out of the menu, with a link: $link',
		async ({ link, order }) => {
			const host = TestBed.createComponent(TwoItems);
			fixture = host;
			host.componentInstance.link.set(link);
			await settle(fixture);
			expect(await walk('trigger', order.length)).toEqual(order);
			expect(find('content')).not.toBeNull();
		},
	);

	it('Tab from the open trigger reaches the panel after the pointer passed over it', async () => {
		await start(TwoItems);
		await userEvent.hover(get('trigger'));
		await settle(fixture, 100);
		await userEvent.hover(get('after'));
		await settle(fixture, 400);
		expect(await walk('trigger', 1)).toEqual(['button']);
	});

	it.each([
		{ second: false, order: ['button', 'after'] },
		{ second: true, order: ['button', 'second-trigger', 'after'] },
	])('Tab leaves through the popover that holds the menu, with a second item: $second', async ({ second, order }) => {
		const host = TestBed.createComponent(LastInPopover);
		fixture = host;
		host.componentInstance.second.set(second);
		await settle(fixture);
		await click('popover-trigger');
		expect(await walk('trigger', order.length)).toEqual(order);
		await expect.poll(() => find('popover')).toBeNull();
	});

	it('Tab from an open nested trigger reaches its panel when the outer menu has a next trigger', async () => {
		await start(TwoOuterItems);
		await click('outer-trigger');
		expect(await walk('trigger', 1)).toEqual(['button']);
	});

	const back = '{Shift>}{Tab}{/Shift}';

	it('Tab passes a link in the list and an element before the viewport, and gets out', async () => {
		await start(LinkInList);
		expect(await walk('trigger', 5)).toEqual(['first', 'link', 'docs', 'search', 'after']);
	});

	it('Shift+Tab goes the same way back once Tab passed the panel', async () => {
		await start(LinkInList);
		await walk('trigger', 4);
		expect(await walk('search', 5, back)).toEqual(['docs', 'link', 'first', 'trigger', 'before']);
	});

	it('Shift+Tab from after the menu reaches the panel again', async () => {
		await start(LinkInList);
		await walk('trigger', 5);
		expect(await walk('after', 1, back)).toEqual(['link']);
	});

	it('Tab reaches a passed panel again once the focus is back on its trigger', async () => {
		await start(LinkInList);
		await walk('trigger', 3);
		expect(await walk('trigger', 2)).toEqual(['first', 'link']);
	});

	it('Tab onto a button after the panel leaves the panel reachable', async () => {
		await start(ButtonAfterPanel);
		expect(await walk('trigger', 2)).toEqual(['first', 'search']);
		expect(get('viewport').inert).toBe(false);
		expect(await walk('search', 1)).toEqual(['after']);
	});

	it('the panel takes the pointer again after the focus left the menu', async () => {
		await start(LinkInList);
		await walk('trigger', 5);
		await click('first');
		expect(focused()).toBe('first');
	});

	it('Shift+Tab from the open trigger moves on after the pointer passed over it', async () => {
		await start(TwoItems);
		await userEvent.hover(get('trigger'));
		await settle(fixture, 100);
		await userEvent.hover(get('after'));
		await settle(fixture, 400);
		expect(await walk('trigger', 1, back)).toEqual(['before']);
	});

	it('Shift+Tab from the first trigger goes to the trigger of the popover that holds the menu', async () => {
		await start(LastInPopover);
		await click('popover-trigger');
		expect(await walk('trigger', 1, back)).toEqual(['popover-trigger']);
	});

	it('Tab from the last nested trigger goes to the next outer trigger and keeps the outer menu open', async () => {
		await start(TwoOuterItems);
		await click('outer-trigger');
		expect(await walk('trigger', 3)).toEqual(['button', 'second-trigger', 'outer-second']);
		expect(find('content')).not.toBeNull();
	});
});
