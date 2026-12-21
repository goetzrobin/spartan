import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnMenuImports } from '../index';
import { centre, find, get, pointer, settle, until } from './brn-menu-testing.test';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<input data-testid="before" />
		<div brnMenu>
			<button brnMenuTrigger data-testid="trigger" [openOnHover]="true" [delay]="0" [closeDelay]="0">Hover me</button>
			<div brnMenuPopup *brnMenuPortal data-testid="menu">
				<button brnMenuItem>Item</button>
			</div>
		</div>
	`,
})
class HoverMenuHost {}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<input data-testid="before" />
		<div brnMenu>
			<button brnMenuTrigger data-testid="a" [openOnHover]="true" [delay]="0" [closeDelay]="200">A</button>
			<div brnMenuPopup *brnMenuPortal data-testid="menu-a">
				<button brnMenuItem data-testid="a-item">A item</button>
			</div>
		</div>
		<div brnMenu>
			<button brnMenuTrigger data-testid="b" [openOnHover]="true" [delay]="0" [closeDelay]="0">B</button>
			<div brnMenuPopup *brnMenuPortal data-testid="menu-b">
				<button brnMenuItem>B item</button>
			</div>
		</div>
	`,
})
class UngroupedHoverMenusHost {}

function hoverOpen(fixture: ComponentFixture<unknown>, trigger: HTMLElement): Promise<void> {
	pointer('pointerenter', trigger, centre(trigger), document.body);
	pointer('pointermove', trigger);
	return until(fixture, () => {
		expect(trigger.hasAttribute('data-popup-open')).toBe(true);
	});
}

function pointerAway(fixture: ComponentFixture<unknown>, trigger: HTMLElement, menu = 'menu'): Promise<void> {
	const box = trigger.getBoundingClientRect();
	pointer('pointerleave', trigger, { x: box.left - 1, y: box.top - 1 }, document.body);
	document.dispatchEvent(
		new PointerEvent('pointermove', {
			pointerType: 'mouse',
			clientX: box.left - 300,
			clientY: box.top - 300,
			bubbles: true,
		}),
	);
	return until(fixture, () => {
		expect(find(menu)).toBeNull();
	});
}

describe('BrnMenu opened on hover', () => {
	it('leaves focus where it was when the pointer moves away [ngmenu-93]', async () => {
		const fixture = TestBed.createComponent(HoverMenuHost);
		await settle(fixture);
		const before = get('before');
		before.focus();

		await hoverOpen(fixture, get('trigger'));
		await pointerAway(fixture, get('trigger'));

		expect(document.activeElement).toBe(before);
		fixture.destroy();
	});

	it('does not focus the trigger when nothing had focus before the hover [ngmenu-94]', async () => {
		const fixture = TestBed.createComponent(HoverMenuHost);
		await settle(fixture);
		(document.activeElement as HTMLElement | null)?.blur();

		await hoverOpen(fixture, get('trigger'));
		await pointerAway(fixture, get('trigger'));

		expect(document.activeElement).not.toBe(get('trigger'));
		expect(document.activeElement).toBe(document.body);
		fixture.destroy();
	});

	it('leaves focus where it was when another menu opens before the first one has closed [ngmenu-96]', async () => {
		const fixture = TestBed.createComponent(UngroupedHoverMenusHost);
		await settle(fixture);
		const before = get('before');
		before.focus();

		await hoverOpen(fixture, get('a'));
		const box = get('a').getBoundingClientRect();
		pointer('pointerleave', get('a'), { x: box.right + 1, y: box.top + 1 }, get('b'));
		await hoverOpen(fixture, get('b'));
		await until(fixture, () => {
			expect(find('menu-a')).toBeNull();
		});
		await pointerAway(fixture, get('b'), 'menu-b');

		expect(document.activeElement).toBe(before);
		fixture.destroy();
	});
});
