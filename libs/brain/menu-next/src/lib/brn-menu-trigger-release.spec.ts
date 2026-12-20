import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { createBrnMenuHandle } from './brn-menu-handle';
import { get, settle, until } from './brn-menu-testing.test';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [modal]="false">
			<button brnMenuTrigger openOnHover [delay]="0" data-testid="trigger">Open</button>
			<div brnMenuPopup *brnMenuPortal data-testid="popup">
				<div brnMenuItem>Item</div>
			</div>
		</div>
		<div data-testid="outside" style="position: fixed; left: 500px; top: 400px; width: 40px; height: 40px"></div>
	`,
})
class ReleaseHost {}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [modal]="false">
			<button brnMenuTrigger data-testid="trigger">Open</button>
			<div brnMenuPopup *brnMenuPortal data-testid="popup">
				<div brnMenuItem>Item</div>
			</div>
		</div>
		<div data-testid="outside" style="position: fixed; left: 500px; top: 400px; width: 40px; height: 40px"></div>
	`,
})
class ClickHost {}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button brnMenuTrigger [handle]="handle" openOnHover [delay]="0" data-testid="other">Other</button>
		<button brnMenuTrigger [handle]="handle" openOnHover [delay]="0" data-testid="owner" style="margin-left: 80px">
			Owner
		</button>
		<div brnMenu [handle]="handle" [modal]="false">
			<div brnMenuPopup *brnMenuPortal data-testid="popup"><div brnMenuItem>Item</div></div>
		</div>
		<div data-testid="outside" style="position: fixed; left: 500px; top: 400px; width: 40px; height: 40px"></div>
	`,
})
class TwoTriggersHost {
	public readonly handle = createBrnMenuHandle();
}

function fire(target: Element, type: string, init: PointerEventInit = {}): void {
	const options = { bubbles: true, cancelable: true, composed: true, clientX: 520, clientY: 420, ...init };
	target.dispatchEvent(type.startsWith('pointer') ? new PointerEvent(type, options) : new MouseEvent(type, options));
}

describe('BrnMenuTrigger, the release of the gesture that opened the menu', () => {
	let fixture: ComponentFixture<ReleaseHost>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(ReleaseHost);
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('keeps a hover-opened menu open on a release outside after a first release inside', async () => {
		await userEvent.hover(get('trigger'));
		await until(fixture, () => {
			expect(get('trigger').getAttribute('aria-expanded')).toBe('true');
		});

		fire(get('popup'), 'mouseup');
		fire(get('outside'), 'mouseup');
		await settle(fixture);

		expect(get('trigger').getAttribute('aria-expanded')).toBe('true');
	});

	it('keeps a click-opened menu open on a later release outside, as the click ended its press', async () => {
		fixture.destroy();
		const clicked = TestBed.createComponent(ClickHost);
		await settle(clicked);
		await userEvent.click(get('trigger'));
		await until(clicked, () => {
			expect(get('trigger').getAttribute('aria-expanded')).toBe('true');
		});

		fire(get('outside'), 'mouseup');
		await settle(clicked);

		expect(get('trigger').getAttribute('aria-expanded')).toBe('true');
		clicked.destroy();
	});

	it('counts a release on the trigger that opened the menu as inside, whatever another trigger sees', async () => {
		fixture.destroy();
		const two = TestBed.createComponent(TwoTriggersHost);
		await settle(two);
		await userEvent.hover(get('owner'));
		await until(two, () => {
			expect(get('owner').getAttribute('aria-expanded')).toBe('true');
		});

		const box = get('owner').getBoundingClientRect();
		fire(get('owner'), 'mouseup', { clientX: box.left + 2, clientY: box.top + 2 });
		fire(get('outside'), 'mouseup');
		await settle(two);

		expect(get('owner').getAttribute('aria-expanded')).toBe('true');
		two.destroy();
	});
});
