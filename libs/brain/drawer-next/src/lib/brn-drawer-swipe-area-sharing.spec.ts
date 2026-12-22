import { ChangeDetectionStrategy, Component, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { BrnDrawer, BrnDrawerImports } from '../index';
import { type Point, pointer, step, touch } from './brn-drawer-swipe-area-testing.test';
import { need, settle } from './brn-drawer-testing.test';

@Component({
	imports: [BrnDrawerImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDrawer style="padding-top: 150px" (openChange)="changes.push($event)">
			<div brnDrawerSwipeArea data-testid="first" style="width: 200px; height: 200px">
				<button type="button" data-testid="button" style="display: block; width: 200px; height: 100px">Action</button>
			</div>
			<div brnDrawerSwipeArea data-testid="second" style="width: 200px; height: 200px"></div>
			<div data-testid="scroller" style="width: 200px; height: 100px; overflow: auto">
				<div brnDrawerSwipeArea data-testid="scrolled" style="width: 200px; height: 1000px"></div>
			</div>
			<div style="width: 200px; overflow-x: auto">
				<div brnDrawerSwipeArea data-testid="sideways" style="width: 1000px; height: 200px"></div>
			</div>
		</div>
	`,
})
class AreasHost {
	public readonly changes: boolean[] = [];
	public readonly drawer = viewChild.required(BrnDrawer);
}

interface Finger extends Point {
	readonly id: number;
	readonly target: HTMLElement;
}

function fingers(type: string, down: readonly Finger[], changed: Finger): void {
	const item = (finger: Finger) =>
		new Touch({ identifier: finger.id, target: finger.target, clientX: finger.x, clientY: finger.y });
	changed.target.dispatchEvent(
		new TouchEvent(type, {
			bubbles: true,
			cancelable: true,
			composed: true,
			touches: down.map(item),
			changedTouches: [item(changed)],
		}),
	);
}

describe('BrnDrawerSwipeArea beside other areas, fingers and openings, from Base UI useSwipeDismiss.ts', () => {
	let fixture: ComponentFixture<AreasHost>;
	let changes: boolean[];

	beforeEach(async () => {
		fixture = TestBed.createComponent(AreasHost);
		changes = fixture.componentInstance.changes;
		await settle(fixture);
	});

	it('goes on with the swipe of one area when a finger on another area lifts', async () => {
		const one: Finger = { id: 1, target: need('first'), x: 50, y: 300 };
		const two: Finger = { id: 2, target: need('second'), x: 50, y: 300 };
		fingers('touchstart', [one], one);
		await step(fixture);
		fingers('touchstart', [one, two], two);
		await step(fixture);
		fingers('touchend', [one], two);
		await step(fixture);
		expect(need('first')).toHaveAttribute('data-swiping', '');
		const up = { ...one, y: 240 };
		fingers('touchmove', [up], up);
		await step(fixture);
		expect(changes).toEqual([true]);
	});

	it.each(['sideways', 'button'])(
		'keeps the wait of a touch over the %s when another area is tapped',
		async (waiting) => {
			const target = need(waiting);
			const one: Finger = { id: 1, target, x: 50, y: target.getBoundingClientRect().top + 50 };
			const two: Finger = { id: 2, target: need('second'), x: 50, y: 300 };
			fingers('touchstart', [one], one);
			await step(fixture);
			fingers('touchstart', [one, two], two);
			await step(fixture);
			fingers('touchend', [one], two);
			await step(fixture);
			const up = { ...one, y: one.y - 100 };
			fingers('touchmove', [up], up);
			await step(fixture);
			expect(changes).toEqual([true]);
		},
	);

	it('does not start the swipe of a button in one area from a move over another area', async () => {
		const [first, second] = [need('first'), need('second')];
		pointer(need('button'), 'pointerdown', { x: 50, y: 200 }, 1, { buttons: 1 });
		await step(fixture);
		pointer(second, 'pointermove', { x: 50, y: 330 }, 17, { buttons: 1 });
		await step(fixture);
		expect(first).not.toHaveAttribute('data-swiping');
		pointer(second, 'pointermove', { x: 50, y: 290 }, 33, { buttons: 1 });
		await step(fixture);
		expect(changes).toEqual([]);
	});

	it('ends the wait of a touch when the drawer opens, even when it closes again before the next move', async () => {
		const area = need('sideways');
		const { api } = fixture.componentInstance.drawer();
		touch(area, 'touchstart', { x: 50, y: 700 });
		await step(fixture);
		api.open();
		await settle(fixture);
		api.close();
		await settle(fixture);
		changes.length = 0;
		touch(area, 'touchmove', { x: 50, y: 600 });
		await step(fixture);
		expect(area).not.toHaveAttribute('data-swiping');
		expect(changes).toEqual([]);
	});

	it('judges the scroll edge from the last position, which a move with two fingers changes too', async () => {
		const scroller = need('scroller');
		scroller.scrollTop = scroller.scrollHeight;
		const area = need('scrolled');
		const at = (y: number): Finger => ({ id: 1, target: area, x: 50, y });
		const outside: Finger = { id: 2, target: document.body, x: 400, y: 10 };
		fingers('touchstart', [at(480)], at(480));
		await step(fixture);
		fingers('touchmove', [at(420), outside], at(420));
		await step(fixture);
		fingers('touchmove', [at(430)], at(430));
		await step(fixture);
		expect(area).not.toHaveAttribute('data-swiping');
		fingers('touchmove', [at(425)], at(425));
		await step(fixture);
		expect(changes).toEqual([true]);
	});

	it('captures the pointer once, when the swipe starts, and lets it go when another button takes over', async () => {
		const area = need('second');
		const capture = vi.spyOn(area, 'setPointerCapture').mockReturnValue();
		vi.spyOn(area, 'hasPointerCapture').mockReturnValue(true);
		const release = vi.spyOn(area, 'releasePointerCapture').mockReturnValue();
		pointer(area, 'pointerdown', { x: 50, y: 300 }, 1, { buttons: 1 });
		await step(fixture);
		pointer(area, 'pointermove', { x: 60, y: 300 }, 17, { buttons: 1 });
		await step(fixture);
		pointer(area, 'pointermove', { x: 70, y: 300 }, 33, { buttons: 1 });
		await step(fixture);
		expect(capture.mock.calls).toEqual([[1]]);
		expect(release).not.toHaveBeenCalled();
		pointer(area, 'pointermove', { x: 70, y: 300 }, 49, { buttons: 2 });
		await step(fixture);
		expect(release.mock.calls).toEqual([[1]]);
	});

	it('prevents the pointer moves of a running swipe, so that Safari selects no text', async () => {
		const area = need('second');
		expect(pointer(area, 'pointermove', { x: 50, y: 300 }, 1, { buttons: 1 })).toBe(true);
		pointer(area, 'pointerdown', { x: 50, y: 300 }, 2, { buttons: 1 });
		await step(fixture);
		expect(pointer(area, 'pointermove', { x: 60, y: 300 }, 17, { buttons: 1 })).toBe(false);
		expect(pointer(area, 'pointermove', { x: 60, y: 300 }, 33, { buttons: 0 })).toBe(false);
	});

	it('matches a mouse and a pen by their id, where Base UI takes either (useSwipeDismiss.ts:756, 842)', async () => {
		const area = need('second');
		pointer(area, 'pointerdown', { x: 50, y: 300 }, 1, { buttons: 1 });
		await step(fixture);
		pointer(area, 'pointermove', { x: 50, y: 200 }, 17, { buttons: 1, pointerType: 'pen', pointerId: 2 });
		await step(fixture);
		pointer(area, 'pointerup', { x: 50, y: 200 }, 33, { buttons: 0, pointerType: 'pen', pointerId: 2 });
		await step(fixture);
		expect(changes).toEqual([]);
		expect(area).toHaveAttribute('data-swiping', '');
	});
});
