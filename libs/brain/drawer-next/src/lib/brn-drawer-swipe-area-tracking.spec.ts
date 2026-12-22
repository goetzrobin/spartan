import { afterNextRender, ChangeDetectionStrategy, Component, type ElementRef, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnDrawerImports } from '../index';
import { pointer, step, SwipeAreaHost, touch, until } from './brn-drawer-swipe-area-testing.test';
import { find, need, settle } from './brn-drawer-testing.test';

const STILL_MS = 100;

interface ChangesHost {
	readonly changes: boolean[];
}

@Component({
	imports: [BrnDrawerImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDrawer (openChange)="changes.push($event)">
			<div style="width: 200px; overflow-x: auto">
				<div style="width: 1000px">
					<div brnDrawerSwipeArea data-testid="swipe-area" style="height: 200px"></div>
				</div>
			</div>
		</div>
	`,
})
class SidewaysScrollerHost implements ChangesHost {
	public readonly changes: boolean[] = [];
}

@Component({
	imports: [BrnDrawerImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDrawer (openChange)="changes.push($event)">
			<div brnDrawerSwipeArea data-testid="swipe-area" style="height: 200px">
				<div data-brn-swipe-ignore="x" style="height: 200px"></div>
			</div>
		</div>
	`,
})
class MarkedHost implements ChangesHost {
	public readonly changes: boolean[] = [];
}

@Component({
	imports: [BrnDrawerImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div #scroller>
			<div brnDrawer (openChange)="changes.push($event)">
				<div brnDrawerSwipeArea data-testid="swipe-area" style="height: 200px"></div>
			</div>
		</div>
	`,
})
class SlottedHost implements ChangesHost {
	public readonly scroller = viewChild.required<ElementRef<HTMLElement>>('scroller');
	public readonly changes: boolean[] = [];

	constructor() {
		afterNextRender(() => {
			const root = this.scroller().nativeElement.attachShadow({ mode: 'open' });
			root.innerHTML =
				'<div style="width: 200px; overflow-x: auto"><div style="width: 1000px"><slot></slot></div></div>';
		});
	}
}

function secondFinger(area: HTMLElement, type: 'touchstart' | 'touchend' | 'touchcancel'): void {
	const first = new Touch({ identifier: 1, target: area, clientX: 10, clientY: 260 });
	const second = new Touch({ identifier: 2, target: area, clientX: 200, clientY: 300 });
	const touches = type === 'touchstart' ? [first, second] : [first];
	area.dispatchEvent(new TouchEvent(type, { bubbles: true, cancelable: true, touches, changedTouches: [second] }));
}

describe('BrnDrawerSwipeArea tracking, from Base UI useSwipeDismiss.ts', () => {
	let fixture: ComponentFixture<SwipeAreaHost>;
	let host: SwipeAreaHost;

	beforeEach(async () => {
		fixture = TestBed.createComponent(SwipeAreaHost);
		host = fixture.componentInstance;
		host.withPopup.set(true);
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	async function move(point: { x: number; y: number }, time: number): Promise<void> {
		pointer(need('swipe-area'), 'pointermove', point, time, { buttons: 1 });
		await settle(fixture);
	}

	it('opens on the first pixel in the opening direction', async () => {
		pointer(need('swipe-area'), 'pointerdown', { x: 10, y: 300 }, 1, { buttons: 1 });
		await move({ x: 10, y: 299 }, 17);
		expect(host.changes).toEqual([true]);
	});

	it('opens a swipe that starts sideways once it goes mainly in the opening direction', async () => {
		pointer(need('swipe-area'), 'pointerdown', { x: 10, y: 300 }, 1, { buttons: 1 });
		await move({ x: 30, y: 298 }, 17);
		expect(host.changes).toEqual([]);
		await move({ x: 30, y: 150 }, 33);
		expect(host.changes).toEqual([true]);
	});

	it.each(['touchend', 'touchcancel'] as const)(
		'restarts at a second finger, so its %s leaves the drawer open and ends the swipe',
		async (type) => {
			const area = need('swipe-area');
			touch(area, 'touchstart', { x: 10, y: 300 });
			await step(fixture);
			touch(area, 'touchmove', { x: 10, y: 260 });
			await settle(fixture);
			expect(host.changes).toEqual([true]);

			await new Promise((resolve) => setTimeout(resolve, STILL_MS));
			secondFinger(area, 'touchstart');
			await step(fixture);
			secondFinger(area, type);
			await settle(fixture);
			expect(host.changes).toEqual([true]);
			expect(area).not.toHaveAttribute('data-swiping');
		},
	);

	it('decides a release from the last move, not from where the pointer was let go', async () => {
		pointer(need('swipe-area'), 'pointerdown', { x: 10, y: 300 }, 1, { buttons: 1 });
		await move({ x: 10, y: 299 }, 100);
		await move({ x: 10, y: 260 }, 1000);
		pointer(need('swipe-area'), 'pointerup', { x: 10, y: 100 }, 2000, { buttons: 0 });
		await until(fixture, () => find('popup') === null);
		expect(host.changes).toEqual([true, false]);
	});
});

async function sidewaysThenUp(area: HTMLElement, fixture: ComponentFixture<unknown>): Promise<void> {
	touch(area, 'touchstart', { x: 100, y: 180 });
	await step(fixture);
	expect(area).not.toHaveAttribute('data-swiping');
	touch(area, 'touchmove', { x: 80, y: 178 });
	await step(fixture);
	touch(area, 'touchmove', { x: 80, y: 20 });
	await step(fixture);
	touch(area, 'touchend', { x: 80, y: 20 });
	await settle(fixture);
}

describe('BrnDrawerSwipeArea touches that the browser may take, from Base UI useSwipeDismiss.ts', () => {
	it.each([
		{ name: 'in a sideways scroller', host: SidewaysScrollerHost },
		{ name: 'slotted into a sideways scroller of a shadow root', host: SlottedHost },
		{ name: 'over a cross-axis ignore marker', host: MarkedHost },
	])('leaves a touch $name to the browser once it has gone sideways', async ({ host }) => {
		const fixture = TestBed.createComponent<ChangesHost>(host);
		await settle(fixture);
		const area = need('swipe-area');
		await sidewaysThenUp(area, fixture);
		expect(fixture.componentInstance.changes).toEqual([]);
	});

	it('marks such a touch as swiping only once it goes in the opening direction', async () => {
		const fixture = TestBed.createComponent(SidewaysScrollerHost);
		await settle(fixture);
		const area = need('swipe-area');
		touch(area, 'touchstart', { x: 100, y: 180 });
		await step(fixture);
		touch(area, 'touchmove', { x: 100, y: 175 });
		await step(fixture);
		expect(area).not.toHaveAttribute('data-swiping');
		touch(area, 'touchmove', { x: 100, y: 174 });
		await step(fixture);
		expect(area).toHaveAttribute('data-swiping', '');
		expect(fixture.componentInstance.changes).toEqual([true]);
	});
});
