import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnMenuImports } from '../index';
import { get, settle } from './brn-menu-testing.test';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu>
			<button brnMenuTrigger data-testid="trigger">Open</button>
			<div brnMenuPopup *brnMenuPortal data-testid="popup">
				<input data-testid="inside-1" />
				<div brnMenuItem data-testid="close">Close</div>
			</div>
		</div>
	`,
})
class ScreenReaderHost {}

describe('BrnMenu popup focus conformance, screen reader press', () => {
	let fixture: ComponentFixture<ScreenReaderHost>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(ScreenReaderHost);
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('moves focus into the popup right away when a screen reader press opens it [menu-843]', () => {
		const trigger = get('trigger');
		const init = { bubbles: true, cancelable: true, composed: true };
		trigger.dispatchEvent(
			new PointerEvent('pointerdown', { ...init, pointerType: 'mouse', width: 1, height: 1, pressure: 0, buttons: 0 }),
		);
		trigger.dispatchEvent(new PointerEvent('click', { ...init, pointerType: 'mouse', detail: 0 }));
		fixture.detectChanges();
		TestBed.tick();

		expect(get('popup').contains(document.activeElement)).toBe(true);
	});
});
