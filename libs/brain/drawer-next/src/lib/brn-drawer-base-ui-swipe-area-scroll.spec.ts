import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { brnTouch, brnTouchEvent } from '@spartan-ng/brain/testing';
import { BrnDrawerImports } from '../index';
import { stamped } from './brn-drawer-swipe-area-testing.test';
import { need, settle } from './brn-drawer-testing.test';

type Axis = 'x' | 'y';

@Component({
	imports: [BrnDrawerImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDrawer>
			<div
				data-testid="scroll"
				[style]="axis() === 'x' ? 'width: 200px; overflow-x: auto' : 'height: 200px; overflow-y: auto'"
			>
				<div [style]="axis() === 'x' ? 'width: 1000px' : 'height: 1000px'">
					<div brnDrawerSwipeArea data-testid="swipe-area" [style.height.px]="axis() === 'x' ? 200 : 1000"></div>
				</div>
			</div>
		</div>
	`,
})
class ScrollAreaHost {
	public readonly axis = signal<Axis>('x');
}

async function render(axis: Axis) {
	const fixture = TestBed.createComponent(ScrollAreaHost);
	fixture.componentInstance.axis.set(axis);
	await settle(fixture);
	return { fixture, scroll: need('scroll'), area: need('swipe-area') };
}

interface TouchInit {
	readonly x: number;
	readonly y: number;
	readonly cancelable?: boolean;
	readonly time?: number;
}

function fire(area: HTMLElement, type: 'touchstart' | 'touchmove' | 'touchend', init: TouchInit): void {
	const item = brnTouch({ identifier: 1, target: area, clientX: init.x, clientY: init.y });
	const event = brnTouchEvent(type, {
		bubbles: true,
		cancelable: init.cancelable ?? true,
		touches: type === 'touchend' ? [] : [item],
		changedTouches: [item],
	});
	area.dispatchEvent(init.time === undefined ? event : stamped(event, init.time));
}

describe('BrnDrawerSwipeArea inside scroll containers, from Base UI DrawerSwipeArea.test.tsx', () => {
	it.each([
		{ name: 'cancelable', cancelable: true },
		{ name: 'non-cancelable', cancelable: false },
	])(
		'opens on a single $name touch move flick inside a cross-axis scroll container [drw-290]',
		async ({ cancelable }) => {
			const { fixture, scroll, area } = await render('x');
			expect(scroll.scrollWidth).toBeGreaterThan(scroll.clientWidth);

			fire(area, 'touchstart', { x: 10, y: 120 });
			fire(area, 'touchmove', { x: 10, y: 40, cancelable });
			fire(area, 'touchend', { x: 10, y: 40 });
			await settle(fixture);

			expect(area).toHaveAttribute('data-open', '');
		},
	);

	it.each<{ readonly name: string; readonly axis: Axis }>([
		{ name: 'a cross-axis scroll container', axis: 'x' },
		{ name: 'a scroll container at its edge', axis: 'y' },
	])('keeps the velocity of a single touch move flick inside $name [drw-291]', async ({ axis }) => {
		const { fixture, scroll, area } = await render(axis);
		scroll.scrollTop = scroll.scrollHeight;
		expect(scroll.scrollTop > 0).toBe(axis === 'y');

		fire(area, 'touchstart', { x: 10, y: 150, time: 1 });
		await settle(fixture);
		fire(area, 'touchmove', { x: 10, y: 130, time: 17 });
		await settle(fixture);
		expect(area).toHaveAttribute('data-open', '');

		fire(area, 'touchend', { x: 10, y: 130, time: 33 });
		await settle(fixture);
		expect(area).toHaveAttribute('data-open', '');
	});
});

interface DirCase {
	readonly name: string;
	readonly dir: 'ltr' | 'rtl';
	readonly containerWidth?: number;
	readonly width?: number;
	readonly reverse?: boolean;
	readonly zoom?: number;
	readonly scrollLeft: number;
	readonly tolerance?: number;
	readonly dx: number;
	readonly open: boolean;
}

@Component({
	imports: [BrnDrawerImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDrawer [swipeDirection]="given().dx > 0 ? 'left' : 'right'">
			<div
				data-testid="scroll"
				[attr.dir]="given().dir"
				style="overflow-x: auto; flex-direction: row-reverse"
				[style.width.px]="given().containerWidth ?? 200"
				[style.display]="given().reverse ? 'flex' : 'block'"
				[style.zoom]="given().zoom ?? null"
			>
				<div style="flex-shrink: 0" [style.width.px]="given().width ?? 1000">
					<div brnDrawerSwipeArea data-testid="swipe-area" style="height: 200px"></div>
				</div>
			</div>
		</div>
	`,
})
class DirScrollHost {
	public readonly given = signal<DirCase>({ name: '', dir: 'ltr', scrollLeft: 0, dx: 20, open: false });
}

const DIR_CASES: readonly DirCase[] = [
	{ name: 'opens from the left edge', dir: 'rtl', scrollLeft: -800, dx: 20, open: true },
	{
		name: 'opens from the left edge with fractional content',
		dir: 'rtl',
		width: 999.5,
		scrollLeft: -800,
		tolerance: 1,
		dx: 20,
		open: true,
	},
	{ name: 'opens from the right edge', dir: 'rtl', scrollLeft: 0, dx: -20, open: true },
	{
		name: 'stays closed at the opposite edge with 1px of overflow',
		dir: 'rtl',
		width: 201,
		scrollLeft: 0,
		dx: 20,
		open: false,
	},
	{ name: 'stays closed midway', dir: 'rtl', scrollLeft: -400, dx: 20, open: false },
	{ name: 'opens at the left edge of a reversed row', dir: 'rtl', reverse: true, scrollLeft: 0, dx: 20, open: true },
	{
		name: 'opens at the fractional right edge of a reversed row',
		dir: 'rtl',
		reverse: true,
		zoom: 1.25,
		containerWidth: 200.4,
		width: 999.5,
		scrollLeft: 800,
		tolerance: 2,
		dx: -20,
		open: true,
	},
	{
		name: 'stays closed 2px before the right edge of a reversed row',
		dir: 'rtl',
		reverse: true,
		scrollLeft: 798,
		dx: -20,
		open: false,
	},
	{
		name: 'stays closed midway through a reversed row',
		dir: 'rtl',
		reverse: true,
		scrollLeft: 400,
		dx: -20,
		open: false,
	},
	{ name: 'opens at the right edge of a reversed row', dir: 'ltr', reverse: true, scrollLeft: 0, dx: -20, open: true },
	{
		name: 'stays closed midway through a reversed row',
		dir: 'ltr',
		reverse: true,
		scrollLeft: -400,
		dx: 20,
		open: false,
	},
];

describe('BrnDrawerSwipeArea scroll edges by writing direction, from Base UI DrawerSwipeArea.test.tsx', () => {
	it.each(DIR_CASES)('$name on a flick in a scroll container with dir="$dir" [drw-292]', async (given) => {
		const fixture = TestBed.createComponent(DirScrollHost);
		fixture.componentInstance.given.set(given);
		await settle(fixture);
		const scroll = need('scroll');
		const area = need('swipe-area');
		scroll.scrollLeft = given.scrollLeft;
		expect(Math.abs(scroll.scrollLeft - given.scrollLeft)).toBeLessThanOrEqual(given.tolerance ?? 0);
		expect(area).not.toHaveAttribute('data-open');
		expect(area.style.touchAction).toBe('pan-y');

		const rect = scroll.getBoundingClientRect();
		const x = rect.left + 100;
		const y = rect.top + 100;
		fire(area, 'touchstart', { x, y, time: 1 });
		await settle(fixture);
		fire(area, 'touchmove', { x: x + given.dx, y, time: 17 });
		await settle(fixture);
		fire(area, 'touchend', { x: x + given.dx, y, time: 33 });
		await settle(fixture);

		expect(area.hasAttribute('data-open')).toBe(given.open);
	});
});
