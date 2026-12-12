import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnMenuImports } from '../index';
import { find, get, settle } from './brn-menu-testing';

const SCROLLED_AWAY = 600;

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div #box data-testid="container">
			<div brnMenu [defaultOpen]="defaultOpen()" [open]="open()" [keepMounted]="keepMounted()">
				<button brnMenuTrigger data-testid="trigger">Open menu</button>
				<div brnMenuContent *brnMenuPortal="let ctx; container: box" data-testid="menu">
					<div brnMenuItem>Item</div>
				</div>
			</div>
		</div>
	`,
})
class ContainerHost {
	public readonly defaultOpen = signal(false);
	public readonly open = signal<boolean | undefined>(undefined);
	public readonly keepMounted = signal(false);
}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div data-testid="scroller" style="height: 200px; overflow: auto">
			<div style="height: 100px"></div>
			<div brnMenu [modal]="false" side="right">
				<button brnMenuTrigger data-testid="trigger">Open</button>
				<div brnMenuContent *brnMenuPortal data-testid="menu">
					<div brnMenuItem>Item</div>
				</div>
			</div>
			<div style="height: 1000px"></div>
		</div>
	`,
})
class ScrollerHost {}

async function until(fixture: ComponentFixture<unknown>, check: () => void): Promise<void> {
	await vi.waitFor(
		async () => {
			fixture.detectChanges();
			await fixture.whenStable();
			check();
		},
		{ timeout: 3000, interval: 10 },
	);
}

describe('BrnMenu portal container', () => {
	let fixture: ComponentFixture<ContainerHost>;
	let host: ContainerHost;

	beforeEach(() => {
		fixture = TestBed.createComponent(ContainerHost);
		host = fixture.componentInstance;
	});

	afterEach(() => {
		fixture.destroy();
	});

	it.each([
		{ controlled: false, keepMounted: false },
		{ controlled: true, keepMounted: false },
		{ controlled: false, keepMounted: true },
	])(
		'mounts and focuses an initially open menu inside an ancestor ref (controlled=$controlled, keepMounted=$keepMounted) [menu-459]',
		async ({ controlled, keepMounted }) => {
			host.defaultOpen.set(!controlled);
			host.open.set(controlled ? true : undefined);
			host.keepMounted.set(keepMounted);
			await settle(fixture);

			const container = get('container');
			const menu = get('menu');
			expect(container.contains(menu)).toBe(true);
			expect(container.contains(menu.parentElement)).toBe(true);
			await until(fixture, () => {
				expect(document.activeElement).toBe(menu);
			});
		},
	);

	it('keeps a closed menu inside an ancestor ref when opening [menu-460]', async () => {
		host.open.set(false);
		host.keepMounted.set(true);
		await settle(fixture);

		const container = get('container');
		const popup = get('menu');
		expect(popup.hidden || getComputedStyle(popup).display === 'none' || !popup.checkVisibility()).toBe(true);
		expect(container.contains(popup)).toBe(true);

		host.open.set(true);
		await settle(fixture);
		expect(get('menu')).toBe(popup);
		expect(popup.checkVisibility()).toBe(true);
		expect(container.contains(popup)).toBe(true);
	});
});

describe('BrnMenu reference hidden', () => {
	it('flags the menu while its trigger is scrolled out of view [ngmenu-224]', async () => {
		const fixture = TestBed.createComponent(ScrollerHost);
		await settle(fixture);
		get('trigger').click();
		await until(fixture, () => {
			expect(find('menu')?.parentElement?.style.transform ?? '').not.toBe('');
		});
		const positioner = get('menu').parentElement ?? get('menu');
		expect(positioner.hasAttribute('data-anchor-hidden')).toBe(false);

		get('scroller').scrollTop = SCROLLED_AWAY;
		await until(fixture, () => {
			expect(positioner.hasAttribute('data-anchor-hidden')).toBe(true);
		});

		get('scroller').scrollTop = 0;
		await until(fixture, () => {
			expect(positioner.hasAttribute('data-anchor-hidden')).toBe(false);
		});
		fixture.destroy();
	});
});
