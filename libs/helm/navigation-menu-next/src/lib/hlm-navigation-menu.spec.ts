import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { page } from 'vitest/browser';
import { HlmNavigationMenuImports } from '../index';

@Component({
	imports: [HlmNavigationMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<nav
			hlmNavigationMenu
			aria-label="Main"
			data-testid="root"
			style="margin: 100px 300px"
			(valueChange)="values.push($event)"
		>
			<ul hlmNavigationMenuList data-testid="list">
				<li hlmNavigationMenuItem value="products" data-testid="item">
					<button hlmNavigationMenuTrigger data-testid="products">
						Products
						<span hlmNavigationMenuTriggerIcon data-testid="icon">v</span>
					</button>
					<hlm-navigation-menu-content class="w-[240px]">
						<a hlmNavigationMenuLink href="#one" data-testid="one">One</a>
						<a hlmNavigationMenuLink href="#two" data-testid="two" closeOnClick>Two</a>
					</hlm-navigation-menu-content>
				</li>
				<li hlmNavigationMenuItem value="docs">
					<button hlmNavigationMenuTrigger data-testid="docs">Docs</button>
					<hlm-navigation-menu-content>
						<a hlmNavigationMenuLink href="#guide" data-testid="guide">Guide</a>
					</hlm-navigation-menu-content>
				</li>
				<li hlmNavigationMenuItem>
					<a hlmNavigationMenuLink href="#about" data-testid="about" active>About</a>
				</li>
			</ul>
			<hlm-navigation-menu-popup *hlmNavigationMenuPortal data-testid="popup" />
		</nav>
	`,
})
class Host {
	public readonly values: unknown[] = [];
}

function find(id: string): HTMLElement | null {
	return document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
}

function get(id: string): HTMLElement {
	const element = find(id);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	await new Promise<void>((resolve) => setTimeout(resolve, 20));
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

function key(element: Element | null, name: string): void {
	element?.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }));
}

describe('HlmNavigationMenu', () => {
	let fixture: ComponentFixture<Host>;

	beforeEach(async () => {
		await page.viewport(1000, 700);
		fixture = TestBed.createComponent(Host);
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('renders the root, list, items, triggers and links with their slots and classes', () => {
		expect(get('root').getAttribute('data-slot')).toBe('navigation-menu');
		expect(get('root').className).toContain('spartan-navigation-menu');
		expect(get('root').getAttribute('data-orientation')).toBe('horizontal');
		expect(get('list').getAttribute('data-slot')).toBe('navigation-menu-list');
		expect(get('list').className).toContain('spartan-navigation-menu-list');
		expect(get('item').getAttribute('data-slot')).toBe('navigation-menu-item');
		expect(get('item').className).toContain('relative');
		expect(get('products').getAttribute('data-slot')).toBe('navigation-menu-trigger');
		expect(get('products').className).toContain('spartan-navigation-menu-trigger');
		expect(get('products').getAttribute('aria-expanded')).toBe('false');
		expect(get('icon').className).toContain('spartan-navigation-menu-trigger-icon');
		expect(get('icon').getAttribute('aria-hidden')).toBe('true');
		expect(get('about').getAttribute('data-slot')).toBe('navigation-menu-link');
		expect(get('about').className).toContain('spartan-navigation-menu-link');
		expect(get('about').getAttribute('aria-current')).toBe('page');
		expect(get('about').getAttribute('data-active')).toBe('true');
		expect(find('popup')).toBeNull();
		expect(find('one')).toBeNull();
	});

	it('opens the popup below the trigger with a 6px gap, start aligned, holding the content of the open item', async () => {
		get('products').click();
		await settle(fixture);

		const popup = get('popup');
		const trigger = get('products').getBoundingClientRect();
		const box = popup.getBoundingClientRect();
		expect(popup.getAttribute('data-slot')).toBe('navigation-menu-popup');
		expect(popup.className).toContain('spartan-navigation-menu-popup');
		expect(popup.getAttribute('role')).toBe('group');
		expect(popup.getAttribute('data-side')).toBe('bottom');
		expect(Math.round(box.top - trigger.bottom)).toBe(6);
		expect(Math.round(box.left - trigger.left)).toBe(0);
		const content = popup.querySelector('[data-slot="navigation-menu-content"]');
		expect(content?.className).toContain('spartan-navigation-menu-content');
		expect(content?.className).toContain('w-[240px]');
		expect(content?.contains(get('one'))).toBe(true);
		expect(get('products').hasAttribute('data-popup-open')).toBe(true);
		expect(get('icon').hasAttribute('data-popup-open')).toBe(true);
	});

	it('switches the content when another trigger is pressed and forwards valueChange', async () => {
		get('products').click();
		await settle(fixture);
		get('docs').click();
		await settle(fixture);
		expect(find('one')).toBeNull();
		expect(get('popup').contains(get('guide'))).toBe(true);
		key(document.activeElement, 'Escape');
		await settle(fixture);
		expect(find('popup')).toBeNull();
		expect(fixture.componentInstance.values).toEqual(['products', 'docs', null]);
	});

	it('forwards closeOnClick on a link, and the arrow keys move between the triggers and the top-level link', async () => {
		get('products').click();
		await settle(fixture);
		get('two').addEventListener('click', (event) => event.preventDefault(), { once: true });
		get('two').click();
		await settle(fixture);
		expect(find('popup')).toBeNull();

		get('products').focus();
		key(get('products'), 'ArrowRight');
		expect(document.activeElement).toBe(get('docs'));
		key(get('docs'), 'ArrowRight');
		expect(document.activeElement).toBe(get('about'));
		key(get('about'), 'ArrowRight');
		expect(document.activeElement).toBe(get('about'));
	});
});

@Component({
	imports: [HlmNavigationMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<nav hlmNavigationMenu aria-label="Kept" style="margin: 100px 300px">
			<ul hlmNavigationMenuList>
				<li hlmNavigationMenuItem value="kept">
					<button hlmNavigationMenuTrigger data-testid="kept">Kept</button>
					<hlm-navigation-menu-content keepMounted>
						<a hlmNavigationMenuLink href="#kept" id="kept-link" data-testid="kept-link">Kept link</a>
					</hlm-navigation-menu-content>
				</li>
				<li hlmNavigationMenuItem value="plain">
					<button hlmNavigationMenuTrigger data-testid="plain">Plain</button>
					<hlm-navigation-menu-content>
						<a hlmNavigationMenuLink href="#plain" data-testid="plain-link">Plain link</a>
					</hlm-navigation-menu-content>
				</li>
			</ul>
			<hlm-navigation-menu-popup *hlmNavigationMenuPortal data-testid="popup" />
		</nav>
	`,
})
class KeptHost {}

describe('HlmNavigationMenu content keepMounted', () => {
	let fixture: ComponentFixture<KeptHost>;

	beforeEach(async () => {
		await page.viewport(1000, 700);
		fixture = TestBed.createComponent(KeptHost);
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	function copies(): number {
		return document.querySelectorAll('[data-testid="kept-link"]').length;
	}

	it('keeps one copy of the content, inside the viewport while the menu is open', async () => {
		expect(copies()).toBe(1);
		expect(get('kept-link').checkVisibility()).toBe(false);

		get('kept').click();
		await settle(fixture);
		const viewport = get('popup').querySelector('[data-slot="navigation-menu-viewport"]');
		expect(copies()).toBe(1);
		expect(viewport?.contains(get('kept-link'))).toBe(true);
		expect(get('kept-link').checkVisibility()).toBe(true);

		get('plain').click();
		await settle(fixture);
		expect(copies()).toBe(1);
		expect(viewport?.contains(get('kept-link'))).toBe(true);
		expect(get('kept-link').checkVisibility()).toBe(false);

		key(get('plain-link'), 'Escape');
		await settle(fixture);
		expect(find('popup')).toBeNull();
		expect(copies()).toBe(1);
		expect(get('kept-link').checkVisibility()).toBe(false);
	});
});
