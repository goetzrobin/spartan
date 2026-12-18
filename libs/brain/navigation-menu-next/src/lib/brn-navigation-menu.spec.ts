import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { itemAt } from '@spartan-ng/brain/testing';
import { userEvent } from 'vitest/browser';
import { BrnNavigationMenuImports } from '../index';
import { find, focused, get, settle } from './brn-navigation-menu-testing.test';

@Component({
	imports: [BrnNavigationMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="before">Before</button>
		<nav
			brnNavigationMenu
			aria-label="Main"
			data-testid="root"
			[orientation]="orientation()"
			[delay]="delay()"
			[closeDelay]="closeDelay()"
			[keepMounted]="keepMounted()"
			[attr.dir]="dir()"
			(valueChange)="values.push($event)"
			(openChange)="log.push('open:' + $event)"
			style="display: block; width: max-content; margin: 40px 200px"
		>
			<ul
				brnNavigationMenuList
				data-testid="list"
				[loopFocus]="loop()"
				[style.flex-direction]="orientation() === 'vertical' ? 'column' : 'row'"
				style="display: flex; gap: 8px; list-style: none; margin: 0; padding: 0"
			>
				<li brnNavigationMenuItem value="products" data-testid="products-item">
					<button brnNavigationMenuTrigger data-testid="products" [disabled]="productsDisabled()">
						Products
						<span brnNavigationMenuIcon data-testid="products-icon">v</span>
					</button>
					<ng-template brnNavigationMenuContent>
						<ul data-testid="products-content" style="margin: 0; padding: 8px; width: 200px">
							<li><a brnNavigationMenuLink href="#one" data-testid="one">One</a></li>
							<li><a brnNavigationMenuLink href="#two" data-testid="two" closeOnClick>Two</a></li>
						</ul>
					</ng-template>
				</li>
				<li brnNavigationMenuItem value="docs">
					<button brnNavigationMenuTrigger data-testid="docs" [disabled]="docsDisabled()">Docs</button>
					<ng-template brnNavigationMenuContent>
						<ul data-testid="docs-content" style="margin: 0; padding: 8px; width: 260px">
							<li><a brnNavigationMenuLink href="#guide" data-testid="guide">Guide</a></li>
						</ul>
					</ng-template>
				</li>
				<li brnNavigationMenuItem>
					<a brnNavigationMenuLink href="#about" data-testid="about" [active]="aboutActive()">About</a>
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
		<button data-testid="after" style="position: fixed; right: 0; bottom: 0">After</button>
	`,
})
class Host {
	public readonly orientation = signal<'horizontal' | 'vertical'>('horizontal');
	public readonly loop = signal(false);
	public readonly delay = signal(50);
	public readonly closeDelay = signal(50);
	public readonly keepMounted = signal(false);
	public readonly productsDisabled = signal(false);
	public readonly docsDisabled = signal(false);
	public readonly aboutActive = signal(false);
	public readonly dir = signal<'ltr' | 'rtl' | null>(null);
	public readonly values: unknown[] = [];
	public readonly log: string[] = [];
}

function orphan(template: string): () => unknown {
	@Component({ imports: [BrnNavigationMenuImports], changeDetection: ChangeDetectionStrategy.OnPush, template })
	class Orphan {}
	return () => TestBed.createComponent(Orphan);
}

describe('BrnNavigationMenu', () => {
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

	async function escapeHandled(): Promise<boolean> {
		const seen: KeyboardEvent[] = [];
		const record = (event: KeyboardEvent) => seen.push(event);
		document.addEventListener('keydown', record);
		await press('{Escape}');
		document.removeEventListener('keydown', record);
		expect(seen.length).toBe(1);
		return itemAt(seen, 0, 'seen').defaultPrevented;
	}

	describe('semantics', () => {
		it('is a navigation landmark whose triggers are plain buttons, without menu roles or aria-orientation [nav-19]', () => {
			expect(get('root').tagName).toBe('NAV');
			expect(get('root').getAttribute('role')).toBeNull();
			expect(get('root').getAttribute('aria-orientation')).toBeNull();
			expect(get('list').getAttribute('role')).toBeNull();
			expect(get('list').getAttribute('aria-orientation')).toBeNull();
			expect(get('products').getAttribute('role')).toBeNull();
			expect(get('products').getAttribute('aria-haspopup')).toBeNull();
		});

		it('puts data-orientation on the root and the list and follows the input [ngnav-2]', async () => {
			expect(get('root').getAttribute('data-orientation')).toBe('horizontal');
			expect(get('list').getAttribute('data-orientation')).toBe('horizontal');
			host.orientation.set('vertical');
			await settle(fixture);
			expect(get('root').getAttribute('data-orientation')).toBe('vertical');
			expect(get('list').getAttribute('data-orientation')).toBe('vertical');
		});

		it('the trigger says whether its content is open and names the popup it controls [ngnav-6, ngnav-12, ngnav-38, old-nav-1, old-nav-2, old-nav-22]', async () => {
			expect(get('products').getAttribute('aria-expanded')).toBe('false');
			expect(get('products').getAttribute('aria-controls')).toBeNull();
			expect(get('products').hasAttribute('data-popup-open')).toBe(false);
			await click('products');
			expect(get('products').getAttribute('aria-expanded')).toBe('true');
			expect(get('products').getAttribute('aria-controls')).toBe(get('popup').id);
			expect(get('products').hasAttribute('data-popup-open')).toBe(true);
			expect(get('docs').getAttribute('aria-expanded')).toBe('false');
		});

		it('the popup is a group with data-open, and the icon of the open item carries data-popup-open [nav-95, ngnav-39, ngnav-48]', async () => {
			expect(get('products-icon').getAttribute('aria-hidden')).toBe('true');
			await click('products');
			expect(get('popup').getAttribute('role')).toBe('group');
			expect(get('popup').hasAttribute('data-open')).toBe(true);
			expect(get('popup').getAttribute('data-orientation')).toBe('horizontal');
			expect(get('products-icon').hasAttribute('data-popup-open')).toBe(true);
		});

		it('an active link has aria-current="page" and data-active, another link has neither [nav-11, nav-12, ngnav-7, ngnav-27]', async () => {
			expect(get('about').getAttribute('aria-current')).toBeNull();
			expect(get('about').hasAttribute('data-active')).toBe(false);
			host.aboutActive.set(true);
			await settle(fixture);
			expect(get('about').getAttribute('aria-current')).toBe('page');
			expect(get('about').getAttribute('data-active')).toBe('');
		});

		it('a part outside the part it needs throws an error that names both [nav-8, nav-14]', () => {
			expect(orphan('<ul brnNavigationMenuList></ul>')).toThrow(
				'BrnNavigationMenu: brnNavigationMenuList must be placed inside an element with brnNavigationMenu.',
			);
			expect(orphan('<li brnNavigationMenuItem></li>')).toThrow(
				'BrnNavigationMenu: brnNavigationMenuItem must be placed inside an element with brnNavigationMenu.',
			);
			expect(orphan('<nav brnNavigationMenu><span brnNavigationMenuIcon></span></nav>')).toThrow(
				'BrnNavigationMenu: brnNavigationMenuIcon must be placed inside an element with brnNavigationMenuItem.',
			);
			expect(orphan('<nav brnNavigationMenu><button brnNavigationMenuTrigger></button></nav>')).toThrow(
				'BrnNavigationMenu: brnNavigationMenuTrigger must be placed inside an element with brnNavigationMenuItem.',
			);
		});
	});

	describe('press', () => {
		it('opens on click, shows the content of that item and closes on a second click [nav-28, ngnav-9, ngnav-10, old-nav-4]', async () => {
			expect(find('popup')).toBeNull();
			await click('products');
			expect(find('products-content')).not.toBeNull();
			expect(find('docs-content')).toBeNull();
			await click('products');
			expect(find('popup')).toBeNull();
		});

		it('a click on another trigger switches the content without closing [nav-36, ngnav-25]', async () => {
			await click('products');
			await click('docs');
			expect(find('popup')).not.toBeNull();
			expect(find('products-content')).toBeNull();
			expect(find('docs-content')).not.toBeNull();
			expect(get('products').getAttribute('aria-expanded')).toBe('false');
			expect(get('docs').getAttribute('aria-expanded')).toBe('true');
			expect(host.log).not.toContain('open:false');
		});

		it('emits valueChange with the value of the open item, and null when it closes [nav-46, ngnav-24, ngnav-26]', async () => {
			await click('products');
			await click('docs');
			await press('{Escape}');
			expect(host.values).toEqual(['products', 'docs', null]);
		});

		it('reports the direction of a switch on the popup [nav-30]', async () => {
			await click('products');
			expect(get('popup').getAttribute('data-activation-direction')).toBeNull();
			await click('docs');
			expect(get('popup').getAttribute('data-activation-direction')).toBe('right');
			await click('products');
			expect(get('popup').getAttribute('data-activation-direction')).toBe('left');
		});

		it('a disabled trigger does not open on click, hover or the keyboard [nav-56, nav-57, nav-59, nav-121, ngnav-11, ngnav-21, ngnav-31, ngnav-32, ngnav-33]', async () => {
			expect(get('products').hasAttribute('data-disabled')).toBe(false);
			host.productsDisabled.set(true);
			await settle(fixture);
			expect(get('products').hasAttribute('data-disabled')).toBe(true);
			expect((get('products') as HTMLButtonElement).disabled).toBe(true);
			await userEvent.click(get('products'), { force: true });
			await settle(fixture);
			expect(find('popup')).toBeNull();
			await hover('products');
			expect(find('popup')).toBeNull();
			for (const key of ['ArrowDown', 'Enter', ' ']) {
				get('products').dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
				await settle(fixture);
				expect(find('popup'), key).toBeNull();
			}
		});

		it('a link with closeOnClick closes the menu, another link leaves it open [nav-9, nav-10]', async () => {
			await click('products');
			get('one').addEventListener('click', (event) => event.preventDefault(), { once: true });
			await click('one');
			expect(find('popup')).not.toBeNull();
			get('two').addEventListener('click', (event) => event.preventDefault(), { once: true });
			await click('two');
			expect(find('popup')).toBeNull();
		});

		it('keeps one popup and renders the content of the open item inside it when the trigger changes [nav-6]', async () => {
			await click('products');
			const popup = get('popup');
			expect(popup.contains(get('products-content'))).toBe(true);
			await click('docs');
			expect(get('popup')).toBe(popup);
			expect(popup.contains(get('docs-content'))).toBe(true);
		});

		it('closes without returning focus to the trigger when focus moves outside [nav-41]', async () => {
			await focus('products');
			await press('{Enter}');
			await focus('after');
			expect(find('popup')).toBeNull();
			expect(focused()).toBe('after');
		});

		it('a press outside closes it', async () => {
			await click('products');
			await click('after');
			expect(find('popup')).toBeNull();
		});
	});

	describe('hover', () => {
		it('opens on hover with the mouse after the delay and closes after the pointer leaves [nav-21, ngnav-13, ngnav-14]', async () => {
			await hover('products');
			expect(find('products-content')).not.toBeNull();
			await leave();
			expect(find('popup')).toBeNull();
		});

		it('hovering another trigger switches the content, and the popup stays open while the pointer is on it', async () => {
			await hover('products');
			await hover('docs');
			expect(find('docs-content')).not.toBeNull();
			expect(find('products-content')).toBeNull();
			await hover('guide', 200);
			expect(find('popup')).not.toBeNull();
		});

		it('respects delay and closeDelay [nav-54, nav-55]', async () => {
			host.delay.set(400);
			host.closeDelay.set(400);
			await settle(fixture);
			await hover('products', 150);
			expect(find('popup')).toBeNull();
			await settle(fixture, 400);
			expect(find('popup')).not.toBeNull();
			await leave(150);
			expect(find('popup')).not.toBeNull();
			await settle(fixture, 400);
			expect(find('popup')).toBeNull();
		});

		it('does not move focus when it opens on hover, and does not return focus to the trigger when it closes [nav-40]', async () => {
			await focus('before');
			await hover('products');
			expect(focused()).toBe('before');
			await leave();
			expect(find('popup')).toBeNull();
			expect(focused()).toBe('before');
		});

		it('a click right after hover opened it keeps it open, a later click closes it [nav-42, nav-43]', async () => {
			await hover('products', 80);
			expect(find('popup')).not.toBeNull();
			await click('products');
			expect(find('popup')).not.toBeNull();
			await leave();
			expect(find('popup')).not.toBeNull();
			await click('products');
			expect(find('popup')).toBeNull();
		});

		it('leaving before the delay ends does not open it [ngnav-45]', async () => {
			host.delay.set(300);
			await settle(fixture);
			await hover('products', 50);
			await leave(400);
			expect(find('popup')).toBeNull();
		});
	});

	describe('keyboard', () => {
		it('ArrowRight and ArrowLeft move between the triggers and links of the list without wrapping, Home and End jump', async () => {
			await focus('products');
			await press('{ArrowRight}');
			expect(focused()).toBe('docs');
			await press('{ArrowRight}');
			expect(focused()).toBe('about');
			await press('{ArrowRight}');
			expect(focused()).toBe('about');
			await press('{Home}');
			expect(focused()).toBe('products');
			await press('{ArrowLeft}');
			expect(focused()).toBe('products');
			await press('{End}');
			expect(focused()).toBe('about');
			expect(find('popup')).toBeNull();
		});

		it('wraps when the list has loopFocus [ngnav-47]', async () => {
			host.loop.set(true);
			await settle(fixture);
			await focus('about');
			await press('{ArrowRight}');
			expect(focused()).toBe('products');
			await press('{ArrowLeft}');
			expect(focused()).toBe('about');
		});

		it('Enter, Space and ArrowDown open the content and keep focus on the trigger [ngnav-16, ngnav-17, ngnav-18, ngnav-19, old-nav-10, old-nav-12, nav-123]', async () => {
			for (const key of ['{Enter}', ' ', '{ArrowDown}']) {
				await focus('products');
				await press(key);
				await new Promise<void>((resolve) => {
					requestAnimationFrame(() => {
						resolve();
					});
				});
				expect(find('products-content'), key).not.toBeNull();
				expect(focused(), key).toBe('products');
				await press('{Escape}');
				expect(find('popup'), key).toBeNull();
			}
		});

		it('ArrowDown or Tab on the open trigger then moves focus to the first link [old-nav-10, old-nav-12]', async () => {
			for (const key of ['{ArrowDown}', '{Tab}']) {
				await focus('products');
				await press('{Enter}');
				expect(focused(), key).toBe('products');
				await press(key);
				expect(focused(), key).toBe('one');
				await press('{Escape}');
				expect(find('popup'), key).toBeNull();
			}
		});

		it('Escape closes it and returns focus to the trigger [nav-38, ngnav-20, ngnav-42, old-nav-5]', async () => {
			await focus('docs');
			await press('{Enter}');
			await press('{Escape}');
			expect(find('popup')).toBeNull();
			expect(focused()).toBe('docs');
		});

		it('Escape on the open trigger closes the menu and marks the event handled [old-nav-6]', async () => {
			await click('products');
			await focus('products');
			expect(await escapeHandled()).toBe(true);
			expect(find('popup')).toBeNull();
			expect(get('products').getAttribute('aria-expanded')).toBe('false');
		});

		it('Escape on another trigger closes the open item and marks the event handled [old-nav-7]', async () => {
			await click('products');
			await focus('docs');
			expect(find('popup')).not.toBeNull();
			expect(await escapeHandled()).toBe(true);
			expect(find('popup')).toBeNull();
			expect(get('products').getAttribute('aria-expanded')).toBe('false');
		});

		it('Escape while the menu is closed is left to outer handlers [old-nav-8]', async () => {
			await focus('products');
			expect(await escapeHandled()).toBe(false);
			expect(focused()).toBe('products');
		});

		it('Escape after a hover open closes it and returns focus from the content to the trigger [old-nav-28]', async () => {
			await hover('products');
			await focus('one');
			await press('{Escape}');
			expect(find('popup')).toBeNull();
			expect(focused()).toBe('products');
		});

		it('in a vertical menu ArrowRight on the open trigger moves focus to the first link [old-nav-11, old-nav-13]', async () => {
			host.orientation.set('vertical');
			await settle(fixture);
			await click('products');
			await focus('products');
			await press('{ArrowRight}');
			expect(focused()).toBe('one');
			await press('{Escape}');
			expect(focused()).toBe('products');
			await press('{ArrowRight}');
			await new Promise((resolve) => requestAnimationFrame(resolve));
			expect(find('products-content')).not.toBeNull();
			expect(focused()).toBe('products');
			await press('{ArrowRight}');
			expect(focused()).toBe('one');
		});

		it('in a vertical menu ArrowDown moves and ArrowRight opens [ngnav-22, ngnav-23]', async () => {
			host.orientation.set('vertical');
			await settle(fixture);
			await focus('products');
			await press('{ArrowDown}');
			expect(focused()).toBe('docs');
			expect(find('popup')).toBeNull();
			await press('{ArrowUp}');
			expect(focused()).toBe('products');
			await press('{ArrowRight}');
			expect(find('products-content')).not.toBeNull();
		});

		it('in a vertical right-to-left menu ArrowLeft opens [nav-122]', async () => {
			host.orientation.set('vertical');
			host.dir.set('rtl');
			await settle(fixture);
			await focus('products');
			await press('{ArrowRight}');
			expect(find('popup')).toBeNull();
			await press('{ArrowLeft}');
			expect(find('products-content')).not.toBeNull();
		});

		it('in a right-to-left menu ArrowLeft moves to the next trigger', async () => {
			host.dir.set('rtl');
			await settle(fixture);
			await focus('products');
			await press('{ArrowLeft}');
			expect(focused()).toBe('docs');
			await press('{ArrowRight}');
			expect(focused()).toBe('products');
		});

		it('Tab from the open trigger goes into the content, past its end moves to the next trigger with the menu open, and closes it once focus leaves the menu [nav-69, nav-70, nav-73, old-nav-9, old-nav-14, old-nav-17]', async () => {
			await click('products');
			await focus('products');
			await press('{Tab}');
			expect(focused()).toBe('one');
			await press('{Tab}');
			expect(focused()).toBe('two');
			await press('{Tab}');
			expect(focused()).toBe('docs');
			expect(find('products-content')).not.toBeNull();
			await press('{Shift>}{Tab}{/Shift}');
			expect(focused()).toBe('two');
			await press('{Tab}');
			expect(focused()).toBe('docs');
			await press('{Tab}');
			expect(focused()).toBe('about');
			expect(find('popup')).toBeNull();
		});

		it('Tab past the end of the content skips a disabled next trigger [old-nav-18]', async () => {
			host.docsDisabled.set(true);
			await settle(fixture);
			await click('products');
			await focus('two');
			await press('{Tab}');
			expect(find('popup')).toBeNull();
			expect(focused()).toBe('about');
		});

		it('Shift+Tab from the first link returns to the trigger and closes the menu [nav-74, old-nav-16, old-nav-27]', async () => {
			await click('products');
			await focus('one');
			await press('{Shift>}{Tab}{/Shift}');
			expect(focused()).toBe('products');
			await press('{Shift>}{Tab}{/Shift}');
			expect(focused()).toBe('before');
			expect(find('popup')).toBeNull();
		});
	});

	describe('mounting', () => {
		it('removes the popup when closed, and keeps it hidden in the DOM with keepMounted [nav-4, nav-5]', async () => {
			expect(find('popup')).toBeNull();
			host.keepMounted.set(true);
			await settle(fixture);
			await click('products');
			await click('products');
			expect(find('popup')).not.toBeNull();
			expect(get('popup').parentElement?.hidden).toBe(true);
		});
	});
});
