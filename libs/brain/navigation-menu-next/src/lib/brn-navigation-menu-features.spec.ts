import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnPopoverChangeDetails } from '@spartan-ng/brain/popover-next';
import { userEvent } from 'vitest/browser';
import {
	BRN_NAVIGATION_MENU_DEFAULTS,
	BrnNavigationMenu,
	BrnNavigationMenuImports,
	provideBrnNavigationMenuConfig,
} from '../index';
import { find, focused, get, settle, visible } from './brn-navigation-menu-testing.test';

@Component({
	imports: [BrnNavigationMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="before">Before</button>
		<nav
			brnNavigationMenu
			data-testid="root"
			[value]="value()"
			[defaultValue]="initial()"
			[keepMounted]="keepMounted()"
			(valueChange)="values.push($event)"
			(openChangeDetails)="details($event)"
			style="display: block; width: max-content; margin: 40px 200px"
		>
			<ul brnNavigationMenuList style="display: flex; gap: 8px; list-style: none; margin: 0">
				<li brnNavigationMenuItem value="products">
					<button brnNavigationMenuTrigger data-testid="products">Products</button>
					<ng-template brnNavigationMenuContent>
						<ul data-testid="products-content" style="margin: 0; padding: 8px; width: 200px">
							<li><a brnNavigationMenuLink href="#one" data-testid="one">One</a></li>
							<li><a brnNavigationMenuLink href="#two" data-testid="two" disabled closeOnClick>Two</a></li>
						</ul>
					</ng-template>
				</li>
				<li brnNavigationMenuItem value="docs">
					<button brnNavigationMenuTrigger data-testid="docs">Docs</button>
					<ng-template brnNavigationMenuContent>
						<p data-testid="docs-content" style="margin: 0; padding: 8px; width: 260px">Docs</p>
					</ng-template>
				</li>
				<li brnNavigationMenuItem>
					<a brnNavigationMenuLink href="#blog" data-testid="blog" disabled>Blog</a>
				</li>
				<li brnNavigationMenuItem>
					<a brnNavigationMenuLink href="#about" data-testid="about">About</a>
				</li>
			</ul>
			<div
				*brnNavigationMenuPortal
				brnNavigationMenuPopup
				data-testid="popup"
				[class.fading]="fading()"
				style="display: block; background: white; border: 1px solid black"
			>
				<brn-navigation-menu-viewport />
			</div>
		</nav>
		<button data-testid="after" style="position: fixed; right: 0; bottom: 0">After</button>
	`,
})
class Host {
	public readonly menu = viewChild.required(BrnNavigationMenu);
	public readonly value = signal<unknown>(undefined);
	public readonly initial = signal<unknown>(null);
	public readonly keepMounted = signal(false);
	public readonly fading = signal(false);
	public readonly values: unknown[] = [];
	public readonly reasons: string[] = [];
	public keepOpen = false;

	public details(change: BrnPopoverChangeDetails): void {
		this.reasons.push(change.open + ':' + change.reason);
		if (this.keepOpen && !change.open) change.cancel();
	}
}

describe('BrnNavigationMenu features', () => {
	let fixture: ComponentFixture<Host>;
	let host: Host;

	beforeEach(() => {
		fixture = TestBed.createComponent(Host);
		host = fixture.componentInstance;
	});

	afterEach(async () => {
		await userEvent.unhover(document.body);
		fixture.destroy();
	});

	async function click(id: string): Promise<void> {
		await userEvent.click(get(id));
		await settle(fixture);
	}

	describe('value', () => {
		it('opens the item of defaultValue without moving focus or emitting valueChange [nav-44]', async () => {
			host.initial.set('products');
			get('before').focus();
			await settle(fixture);
			expect(get('products').getAttribute('aria-expanded')).toBe('true');
			expect(find('products-content')).not.toBeNull();
			expect(focused()).toBe('before');
			expect(host.values).toEqual([]);
			await userEvent.hover(get('products'));
			await settle(fixture, 120);
			expect(get('products').getAttribute('aria-expanded')).toBe('true');
		});

		it('opens, switches and closes with the value input, without emitting valueChange [ngnav-46]', async () => {
			host.value.set('products');
			await settle(fixture);
			expect(get('products').getAttribute('aria-expanded')).toBe('true');
			host.value.set('docs');
			await settle(fixture);
			expect(get('products').getAttribute('aria-expanded')).toBe('false');
			expect(get('docs').getAttribute('aria-expanded')).toBe('true');
			expect(find('docs-content')).not.toBeNull();
			host.value.set(null);
			await settle(fixture);
			expect(find('popup')).toBeNull();
			expect(host.values).toEqual([]);
			await click('products');
			expect(host.values).toEqual(['products']);
		});

		it('opens and switches with the value input while the pointer moves between triggers', async () => {
			host.value.set('products');
			await settle(fixture);
			const pointer = (type: string, id: string): void => {
				get(id).dispatchEvent(new PointerEvent(type, { pointerType: 'mouse', bubbles: type === 'pointermove' }));
			};
			pointer('pointerenter', 'products');
			pointer('pointermove', 'products');
			await settle(fixture, 60);
			expect(get('products').getAttribute('aria-expanded')).toBe('true');
			host.value.set('docs');
			await settle(fixture);
			pointer('pointerleave', 'products');
			pointer('pointerenter', 'docs');
			pointer('pointermove', 'docs');
			await settle(fixture);
			expect(get('products').getAttribute('aria-expanded')).toBe('false');
			expect(get('docs').getAttribute('aria-expanded')).toBe('true');
		});

		it('clears the activation direction when the value input closes it after a switch [nav-53]', async () => {
			const style = document.head.appendChild(document.createElement('style'));
			style.textContent = '.fading { transition: opacity 300ms } .fading[data-ending-style] { opacity: 0 }';
			host.fading.set(true);
			host.value.set('products');
			await settle(fixture);
			await click('docs');
			host.value.set('docs');
			await settle(fixture);
			expect(get('popup').getAttribute('data-activation-direction')).toBe('right');
			host.value.set(null);
			fixture.detectChanges();
			expect(get('popup').hasAttribute('data-ending-style')).toBe(true);
			expect(get('popup').hasAttribute('data-activation-direction')).toBe(false);
			style.remove();
		});
	});

	describe('actions', () => {
		it('unbinding the value leaves the open item open', async () => {
			host.value.set('products');
			await settle(fixture);
			expect(get('products').getAttribute('aria-expanded')).toBe('true');
			host.value.set(undefined);
			await settle(fixture);
			expect(get('products').getAttribute('aria-expanded')).toBe('true');
			expect(host.values).toEqual([]);
		});

		it('a bound value of null keeps it closed even with a defaultValue', async () => {
			host.value.set(null);
			host.initial.set('products');
			await settle(fixture);
			expect(find('popup')).toBeNull();
			expect(get('products').getAttribute('aria-expanded')).toBe('false');
			expect(host.values).toEqual([]);
		});

		it('a bound value without a matching item opens nothing and emits nothing', async () => {
			host.value.set('missing');
			await settle(fixture);
			expect(find('popup')).toBeNull();
			host.value.set('docs');
			await settle(fixture);
			expect(get('docs').getAttribute('aria-expanded')).toBe('true');
			expect(host.values).toEqual([]);
		});

		it('close() closes with the reason imperative-action and emits valueChange null [nav-62]', async () => {
			host.initial.set('products');
			await settle(fixture);
			host.menu().close();
			await settle(fixture);
			expect(host.values).toEqual([null]);
			expect(host.reasons.at(-1)).toBe('false:imperative-action');
			expect(get('products').getAttribute('aria-expanded')).toBe('false');
		});

		it('close() can be cancelled through openChangeDetails, and then emits nothing [nav-62]', async () => {
			host.initial.set('products');
			host.keepOpen = true;
			await settle(fixture);
			host.menu().close();
			await settle(fixture);
			expect(host.reasons.at(-1)).toBe('false:imperative-action');
			expect(get('products').getAttribute('aria-expanded')).toBe('true');
			expect(host.values).toEqual([]);
		});
	});

	describe('popup', () => {
		it('is labelled by the trigger of the open item [ngnav-37, old-nav-2]', async () => {
			await settle(fixture);
			await click('products');
			expect(get('popup').getAttribute('aria-labelledby')).toBe(get('products').id);
			await click('docs');
			expect(get('popup').getAttribute('aria-labelledby')).toBe(get('docs').id);
		});
	});

	describe('disabled link', () => {
		it('is marked disabled and its click is cancelled [ngnav-8, ngnav-28, ngnav-29]', async () => {
			await settle(fixture);
			expect(get('blog').getAttribute('aria-disabled')).toBe('true');
			expect(get('blog').hasAttribute('data-disabled')).toBe(true);
			expect(get('about').getAttribute('aria-disabled')).toBeNull();
			expect(get('about').hasAttribute('data-disabled')).toBe(false);
			const event = new MouseEvent('click', { bubbles: true, cancelable: true });
			get('blog').dispatchEvent(event);
			expect(event.defaultPrevented).toBe(true);
		});

		it('a disabled link in the content is marked, its click is cancelled and the arrow keys skip a disabled link [ngnav-41]', async () => {
			await settle(fixture);
			await click('products');
			expect(get('two').hasAttribute('data-disabled')).toBe(true);
			const event = new MouseEvent('click', { bubbles: true, cancelable: true });
			get('two').dispatchEvent(event);
			expect(event.defaultPrevented).toBe(true);
			expect(find('popup')).not.toBeNull();
			get('docs').focus();
			await userEvent.keyboard('{ArrowRight}');
			await settle(fixture);
			expect(focused()).toBe('about');
		});
	});
});

@Component({
	imports: [BrnNavigationMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnNavigationMenu data-testid="root">
			<ul brnNavigationMenuList>
				<li brnNavigationMenuItem>
					<button brnNavigationMenuTrigger data-testid="trigger">Products</button>
					<ng-template brnNavigationMenuContent><p data-testid="content">Content</p></ng-template>
				</li>
			</ul>
			<div *brnNavigationMenuPortal brnNavigationMenuPopup><brn-navigation-menu-viewport /></div>
		</div>
		<button data-testid="after" style="position: fixed; right: 0; bottom: 0">After</button>
	`,
})
class ConfigHost {}

describe('BrnNavigationMenu config', () => {
	it('defaults to a horizontal menu with 50ms delays [ngnav-34]', async () => {
		expect(BRN_NAVIGATION_MENU_DEFAULTS).toEqual({ orientation: 'horizontal', delay: 50, closeDelay: 50 });
		const fixture = TestBed.createComponent(ConfigHost);
		await settle(fixture);
		expect(get('root').getAttribute('data-orientation')).toBe('horizontal');
		fixture.destroy();
	});

	it('takes its orientation and delays from provideBrnNavigationMenuConfig [ngnav-35]', async () => {
		TestBed.configureTestingModule({
			providers: [provideBrnNavigationMenuConfig({ orientation: 'vertical', delay: 400 })],
		});
		const fixture = TestBed.createComponent(ConfigHost);
		await settle(fixture);
		expect(get('root').getAttribute('data-orientation')).toBe('vertical');
		await userEvent.hover(get('trigger'));
		await settle(fixture, 150);
		expect(find('content')).toBeNull();
		await settle(fixture, 400);
		expect(find('content')).not.toBeNull();
		await userEvent.hover(get('after'));
		fixture.destroy();
	});

	it('a root that is not a nav element gets the navigation role [ngnav-1]', async () => {
		const fixture = TestBed.createComponent(ConfigHost);
		await settle(fixture);
		expect(get('root').getAttribute('role')).toBe('navigation');
		fixture.destroy();
	});
});

function orphan(template: string): () => unknown {
	@Component({ imports: [BrnNavigationMenuImports], changeDetection: ChangeDetectionStrategy.OnPush, template })
	class Orphan {}
	return () => {
		const fixture = TestBed.createComponent(Orphan);
		fixture.detectChanges();
		return fixture;
	};
}

describe('BrnNavigationMenu parts', () => {
	it('an arrow outside the popup throws an error that names both [nav-1]', () => {
		expect(orphan('<nav brnNavigationMenu><span brnNavigationMenuArrow></span></nav>')).toThrow(
			'BrnNavigationMenu: brnNavigationMenuArrow must be placed inside an element with brnNavigationMenuPopup.',
		);
	});

	it('a popup outside the portal throws an error that names both [nav-18]', () => {
		expect(orphan('<nav brnNavigationMenu><div brnNavigationMenuPopup></div></nav>')).toThrow(
			'BrnNavigationMenu: brnNavigationMenuPopup must be placed inside an element with *brnNavigationMenuPortal.',
		);
	});
});

@Component({
	imports: [BrnNavigationMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<nav brnNavigationMenu style="display: block; width: max-content; margin: 40px 200px">
			<ul brnNavigationMenuList style="display: flex; gap: 8px; list-style: none; margin: 0; padding: 0">
				<li brnNavigationMenuItem>
					<button brnNavigationMenuTrigger data-testid="no-content">noContent</button>
				</li>
				<li brnNavigationMenuItem>
					<button brnNavigationMenuTrigger data-testid="overview">Overview</button>
					<ng-template brnNavigationMenuContent>
						<a brnNavigationMenuLink href="#" data-testid="overview-link" style="display: block; height: 18px">
							Quick Start
						</a>
					</ng-template>
				</li>
				<li brnNavigationMenuItem>
					<button brnNavigationMenuTrigger data-testid="handbook">Handbook</button>
					<ng-template brnNavigationMenuContent>
						<a
							brnNavigationMenuLink
							href="#"
							data-testid="handbook-link"
							style="display: block; height: 18px; width: 183px"
						>
							Styling Base UI components
						</a>
						<a brnNavigationMenuLink href="#" style="display: block; height: 18px">Second Link</a>
					</ng-template>
				</li>
			</ul>
			<div *brnNavigationMenuPortal brnNavigationMenuPopup data-testid="positioner">
				<brn-navigation-menu-viewport />
			</div>
		</nav>
	`,
})
class SizeHost {}

describe('BrnNavigationMenu popup size', () => {
	let fixture: ComponentFixture<SizeHost>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(SizeHost);
		await settle(fixture);
	});

	afterEach(async () => {
		await userEvent.unhover(document.body);
		fixture.destroy();
	});

	function pixels(name: string): number {
		return parseInt(getComputedStyle(get('positioner')).getPropertyValue(name), 10);
	}

	async function press(keys: string): Promise<void> {
		await userEvent.keyboard(keys);
		await settle(fixture, 50);
	}

	it('follows the height of the open content and keeps the focus flow between trigger and content [nav-124]', async () => {
		get('overview').focus();
		await press('{ArrowDown}');
		expect(Math.abs(pixels('--positioner-height') - 18)).toBeLessThanOrEqual(1);
		expect(Math.abs(get('positioner').offsetHeight - 18)).toBeLessThanOrEqual(1);
		expect(focused()).toBe('overview');
		await press('{Tab}');
		expect(focused()).toBe('overview-link');
		await press('{Shift>}{Tab}{/Shift}');
		expect(focused()).toBe('overview');
		await press('{ArrowRight}');
		expect(focused()).toBe('handbook');
		await press('{ArrowDown}');
		expect(Math.abs(pixels('--positioner-height') - 36)).toBeLessThanOrEqual(1);
		expect(focused()).toBe('handbook');
		await press('{Tab}');
		expect(focused()).toBe('handbook-link');
		await press('{Shift>}{Tab}{/Shift}');
		expect(focused()).toBe('handbook');
		await press('{ArrowLeft}');
		expect(focused()).toBe('overview');
		await press('{ArrowDown}');
		expect(Math.abs(pixels('--positioner-height') - 18)).toBeLessThanOrEqual(1);
	});

	it('takes the width of the content after the pointer passes a trigger without content [nav-125]', async () => {
		await userEvent.click(get('handbook'));
		await userEvent.click(get('no-content'));
		await userEvent.click(get('handbook'));
		await settle(fixture, 50);
		expect(find('handbook-link')).not.toBeNull();
		expect(Math.abs(pixels('--positioner-width') - 183)).toBeLessThanOrEqual(1);
		expect(Math.abs(get('positioner').offsetWidth - 183)).toBeLessThanOrEqual(1);
	});

	it('moves the popup to the trigger it switches to on hover [nav-126]', async () => {
		await userEvent.hover(get('overview'));
		await settle(fixture, 150);
		expect(find('overview-link')).not.toBeNull();
		const first = get('positioner').getBoundingClientRect().left;
		await userEvent.hover(get('handbook'));
		await settle(fixture, 150);
		expect(find('handbook-link')).not.toBeNull();
		expect(Math.abs(get('positioner').getBoundingClientRect().left - first)).toBeGreaterThan(20);
	});
});

@Component({
	imports: [BrnNavigationMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<nav brnNavigationMenu [keepMounted]="keepPopup()" style="display: block; width: max-content; margin: 40px 200px">
			<ul brnNavigationMenuList style="display: flex; gap: 8px; list-style: none; margin: 0">
				<li brnNavigationMenuItem value="kept" data-testid="kept-item">
					<button brnNavigationMenuTrigger data-testid="kept">Kept</button>
					<ng-template brnNavigationMenuContent keepMounted>
						<p data-testid="kept-content">
							<a brnNavigationMenuLink href="#kept" data-testid="kept-link">Kept link</a>
						</p>
					</ng-template>
				</li>
				<li brnNavigationMenuItem value="plain" data-testid="plain-item">
					<button brnNavigationMenuTrigger data-testid="plain">Plain</button>
					<ng-template brnNavigationMenuContent>
						<p data-testid="plain-content">Plain</p>
					</ng-template>
				</li>
				<li brnNavigationMenuItem value="loose" data-testid="loose-item">
					<button brnNavigationMenuTrigger data-testid="loose" type="submit">Loose</button>
					<ng-template brnNavigationMenuContent keepMounted>
						Stray words
						<span data-testid="consumer-hidden" hidden>Consumer hidden</span>
					</ng-template>
				</li>
			</ul>
			<div *brnNavigationMenuPortal brnNavigationMenuPopup data-testid="popup" style="display: block">
				<brn-navigation-menu-viewport data-testid="viewport" />
			</div>
		</nav>
	`,
})
class KeptHost {
	public readonly keepPopup = signal(false);
}

describe('BrnNavigationMenu content keepMounted', () => {
	let fixture: ComponentFixture<KeptHost>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(KeptHost);
		await settle(fixture);
	});

	afterEach(async () => {
		await userEvent.unhover(document.body);
		fixture.destroy();
	});

	async function click(id: string): Promise<void> {
		await userEvent.click(get(id));
		await settle(fixture, 50);
	}

	it('renders kept content hidden in its item while the popup is not mounted, and moves it into the popup when shown', async () => {
		expect(find('popup')).toBeNull();
		expect(get('kept-item').contains(get('kept-content'))).toBe(true);
		expect(visible('kept-content')).toBe(false);
		expect(find('plain-content')).toBeNull();

		await click('kept');
		expect(get('viewport').contains(get('kept-content'))).toBe(true);
		expect(visible('kept-content')).toBe(true);
		expect(document.querySelectorAll('[data-testid="kept-content"]').length).toBe(1);

		await click('plain');
		expect(get('viewport').contains(get('kept-content'))).toBe(true);
		expect(visible('kept-content')).toBe(false);
		expect(visible('plain-content')).toBe(true);

		await userEvent.keyboard('{Escape}');
		await settle(fixture, 50);
		expect(find('popup')).toBeNull();
		expect(find('plain-content')).toBeNull();
		expect(get('kept-item').contains(get('kept-content'))).toBe(true);
		expect(visible('kept-content')).toBe(false);
	});

	it('keeps kept content hidden inside the popup after it closes when the popup is kept mounted [nav-7]', async () => {
		fixture.componentInstance.keepPopup.set(true);
		await settle(fixture);
		await click('kept');
		expect(get('viewport').contains(get('kept-content'))).toBe(true);
		expect(visible('kept-content')).toBe(true);

		await userEvent.keyboard('{Escape}');
		await settle(fixture, 50);
		expect(get('popup').parentElement?.hidden).toBe(true);
		expect(get('kept-content').closest('brn-navigation-menu-kept-panel')?.hasAttribute('hidden')).toBe(true);
		expect(visible('kept-content')).toBe(false);
		expect(get('viewport').contains(get('kept-content'))).toBe(true);
		expect(document.querySelectorAll('[data-testid="kept-content"]').length).toBe(1);
	});

	it('leaves the link of kept content rendered in its item out of the arrow keys of the list', async () => {
		get('kept').focus();
		await userEvent.keyboard('{ArrowRight}');
		await settle(fixture);
		expect(focused()).toBe('plain');
		await userEvent.keyboard('{ArrowLeft}');
		await settle(fixture);
		expect(focused()).toBe('kept');
		expect(find('popup')).toBeNull();
	});

	it('hides the text root nodes of kept content that is not shown, in its item and in the popup', async () => {
		expect(get('loose-item').textContent).toContain('Stray words');
		expect(get('loose-item').innerText).not.toContain('Stray words');
		await click('plain');
		expect(get('viewport').textContent).toContain('Stray words');
		expect(get('viewport').innerText).not.toContain('Stray words');
		await click('loose');
		expect(get('viewport').innerText).toContain('Stray words');
	});

	it('leaves a hidden attribute the consumer put on kept content as it is', async () => {
		await click('loose');
		expect(get('consumer-hidden').hidden).toBe(true);
		expect(visible('consumer-hidden')).toBe(false);
		await click('kept');
		await click('loose');
		expect(get('consumer-hidden').hidden).toBe(true);
	});

	it('a button trigger is a closed, non-submitting button with no menu popup role [ngnav-5]', () => {
		const trigger = get('kept');
		expect(trigger.getAttribute('aria-expanded')).toBe('false');
		expect(trigger.getAttribute('type')).toBe('button');
		expect(trigger.hasAttribute('aria-haspopup')).toBe(false);
		expect(get('loose').getAttribute('type')).toBe('submit');
	});

	it('adds a hidden wrapper to an item only while its content is kept mounted', () => {
		expect(get('kept-item').querySelectorAll('brn-navigation-menu-kept-panel').length).toBe(1);
		expect(get('plain-item').querySelector('brn-navigation-menu-kept-panel')).toBeNull();
	});
});
