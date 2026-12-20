import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnMenuImports, BrnSubmenu } from '../index';
import { find, focused, get, hover, pointer, settle, until, wait } from './brn-menu-testing.test';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="outside">Outside</button>
		<div brnMenu [open]="true" [modal]="false" [highlightItemOnHover]="highlightOnHover()">
			<button brnMenuTrigger data-testid="trigger">Toggle</button>
			<div brnMenuPopup *brnMenuPortal data-testid="menu">
				<div brnMenuItem data-testid="item-1">Item 1</div>
				<ng-container brnSubmenu keepMounted>
					<div brnSubmenuTrigger data-testid="submenu-trigger" [delay]="delay()">Submenu</div>
					<div brnMenuPopup *brnMenuPortal data-testid="submenu">
						<div brnMenuItem>Nested item</div>
					</div>
				</ng-container>
			</div>
		</div>
	`,
})
class OpenRootHost {
	public readonly submenu = viewChild.required(BrnSubmenu);
	public readonly highlightOnHover = signal(true);
	public readonly delay = signal(100);
}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [defaultOpen]="true">
			<button brnMenuTrigger>Toggle</button>
			<div brnMenuPopup *brnMenuPortal>
				<ng-container brnSubmenu [open]="firstOpen()" (openChange)="firstOpen.set($event)">
					<div brnSubmenuTrigger>First</div>
					<div brnMenuPopup *brnMenuPortal data-testid="first-popup">
						<div brnMenuItem>First item</div>
					</div>
				</ng-container>
				<ng-container brnSubmenu keepMounted (openChange)="secondChanges.push($event)">
					<div brnSubmenuTrigger data-testid="second" [delay]="100">Second</div>
					<div brnMenuPopup *brnMenuPortal data-testid="second-popup">
						<div brnMenuItem>Second item</div>
					</div>
				</ng-container>
			</div>
		</div>
	`,
})
class SiblingsHost {
	public readonly firstOpen = signal(false);
	public readonly secondChanges: boolean[] = [];
}

describe('BrnMenu root submenus', () => {
	describe('in an open root', () => {
		let fixture: ComponentFixture<OpenRootHost>;
		let host: OpenRootHost;

		beforeEach(async () => {
			fixture = TestBed.createComponent(OpenRootHost);
			host = fixture.componentInstance;
			await settle(fixture);
		});

		afterEach(() => {
			fixture.destroy();
		});

		it('still opens on hover when the pointer moves between parts of its trigger [menu-81]', async () => {
			const trigger = get('submenu-trigger');
			hover(trigger);
			pointer('pointerout', trigger, undefined, trigger);
			trigger.dispatchEvent(new MouseEvent('mouseout', { bubbles: true, relatedTarget: trigger }));
			await settle(fixture, 200);
			await until(fixture, () => {
				expect(get('submenu').hasAttribute('data-open')).toBe(true);
			});
		});

		it('does not highlight or focus a submenu trigger on hover when hover highlighting is off [menu-93]', async () => {
			host.highlightOnHover.set(false);
			await settle(fixture);
			hover(get('submenu-trigger'));
			await settle(fixture);
			expect(get('submenu-trigger').hasAttribute('data-highlighted')).toBe(false);
			expect(focused()).not.toBe('submenu-trigger');
		});

		it('leaves focus outside the menu when a kept-mounted submenu, opened and closed from code, reopens on hover', async () => {
			host.highlightOnHover.set(false);
			host.delay.set(0);
			await settle(fixture);
			const trigger = get('submenu-trigger');
			host.submenu().api.open();
			await until(fixture, () => {
				expect(trigger.getAttribute('aria-expanded')).toBe('true');
			});
			host.submenu().api.close();
			await until(fixture, () => {
				expect(trigger.getAttribute('aria-expanded')).toBe('false');
			});
			get('outside').focus();
			await settle(fixture);
			hover(trigger);
			await until(fixture, () => {
				expect(trigger.getAttribute('aria-expanded')).toBe('true');
			});
			expect(focused()).toBe('outside');
		});
	});

	it('keeps a pending hover open on a closed, kept-mounted submenu when a sibling opens [menu-108]', async () => {
		const fixture = TestBed.createComponent(SiblingsHost);
		const host = fixture.componentInstance;
		await settle(fixture);
		expect(get('second-popup').hasAttribute('data-open')).toBe(false);
		expect(find('first-popup')).toBeNull();
		hover(get('second'));
		host.firstOpen.set(true);
		fixture.detectChanges();
		await fixture.whenStable();
		expect(find('first-popup')).not.toBeNull();
		expect(host.secondChanges).toEqual([]);
		await wait(200);
		await until(fixture, () => {
			expect(host.secondChanges).toContain(true);
			expect(get('second-popup').hasAttribute('data-open')).toBe(true);
		});
		fixture.destroy();
	});
});
