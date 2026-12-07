import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import {
	BRN_NAVIGATION_MENU_DEFAULTS,
	BrnNavigationMenu,
	BrnNavigationMenuImports,
	provideBrnNavigationMenuConfig,
} from '../index';
import { find, focused, get, settle } from './brn-navigation-menu-testing';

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
			(openChangeDetails)="reasons.push($event.open + ':' + $event.reason)"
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
	public readonly value = signal<unknown>(null);
	public readonly initial = signal<unknown>(null);
	public readonly keepMounted = signal(false);
	public readonly fading = signal(false);
	public readonly values: unknown[] = [];
	public readonly reasons: string[] = [];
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

		it('opens, switches and closes with the value input, without emitting valueChange [nav-50, ngnav-46]', async () => {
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
		it('close() closes with the reason imperative-action and emits valueChange null [nav-62]', async () => {
			host.initial.set('products');
			await settle(fixture);
			host.menu().close();
			await settle(fixture);
			expect(host.values).toEqual([null]);
			expect(host.reasons.at(-1)).toBe('false:imperative-action');
			expect(get('products').getAttribute('aria-expanded')).toBe('false');
		});
	});

	describe('popup', () => {
		it('is labelled by the trigger of the open item [ngnav-37]', async () => {
			await settle(fixture);
			await click('products');
			expect(get('popup').getAttribute('aria-labelledby')).toBe(get('products').id);
			await click('docs');
			expect(get('popup').getAttribute('aria-labelledby')).toBe(get('docs').id);
		});

		it('carries data-instant when another trigger takes over the open popup [ngnav-50]', async () => {
			await settle(fixture);
			await click('products');
			expect(get('popup').hasAttribute('data-instant')).toBe(false);
			await userEvent.hover(get('docs'));
			await settle(fixture, 120);
			expect(find('docs-content')).not.toBeNull();
			expect(get('popup').getAttribute('data-instant')).toBe('trigger-change');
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
