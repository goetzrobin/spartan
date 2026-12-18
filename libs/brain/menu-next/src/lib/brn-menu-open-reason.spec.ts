import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnPopoverChangeDetails } from '@spartan-ng/brain/popover-next';
import { userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { find, get, settle } from './brn-menu-testing.test';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu (openChangeDetails)="refuseMouseOpen($event)">
			<button brnMenuTrigger data-testid="trigger">Open</button>
			<div brnMenuPopup *brnMenuPortal data-testid="menu">
				<button brnMenuItem>Item</button>
			</div>
		</div>
	`,
})
class RefusedMouseOpenHost {
	public refuseMouseOpen(details: BrnPopoverChangeDetails): void {
		if (details.open && details.event instanceof MouseEvent && details.event.detail > 0) details.cancel();
	}
}

describe('BrnMenu open reason', () => {
	let fixture: ComponentFixture<RefusedMouseOpenHost>;

	afterEach(() => {
		fixture.destroy();
	});

	it('does not open from a mouse click when the open is refused [menu-557]', async () => {
		fixture = TestBed.createComponent(RefusedMouseOpenHost);
		await settle(fixture);

		await userEvent.click(get('trigger'));
		await settle(fixture);

		expect(find('menu')).toBeNull();
		expect(get('trigger').getAttribute('aria-expanded')).toBe('false');
	});
});
