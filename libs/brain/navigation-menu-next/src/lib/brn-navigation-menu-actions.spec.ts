import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnPopoverChangeDetails } from '@spartan-ng/brain/popover-next';
import { userEvent } from 'vitest/browser';
import { BrnNavigationMenu, BrnNavigationMenuImports } from '../index';
import { find, get, settle } from './brn-navigation-menu-testing.test';

@Component({
	imports: [BrnNavigationMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<nav
			brnNavigationMenu
			[value]="value()"
			[defaultValue]="initial()"
			(openChangeDetails)="details($event)"
			(openChangeComplete)="completed.push($event)"
			style="display: block; width: max-content; margin: 40px 200px"
		>
			<ul brnNavigationMenuList style="display: flex; gap: 8px; list-style: none; margin: 0">
				<li brnNavigationMenuItem value="products">
					<button brnNavigationMenuTrigger data-testid="products">Products</button>
					<ng-template brnNavigationMenuContent>
						<p data-testid="products-content" style="margin: 0; padding: 8px; width: 200px">Products</p>
					</ng-template>
				</li>
			</ul>
			<div
				*brnNavigationMenuPortal
				brnNavigationMenuPopup
				data-testid="popup"
				[class.fading]="fading()"
				style="display: block; background: white"
			>
				<brn-navigation-menu-viewport />
			</div>
		</nav>
		<button data-testid="outside" style="position: fixed; right: 0; bottom: 0">Outside</button>
	`,
})
class Host {
	public readonly menu = viewChild.required(BrnNavigationMenu);
	public readonly value = signal<unknown>(undefined);
	public readonly initial = signal<unknown>(null);
	public readonly fading = signal(false);
	public readonly completed: boolean[] = [];
	public holdOnClose = false;

	public details(change: BrnPopoverChangeDetails): void {
		if (this.holdOnClose && !change.open) change.preventUnmountOnClose();
	}
}

describe('BrnNavigationMenu actions: close() and unmount()', () => {
	let fixture: ComponentFixture<Host>;
	let host: Host;

	beforeEach(() => {
		fixture = TestBed.createComponent(Host);
		host = fixture.componentInstance;
	});

	afterEach(() => {
		fixture.destroy();
	});

	const closes = () => host.completed.filter((open) => !open).length;

	it('unmounts by itself on a controlled close and completes the close once, also after unmount() [nav-60]', async () => {
		host.value.set('products');
		await settle(fixture);
		expect(host.menu().api.unmount).toBeTypeOf('function');
		expect(find('popup')).not.toBeNull();
		host.value.set(null);
		await settle(fixture, 20);
		expect(find('popup')).toBeNull();
		expect(closes()).toBe(1);
		host.menu().api.unmount();
		await settle(fixture);
		expect(closes()).toBe(1);
	});

	it('keeps a held popup mounted after close until unmount() completes the close [nav-61]', async () => {
		host.initial.set('products');
		host.holdOnClose = true;
		await settle(fixture);
		host.menu().close();
		await settle(fixture, 20);
		expect(get('products').getAttribute('aria-expanded')).toBe('false');
		expect(find('popup')).not.toBeNull();
		expect(host.completed).not.toContain(false);
		host.menu().api.unmount();
		await settle(fixture);
		expect(find('popup')).toBeNull();
		expect(closes()).toBe(1);
	});

	it('keeps the hold when close() is called again while closed [nav-63]', async () => {
		host.initial.set('products');
		host.holdOnClose = true;
		await settle(fixture);
		host.menu().close();
		host.menu().close();
		await settle(fixture, 20);
		expect(find('popup')).not.toBeNull();
		expect(host.completed).not.toContain(false);
		host.menu().api.unmount();
		await settle(fixture);
		expect(find('popup')).toBeNull();
		expect(closes()).toBe(1);
	});

	it('keeps the hold when focus leaves the trigger after close() [nav-64]', async () => {
		host.initial.set('products');
		host.holdOnClose = true;
		await settle(fixture);
		get('products').focus();
		host.menu().close();
		await settle(fixture);
		expect(get('products').getAttribute('aria-expanded')).toBe('false');
		expect(find('popup')).not.toBeNull();
		await userEvent.click(get('outside'));
		await settle(fixture, 20);
		expect(find('popup')).not.toBeNull();
		expect(host.completed).not.toContain(false);
		host.menu().api.unmount();
		await settle(fixture);
		expect(find('popup')).toBeNull();
		expect(closes()).toBe(1);
	});

	it('ignores unmount() while the popup is open [nav-65]', async () => {
		host.initial.set('products');
		await settle(fixture);
		const popup = get('popup');
		host.menu().api.unmount();
		await settle(fixture);
		expect(get('popup')).toBe(popup);
		expect(host.completed).not.toContain(false);
		expect(get('products').getAttribute('aria-expanded')).toBe('true');
	});

	it('still unmounts on a later close after unmount() was called while open [nav-66]', async () => {
		host.value.set('products');
		await settle(fixture);
		host.menu().api.unmount();
		await settle(fixture);
		expect(find('popup')).not.toBeNull();
		host.value.set(null);
		await settle(fixture, 20);
		expect(find('popup')).toBeNull();
		expect(host.completed.at(-1)).toBe(false);
	});

	it('removes a closing popup at once when unmount() is called during its exit animation [nav-67]', async () => {
		const style = document.createElement('style');
		style.textContent = '.fading { transition: opacity 10s !important } .fading[data-ending-style] { opacity: 0 }';
		document.head.append(style);
		try {
			host.value.set('products');
			host.fading.set(true);
			await settle(fixture, 50);
			host.value.set(null);
			fixture.detectChanges();
			expect(get('popup').hasAttribute('data-ending-style')).toBe(true);
			await settle(fixture, 50);
			expect(get('popup').hasAttribute('data-ending-style')).toBe(true);
			expect(host.completed).not.toContain(false);
			host.menu().api.unmount();
			await settle(fixture);
			expect(find('popup')).toBeNull();
			expect(closes()).toBe(1);
		} finally {
			style.remove();
		}
	});
});
