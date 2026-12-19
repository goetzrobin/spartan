import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnPopoverChangeDetails } from '@spartan-ng/brain/popover-next';
import { BrnMenuImports } from '../index';
import { find, get, settle, until } from './brn-menu-testing.test';

function tapWithTouch(target: Element): void {
	const init = { bubbles: true, cancelable: true, composed: true };
	target.dispatchEvent(new PointerEvent('pointerdown', { ...init, pointerType: 'touch', button: 0 }));
	target.dispatchEvent(new PointerEvent('pointerup', { ...init, pointerType: 'touch' }));
	target.dispatchEvent(new MouseEvent('mousedown', init));
	target.dispatchEvent(new MouseEvent('mouseup', init));
	target.dispatchEvent(new MouseEvent('click', { ...init, detail: 1 }));
}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu (openChangeDetails)="changes.push($event)">
			<button brnMenuTrigger data-testid="trigger">Open menu</button>
			<div brnMenuPopup *brnMenuPortal data-testid="popup">
				<div brnMenuItem>Item</div>
			</div>
		</div>
	`,
})
class TouchHost {
	public readonly changes: BrnPopoverChangeDetails[] = [];
}

describe('BrnMenu popup conformance, touch', () => {
	let fixture: ComponentFixture<TouchHost>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(TouchHost);
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('opens on a tap on the trigger [menu-799]', async () => {
		tapWithTouch(get('trigger'));
		await until(fixture, () => expect(find('popup')).not.toBeNull());

		expect(fixture.componentInstance.changes.at(-1)).toMatchObject({ open: true, reason: 'trigger-press' });
	});

	it('closes on another tap on the trigger [menu-800]', async () => {
		tapWithTouch(get('trigger'));
		await until(fixture, () => expect(find('popup')).not.toBeNull());
		await settle(fixture);

		tapWithTouch(get('trigger'));

		await until(fixture, () => expect(find('popup')).toBeNull());
	});

	it('covers the page with a backdrop when a tap opens it [menu-801]', async () => {
		tapWithTouch(get('trigger'));
		await until(fixture, () => expect(find('popup')).not.toBeNull());

		const backdrops = Array.from(document.querySelectorAll<HTMLElement>('[role="presentation"]')).filter(
			(element) => !element.contains(get('popup')),
		);
		expect(backdrops.some((element) => element.style.position === 'fixed')).toBe(true);
	});
});
