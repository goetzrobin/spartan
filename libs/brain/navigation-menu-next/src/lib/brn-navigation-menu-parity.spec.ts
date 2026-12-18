import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnDialogImports } from '@spartan-ng/brain/dialog-next';
import { type BrnPopoverChangeDetails, BrnPopoverImports } from '@spartan-ng/brain/popover-next';
import { userEvent } from 'vitest/browser';
import { BrnNavigationMenuImports } from '../index';
import { find, focused, get, settle } from './brn-navigation-menu-testing.test';

@Component({
	imports: [BrnNavigationMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div data-testid="outer" (keydown)="escaped.push($event.key)">
			<nav
				brnNavigationMenu
				data-testid="root"
				[orientation]="orientation()"
				[delay]="delay()"
				[closeDelay]="closeDelay()"
				(valueChange)="values.push($event)"
				(openChangeDetails)="details($event)"
				style="display: block; width: max-content; margin: 40px 200px"
			>
				<ul brnNavigationMenuList data-testid="list" style="display: flex; gap: 8px; list-style: none; margin: 0">
					@if (productsShown()) {
						<li brnNavigationMenuItem value="products">
							<button brnNavigationMenuTrigger data-testid="products" [disabled]="productsDisabled()">Products</button>
							@if (alternative()) {
								<ng-template brnNavigationMenuContent>
									<p data-testid="alternative-content">Alternative</p>
								</ng-template>
							} @else {
								<ng-template brnNavigationMenuContent>
									<ul data-testid="products-content" style="margin: 0; padding: 8px; width: 200px">
										<li><a brnNavigationMenuLink href="#one" data-testid="one">One</a></li>
										<li><a brnNavigationMenuLink href="#two" data-testid="two">Two</a></li>
									</ul>
								</ng-template>
							}
						</li>
					}
					<li brnNavigationMenuItem value="docs">
						<button brnNavigationMenuTrigger data-testid="docs">Docs</button>
						<ng-template brnNavigationMenuContent>
							<ul data-testid="docs-content" style="margin: 0; padding: 8px; width: 260px">
								<li><a brnNavigationMenuLink href="#guide" data-testid="guide">Guide</a></li>
							</ul>
						</ng-template>
					</li>
					<li brnNavigationMenuItem>
						<a brnNavigationMenuLink href="#about" data-testid="about">About</a>
					</li>
				</ul>
				<div
					*brnNavigationMenuPortal
					brnNavigationMenuPopup
					data-testid="popup"
					style="display: block; background: white; border: 1px solid black"
				>
					<brn-navigation-menu-viewport />
				</div>
			</nav>
		</div>
		<button data-testid="after" style="position: fixed; right: 0; bottom: 0">After</button>
		<p data-testid="blank" style="position: fixed; left: 0; bottom: 0; margin: 0; padding: 8px">Blank</p>
	`,
})
class Host {
	public readonly orientation = signal<'horizontal' | 'vertical'>('horizontal');
	public readonly delay = signal(50);
	public readonly closeDelay = signal(50);
	public readonly productsShown = signal(true);
	public readonly productsDisabled = signal(false);
	public readonly alternative = signal(false);
	public readonly cancelOpen = signal(false);
	public readonly values: unknown[] = [];
	public readonly changes: string[] = [];
	public readonly escaped: string[] = [];

	public details(details: BrnPopoverChangeDetails): void {
		this.changes.push(`${details.open}:${details.reason}`);
		if (details.open && this.cancelOpen()) details.cancel();
	}
}

function pointer(id: string, type: string, pointerType: string): void {
	get(id).dispatchEvent(new PointerEvent(type, { pointerType, bubbles: type !== 'pointerenter', cancelable: true }));
}

describe('BrnNavigationMenu parity', () => {
	let fixture: ComponentFixture<Host>;
	let host: Host;

	beforeEach(async () => {
		fixture = TestBed.createComponent(Host);
		host = fixture.componentInstance;
		await settle(fixture);
	});

	afterEach(async () => {
		await userEvent.unhover(document.body);
		fixture.destroy();
	});

	async function press(keys: string): Promise<void> {
		await userEvent.keyboard(keys);
		await settle(fixture);
	}

	async function click(id: string): Promise<void> {
		await userEvent.click(get(id));
		await settle(fixture);
	}

	async function hover(id: string, ms = 120): Promise<void> {
		await userEvent.hover(get(id));
		await settle(fixture, ms);
	}

	async function leave(ms = 150): Promise<void> {
		await userEvent.hover(get('after'));
		await settle(fixture, ms);
	}

	async function focus(id: string): Promise<void> {
		get(id).focus();
		await settle(fixture);
	}

	async function touch(id: string): Promise<void> {
		pointer(id, 'pointerenter', 'touch');
		pointer(id, 'pointerdown', 'touch');
		pointer(id, 'pointerup', 'touch');
		get(id).dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 }));
		await settle(fixture);
	}

	describe('touch', () => {
		it('does not open when a touch pointer enters a trigger [nav-29]', async () => {
			pointer('products', 'pointerenter', 'touch');
			pointer('products', 'pointermove', 'touch');
			await settle(fixture, 150);
			expect(find('popup')).toBeNull();
			expect(get('products').getAttribute('aria-expanded')).toBe('false');
		});

		it('opens on a touch press [nav-31]', async () => {
			await touch('products');
			expect(find('products-content')).not.toBeNull();
			expect(get('products').getAttribute('aria-expanded')).toBe('true');
		});

		it('a disabled trigger does not open on a touch press [nav-58]', async () => {
			host.productsDisabled.set(true);
			await settle(fixture);
			await touch('products');
			expect(find('popup')).toBeNull();
		});

		it('a touch press on another trigger switches the content without closing [nav-37]', async () => {
			await click('products');
			await touch('docs');
			expect(find('products-content')).toBeNull();
			expect(find('docs-content')).not.toBeNull();
			expect(get('products').getAttribute('aria-expanded')).toBe('false');
			expect(get('docs').getAttribute('aria-expanded')).toBe('true');
			expect(host.changes).not.toContain('false:trigger-press');
		});

		it('opens on hover again after a touch press opened it and a press outside closed it [nav-32]', async () => {
			await touch('products');
			expect(find('popup')).not.toBeNull();
			await click('after');
			expect(find('popup')).toBeNull();
			await hover('docs');
			expect(find('docs-content')).not.toBeNull();
		});
	});

	describe('hover', () => {
		it('opens on hover again after a quick click, a hover switch and a leave [nav-34]', async () => {
			await hover('products', 80);
			expect(find('products-content')).not.toBeNull();
			await click('products');
			await hover('docs');
			expect(find('docs-content')).not.toBeNull();
			await leave();
			expect(find('popup')).toBeNull();
			await hover('products');
			expect(find('products-content')).not.toBeNull();
		});

		it('closes when the pointer leaves after a press on a link in a hover-opened popup [nav-35]', async () => {
			await hover('products');
			expect(find('products-content')).not.toBeNull();
			await hover('one', 20);
			pointer('one', 'pointerdown', 'mouse');
			await settle(fixture);
			expect(find('popup')).not.toBeNull();
			await leave();
			expect(find('popup')).toBeNull();
			expect(get('products').getAttribute('aria-expanded')).toBe('false');
		});

		it('opens at once when the delay is 0 [ngnav-15]', async () => {
			host.delay.set(0);
			await settle(fixture);
			await userEvent.hover(get('products'));
			await settle(fixture);
			expect(get('products').getAttribute('aria-expanded')).toBe('true');
		});

		it('entering the trigger again while the close delay runs keeps it open [ngnav-44]', async () => {
			host.closeDelay.set(300);
			await settle(fixture);
			await hover('products');
			await leave(100);
			expect(find('popup')).not.toBeNull();
			await hover('products', 400);
			expect(find('products-content')).not.toBeNull();
		});
	});

	describe('focus', () => {
		it('a press outside on a focusable element closes it and leaves focus there [nav-39]', async () => {
			await click('products');
			await click('after');
			expect(find('popup')).toBeNull();
			expect(focused()).toBe('after');
		});

		it('a press outside on an element that takes no focus closes it and does not return focus to the trigger', async () => {
			await click('products');
			expect(focused()).toBe('one');
			await click('blank');
			expect(find('popup')).toBeNull();
			expect(document.activeElement).toBe(document.body);
		});

		it('a press on the open trigger closes it and returns focus from the popup to the trigger', async () => {
			await click('products');
			expect(focused()).toBe('one');
			await click('products');
			expect(find('popup')).toBeNull();
			expect(focused()).toBe('products');
		});

		it('stays open when a link loses focus without a related target [nav-13]', async () => {
			await click('products');
			await focus('one');
			get('one').blur();
			await settle(fixture);
			expect(find('one')).not.toBeNull();
			expect(get('products').getAttribute('aria-expanded')).toBe('true');
		});
	});

	describe('list', () => {
		it('keeps the arrow keys it handles inside the list, and lets other keys through [nav-15]', async () => {
			host.orientation.set('vertical');
			await settle(fixture);
			await focus('products');
			get('products').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true, cancelable: true }));
			get('products').dispatchEvent(
				new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }),
			);
			expect(host.escaped).toEqual([]);
			get('docs').dispatchEvent(new KeyboardEvent('keydown', { key: 'PageDown', bubbles: true, cancelable: true }));
			expect(host.escaped).toEqual(['PageDown']);
		});

		it('moves from the focused trigger after an earlier item is removed [nav-16]', async () => {
			await focus('products');
			await press('{ArrowRight}');
			await press('{ArrowRight}');
			expect(focused()).toBe('about');
			host.productsShown.set(false);
			await settle(fixture);
			await press('{ArrowLeft}');
			expect(focused()).toBe('docs');
		});

		it('a click on a link is not cancelled [ngnav-30]', () => {
			const event = new MouseEvent('click', { bubbles: true, cancelable: true });
			const preventDefault = vi.spyOn(event, 'preventDefault');
			get('about').dispatchEvent(event);
			expect(preventDefault).not.toHaveBeenCalled();
			expect(event.defaultPrevented).toBe(false);
		});
	});

	describe('value', () => {
		it('does not open when openChangeDetails cancels the change [nav-47]', async () => {
			host.cancelOpen.set(true);
			await click('products');
			expect(host.changes).toContain('true:trigger-press');
			expect(host.changes.every((change) => change.startsWith('true:'))).toBe(true);
			expect(get('products').getAttribute('aria-expanded')).toBe('false');
			expect(find('popup')).toBeNull();
			expect(host.values).toEqual([]);
		});

		it('moving to another trigger with the keyboard does not emit, opening it emits once [nav-48]', async () => {
			await click('products');
			expect(host.values).toEqual(['products']);
			await focus('products');
			await press('{ArrowRight}');
			expect(focused()).toBe('docs');
			expect(host.values).toEqual(['products']);
			await press('{ArrowDown}');
			expect(host.values).toEqual(['products', 'docs']);
			expect(get('docs').getAttribute('aria-expanded')).toBe('true');
		});

		it('follows a change of orientation while open [ngnav-49]', async () => {
			await click('products');
			expect(get('popup').getAttribute('data-orientation')).toBe('horizontal');
			host.orientation.set('vertical');
			await settle(fixture);
			expect(get('popup').getAttribute('data-orientation')).toBe('vertical');
		});

		it('shows the new content when the content of the open item is replaced [ngnav-53]', async () => {
			await click('products');
			expect(find('products-content')).not.toBeNull();
			host.alternative.set(true);
			await settle(fixture);
			expect(find('products-content')).toBeNull();
			expect(find('alternative-content')).not.toBeNull();
			expect(get('popup').contains(get('alternative-content'))).toBe(true);
		});
	});
});

@Component({
	imports: [BrnNavigationMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<nav brnNavigationMenu (valueChange)="values.push($event)">
			<ul brnNavigationMenuList>
				<li brnNavigationMenuItem [value]="value()">
					<button brnNavigationMenuTrigger data-testid="trigger">Zero</button>
					<ng-template brnNavigationMenuContent>
						<a brnNavigationMenuLink href="#zero" data-testid="content">Zero link</a>
					</ng-template>
				</li>
			</ul>
			<div *brnNavigationMenuPortal brnNavigationMenuPopup><brn-navigation-menu-viewport /></div>
		</nav>
	`,
})
class FalsyHost {
	public readonly value = signal<unknown>(0);
	public readonly values: unknown[] = [];
}

describe('BrnNavigationMenu with a falsy item value', () => {
	it.each([0, '', false])('treats a falsy item value (%s) as a valid open value [nav-49]', async (value) => {
		const fixture = TestBed.createComponent(FalsyHost);
		fixture.componentInstance.value.set(value);
		await settle(fixture);
		await userEvent.click(get('trigger'));
		await settle(fixture);
		expect(fixture.componentInstance.values).toEqual([value]);
		expect(get('trigger').getAttribute('aria-expanded')).toBe('true');
		expect(find('content')).not.toBeNull();
		fixture.destroy();
	});
});

@Component({
	imports: [BrnNavigationMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<nav brnNavigationMenu>
			<ul brnNavigationMenuList>
				<li brnNavigationMenuItem>
					<button brnNavigationMenuTrigger data-testid="trigger">Trigger</button>
					<ng-template brnNavigationMenuContent>
						<button data-testid="action">Action</button>
					</ng-template>
				</li>
			</ul>
			<div *brnNavigationMenuPortal brnNavigationMenuPopup data-testid="popup">
				<brn-navigation-menu-viewport />
			</div>
		</nav>
		<button data-testid="after">After menu</button>
	`,
})
class TabHost {}

describe('BrnNavigationMenu tabbing', () => {
	let fixture: ComponentFixture<TabHost>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(TabHost);
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('closes after tabbing out of content that holds other tabbable elements than links [nav-71]', async () => {
		get('trigger').focus();
		await userEvent.click(get('trigger'));
		await settle(fixture);
		get('trigger').focus();
		await userEvent.keyboard('{Tab}');
		await settle(fixture);
		expect(focused()).toBe('action');
		await userEvent.keyboard('{Tab}');
		await settle(fixture);
		expect(focused()).toBe('after');
		expect(find('popup')).toBeNull();
		expect(get('trigger').getAttribute('aria-expanded')).toBe('false');
	});
});

@Component({
	imports: [BrnNavigationMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<nav brnNavigationMenu>
			<ul brnNavigationMenuList>
				<li brnNavigationMenuItem>
					<button brnNavigationMenuTrigger data-testid="trigger">Trigger</button>
					<ng-template brnNavigationMenuContent>
						<p>Content</p>
					</ng-template>
				</li>
			</ul>
			<div *brnNavigationMenuPortal brnNavigationMenuPopup data-testid="popup">Popup</div>
		</nav>
		<button data-testid="after">After menu</button>
	`,
})
class NoViewportHost {}

describe('BrnNavigationMenu without a viewport', () => {
	it('moves focus to the popup itself and keeps the menu open when Tab finds nothing to focus in it [nav-72]', async () => {
		const fixture = TestBed.createComponent(NoViewportHost);
		await settle(fixture);
		get('trigger').focus();
		await userEvent.click(get('trigger'));
		await settle(fixture);
		get('trigger').focus();
		await userEvent.keyboard('{Tab}');
		await settle(fixture);
		expect(focused()).toBe('popup');
		expect(get('trigger').getAttribute('aria-expanded')).toBe('true');
		await userEvent.keyboard('{Tab}');
		await settle(fixture);
		expect(focused()).toBe('after');
		expect(get('trigger').getAttribute('aria-expanded')).toBe('false');
		fixture.destroy();
	});
});

@Component({
	imports: [BrnNavigationMenuImports, BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover defaultOpen>
			<button brnPopoverTrigger>Open</button>
			<div *brnPopoverPortal brnPopoverPopup>
				<nav brnNavigationMenu data-testid="nav">
					<ul brnNavigationMenuList>
						<li brnNavigationMenuItem>
							<a brnNavigationMenuLink href="#destination" data-testid="link" (click)="go($event)">Destination</a>
						</li>
					</ul>
				</nav>
			</div>
		</div>
	`,
})
class InsidePopoverHost {
	public clicks = 0;

	public go(event: MouseEvent): void {
		event.preventDefault();
		this.clicks++;
	}
}

describe('BrnNavigationMenu inside another popup', () => {
	it('renders a navigation landmark with working links inside a popover [nav-75]', async () => {
		const fixture = TestBed.createComponent(InsidePopoverHost);
		await settle(fixture);
		expect(get('nav').tagName).toBe('NAV');
		expect(get('link').getAttribute('href')).toBe('#destination');
		await userEvent.click(get('link'));
		expect(fixture.componentInstance.clicks).toBe(1);
		fixture.destroy();
	});
});

@Component({
	imports: [BrnNavigationMenuImports, BrnPopoverImports, BrnDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<nav brnNavigationMenu style="display: block; width: max-content; margin: 40px 200px">
			<ul brnNavigationMenuList>
				<li brnNavigationMenuItem>
					<button brnNavigationMenuTrigger data-testid="trigger">Products</button>
					<ng-template brnNavigationMenuContent>
						<div style="padding: 8px; width: 240px">
							<div brnDialog>
								<button brnDialogTrigger data-testid="dialog-trigger">Open dialog</button>
								<div
									brnDialogPopup
									*brnDialogPortal
									data-testid="dialog-popup"
									style="position: fixed; top: 200px; left: 20px; z-index: 10"
								>
									<button data-testid="dialog-button">Dialog button</button>
								</div>
							</div>
							<div brnPopover>
								<button brnPopoverTrigger data-testid="popover-trigger">Open popover</button>
								<div brnPopoverPopup *brnPopoverPortal data-testid="popover-popup">
									<button data-testid="popover-button">Popover button</button>
								</div>
							</div>
						</div>
					</ng-template>
				</li>
			</ul>
			<div *brnNavigationMenuPortal brnNavigationMenuPopup data-testid="popup" style="background: white">
				<brn-navigation-menu-viewport />
			</div>
		</nav>
		<button data-testid="after" style="position: fixed; right: 0; bottom: 0">After</button>
	`,
})
class NestedPopupHost {}

describe('BrnNavigationMenu with popups in its content', () => {
	let fixture: ComponentFixture<NestedPopupHost>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(NestedPopupHost);
		await settle(fixture);
	});

	afterEach(async () => {
		await userEvent.unhover(document.body);
		fixture.destroy();
	});

	async function click(id: string): Promise<void> {
		await userEvent.click(get(id));
		await settle(fixture);
	}

	it('stays open when a press on a dialog trigger in a hover-opened popup opens the dialog [nav-76]', async () => {
		await userEvent.hover(get('trigger'));
		await settle(fixture, 150);
		expect(find('popup')).not.toBeNull();
		await click('dialog-trigger');
		await settle(fixture, 100);
		expect(find('dialog-popup')).not.toBeNull();
		expect(find('popup')).not.toBeNull();
		expect(get('trigger').getAttribute('aria-expanded')).toBe('true');
	});

	it('stays open while a dialog opened from its content is used [nav-77]', async () => {
		await click('trigger');
		await click('dialog-trigger');
		expect(find('dialog-popup')).not.toBeNull();
		await click('dialog-button');
		expect(find('dialog-popup')).not.toBeNull();
		expect(find('popup')).not.toBeNull();
		expect(get('trigger').getAttribute('aria-expanded')).toBe('true');
	});

	it('stays open while a popover opened from its content is used [nav-78]', async () => {
		await click('trigger');
		await click('popover-trigger');
		expect(find('popover-popup')).not.toBeNull();
		await click('popover-button');
		expect(find('popup')).not.toBeNull();
		expect(get('trigger').getAttribute('aria-expanded')).toBe('true');
	});
});

@Component({
	imports: [BrnNavigationMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div data-testid="scroller" style="height: 200px; overflow: auto">
			<div style="height: 100px"></div>
			<nav brnNavigationMenu>
				<ul brnNavigationMenuList>
					<li brnNavigationMenuItem>
						<button brnNavigationMenuTrigger data-testid="trigger">Products</button>
						<ng-template brnNavigationMenuContent><p>Content</p></ng-template>
					</li>
				</ul>
				<div *brnNavigationMenuPortal brnNavigationMenuPopup data-testid="popup">
					<brn-navigation-menu-viewport />
				</div>
			</nav>
			<div style="height: 1000px"></div>
		</div>
	`,
})
class ScrollHost {}

describe('BrnNavigationMenu in a scroll container', () => {
	it('flags the popup while its trigger is scrolled out of view [ngnav-54]', async () => {
		const fixture = TestBed.createComponent(ScrollHost);
		await settle(fixture);
		await userEvent.click(get('trigger'));
		await settle(fixture);
		expect(get('popup').parentElement?.hasAttribute('data-anchor-hidden')).toBe(false);
		get('scroller').scrollTop = 600;
		await settle(fixture, 50);
		expect(get('popup').parentElement?.hasAttribute('data-anchor-hidden')).toBe(true);
		get('scroller').scrollTop = 0;
		await settle(fixture, 50);
		expect(get('popup').parentElement?.hasAttribute('data-anchor-hidden')).toBe(false);
		fixture.destroy();
	});
});
