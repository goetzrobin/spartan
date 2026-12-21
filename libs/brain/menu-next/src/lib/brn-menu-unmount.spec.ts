import { ChangeDetectionStrategy, Component, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnPopoverChangeDetails } from '@spartan-ng/brain/popover-next';
import { userEvent } from 'vitest/browser';
import { BrnMenu, BrnMenuImports } from '../index';
import { find, get, settle } from './brn-menu-testing.test';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="margin: 150px">
			<div brnMenu #menu="brnMenu" [defaultOpen]="true" (openChangeDetails)="details($event)">
				<button brnMenuTrigger openOnHover [delay]="100" data-testid="trigger">Actions</button>
				<div brnMenuPopup *brnMenuPortal data-testid="menu">
					<button brnMenuItem>Item</button>
				</div>
			</div>
		</div>
	`,
})
class HeldHost {
	public readonly menu = viewChild.required<BrnMenu>('menu');
	public readonly changes: string[] = [];

	public details(details: BrnPopoverChangeDetails): void {
		this.changes.push(`${details.open} ${details.reason}`);
		if (!details.open) details.preventUnmountOnClose();
	}
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
const menuOpen = () => find('menu')?.hasAttribute('data-open') === true;

function enterWithMouse(): void {
	const trigger = get('trigger');
	trigger.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
	trigger.dispatchEvent(new PointerEvent('pointermove', { pointerType: 'mouse', bubbles: true }));
}

describe('BrnMenu kept mounted by preventUnmountOnClose()', () => {
	let fixture: ComponentFixture<HeldHost>;
	let host: HeldHost;

	beforeEach(async () => {
		fixture = TestBed.createComponent(HeldHost);
		host = fixture.componentInstance;
		await settle(fixture);
		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		expect(find('menu')).not.toBeNull();
		expect(menuOpen()).toBe(false);
		host.changes.length = 0;
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('cancels a pending hover open when the `close` action is called while the popup is still mounted [menu-574]', async () => {
		enterWithMouse();
		host.menu().api.close();
		await wait(200);
		await settle(fixture);
		expect(host.changes).toEqual([]);
		expect(menuOpen()).toBe(false);
	});

	it('reopens a popup that is still mounted once the hover delay ends without a `close` action [menu-575]', async () => {
		enterWithMouse();
		await wait(200);
		await settle(fixture);
		expect(host.changes).toEqual(['true trigger-hover']);
		expect(menuOpen()).toBe(true);
	});
});
