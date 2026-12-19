import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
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
	const item = new Touch({ identifier: 1, target: area, clientX: init.x, clientY: init.y });
	const event = new TouchEvent(type, {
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
