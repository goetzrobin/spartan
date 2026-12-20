import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnMenuImports } from '../index';
import { centre, find, get, pointer, settle, until } from './brn-menu-testing.test';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="padding: 40px">
			<div brnMenu [modal]="false" [sideOffset]="60">
				<button brnMenuTrigger data-testid="trigger" openOnHover [delay]="0">Open Menu</button>
				<div brnMenuPopup *brnMenuPortal data-testid="menu">
					<div brnMenuItem data-testid="item-1">Item 1</div>
					<div brnMenuItem data-testid="item-2">Item 2</div>
				</div>
			</div>
		</div>
	`,
})
class HoverMenuHost {}

describe('BrnMenuTrigger safe-polygon hover bridge', () => {
	let fixture: ComponentFixture<HoverMenuHost>;
	let trigger: HTMLElement;
	let x = 0;
	let exitY = 0;
	let menuTop = 0;

	beforeEach(async () => {
		fixture = TestBed.createComponent(HoverMenuHost);
		await settle(fixture);
		trigger = get('trigger');
		pointer('pointerenter', trigger, centre(trigger), document.body);
		pointer('pointermove', trigger);
		await until(fixture, () => expect(find('menu')).not.toBeNull());
		await settle(fixture);
		const triggerBox = trigger.getBoundingClientRect();
		const menuBox = get('menu').getBoundingClientRect();
		x = Math.min(triggerBox.right, menuBox.right) - 5;
		exitY = triggerBox.bottom;
		menuTop = menuBox.top;
		expect(menuTop - exitY).toBeGreaterThanOrEqual(50);
		pointer('pointerleave', trigger, { x, y: exitY + 1 }, document.body);
	});

	afterEach(() => {
		fixture.destroy();
	});

	const moveTo = (y: number, at = x) => pointer('pointermove', document.body, { x: at, y });

	it('keeps the menu open while the pointer stays inside the corridor and closes when it leaves [ngmenu-79]', async () => {
		moveTo(exitY + 30);
		await settle(fixture);
		expect(find('menu')).not.toBeNull();

		moveTo(exitY + 30, x + 600);

		await until(fixture, () => expect(find('menu')).toBeNull());
	});
});
