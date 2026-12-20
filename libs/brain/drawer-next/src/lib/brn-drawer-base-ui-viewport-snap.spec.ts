import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnDrawerImports, type BrnDrawerSnapPoint, type BrnDrawerSwipeDirection } from '../index';
import { firePointer, need, settle, simulateTimedSwipe, type TimedSwipeStep } from './brn-drawer-testing.test';
import { pointHitsAt } from './brn-drawer-viewport-testing.test';

@Component({
	imports: [BrnDrawerImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnDrawer
			[open]="true"
			(openChange)="opens.push($event)"
			[snapPoints]="snapPoints()"
			[defaultSnapPoint]="defaultSnapPoint()"
			(snapPointChange)="snapChanges.push($event)"
			[snapToSequentialPoints]="sequential()"
			[swipeDirection]="direction()"
		>
			<div
				brnDrawerViewport
				*brnDrawerPortal
				data-testid="viewport"
				style="position: fixed; inset: 0 auto auto 0; width: 500px; height: 400px"
			>
				<div brnDrawerPopup data-testid="popup" [style.height.px]="popupHeight()" style="width: 200px">Drawer</div>
			</div>
		</div>
	`,
})
class SnapGestureHost {
	public readonly snapPoints = signal<readonly BrnDrawerSnapPoint[]>(['200px', '100px']);
	public readonly defaultSnapPoint = signal<BrnDrawerSnapPoint | null | undefined>(undefined);
	public readonly sequential = signal(false);
	public readonly direction = signal<BrnDrawerSwipeDirection>('down');
	public readonly popupHeight = signal(300);
	public readonly opens: boolean[] = [];
	public readonly snapChanges: (BrnDrawerSnapPoint | null)[] = [];
}

interface SnapGestureOptions {
	readonly snapPoints: readonly BrnDrawerSnapPoint[];
	readonly defaultSnapPoint?: BrnDrawerSnapPoint;
	readonly sequential?: boolean;
	readonly direction?: BrnDrawerSwipeDirection;
	readonly popupHeight?: number;
}

const restores: (() => void)[] = [];

afterEach(() => {
	restores.splice(0).forEach((restore) => restore());
});

async function gesture(options: SnapGestureOptions, steps: readonly TimedSwipeStep[]) {
	const fixture = TestBed.createComponent(SnapGestureHost);
	const host = fixture.componentInstance;
	host.snapPoints.set(options.snapPoints);
	host.defaultSnapPoint.set(options.defaultSnapPoint);
	host.sequential.set(options.sequential ?? false);
	host.direction.set(options.direction ?? 'down');
	host.popupHeight.set(options.popupHeight ?? 300);
	await settle(fixture);
	const popup = need('popup');
	restores.push(pointHitsAt(() => popup));
	await simulateTimedSwipe(fixture, popup, steps);
	await settle(fixture);
	return { host, popup };
}

const UNATTRIBUTED_FLICK: readonly TimedSwipeStep[] = [
	{ type: 'down', x: 100, y: 10, time: 1000 },
	{ type: 'move', x: 120, y: 12, time: 1050 },
	{ type: 'move', x: 200, y: 20, time: 1100 },
	{ type: 'move', x: 240, y: 55, time: 1120 },
	{ type: 'up', x: 240, y: 55, time: 1130 },
];

const UNATTRIBUTED_SLOW_DRAG: readonly TimedSwipeStep[] = [
	{ type: 'down', x: 100, y: 100, time: 1000 },
	{ type: 'move', x: 200, y: 120, time: 1100 },
	{ type: 'move', x: 300, y: 170, time: 1400 },
	{ type: 'move', x: 400, y: 190, time: 1900 },
	{ type: 'up', x: 400, y: 190, time: 1950 },
];

function expectSettledWithoutDismissal(host: SnapGestureHost, popup: HTMLElement, snapPoint: BrnDrawerSnapPoint) {
	expect(host.opens).toEqual([]);
	expect(host.snapChanges).not.toContain(null);
	expect(host.snapChanges).toContain(snapPoint);
	expect(popup).not.toHaveAttribute('data-ending-style');
	expect(popup).not.toHaveAttribute('data-swipe-dismiss');
}

describe('BrnDrawerViewport unattributed snap point gestures, from Base UI DrawerViewport.test.tsx', () => {
	it('does not dismiss from a fast swipe that was never attributed to the snap point axis [drw-169]', async () => {
		const { host, popup } = await gesture({ snapPoints: ['200px', '100px'] }, UNATTRIBUTED_FLICK);
		expectSettledWithoutDismissal(host, popup, '100px');
	});

	it('navigates snap points from a drag that was never attributed to the swipe axis [drw-170]', async () => {
		const { host, popup } = await gesture({ snapPoints: ['100px', '200px'] }, [
			{ type: 'down', x: 300, y: 300, time: 1000 },
			{ type: 'move', x: 280, y: 290, time: 1100 },
			{ type: 'move', x: 200, y: 220, time: 1200 },
			{ type: 'move', x: 140, y: 150, time: 1300 },
			{ type: 'up', x: 140, y: 150, time: 1400 },
		]);
		expect(host.snapChanges).toContain('200px');
		expect(host.opens).toEqual([]);
		expect(popup).not.toHaveAttribute('data-ending-style');
	});

	it('does not dismiss from an unattributed fast swipe with snapToSequentialPoints [drw-173]', async () => {
		const options = { snapPoints: ['100px', '200px'], sequential: true } as const;
		const { host, popup } = await gesture(options, UNATTRIBUTED_FLICK);
		expectSettledWithoutDismissal(host, popup, '100px');
	});

	it('settles on the nearest snap point when an unattributed drag ends past the last snap point [drw-175]', async () => {
		const options = { snapPoints: ['200px', '100px'], defaultSnapPoint: '100px' } as const;
		const { host, popup } = await gesture(options, UNATTRIBUTED_SLOW_DRAG);
		expectSettledWithoutDismissal(host, popup, '100px');
	});

	it('settles on the nearest snap point when an unattributed drag ends past the last snap point with snapToSequentialPoints [drw-176]', async () => {
		const options = { snapPoints: ['200px', '100px'], defaultSnapPoint: '100px', sequential: true } as const;
		const { host, popup } = await gesture(options, UNATTRIBUTED_SLOW_DRAG);
		expectSettledWithoutDismissal(host, popup, '100px');
	});
});

function straightDrag(from: readonly [number, number], to: readonly [number, number]): readonly TimedSwipeStep[] {
	return [
		{ type: 'down', x: from[0], y: from[1], time: 1000 },
		{ type: 'move', x: from[0] + Math.sign(to[0] - from[0]), y: from[1] + Math.sign(to[1] - from[1]), time: 1100 },
		{ type: 'move', x: to[0], y: to[1], time: 1200 },
		{ type: 'up', x: to[0], y: to[1], time: 1300 },
	];
}

describe('BrnDrawerViewport snap point fallbacks, from Base UI DrawerViewport.test.tsx', () => {
	it('uses regular horizontal dismissal when snap points are configured [drw-168]', async () => {
		const options = { snapPoints: ['100px', '200px'], direction: 'left' } as const;
		const { host } = await gesture(options, straightDrag([180, 10], [40, 10]));
		expect(host.opens).toEqual([false]);
	});

	it('does not resolve snap points before the popup has a measurable height [drw-178]', async () => {
		const { host } = await gesture({ snapPoints: ['100px', '200px'], popupHeight: 0 }, straightDrag([0, 0], [0, 40]));
		expect(host.opens).toEqual([]);
	});

	it('falls back to regular dismissal when all snap points are invalid [drw-179]', async () => {
		const { host } = await gesture({ snapPoints: ['50%'], popupHeight: 200 }, straightDrag([0, 0], [0, 140]));
		expect(host.opens).toEqual([false]);
	});
});

describe('BrnDrawerViewport damped snap point movement, from Base UI DrawerViewport.test.tsx', () => {
	it('keeps damped snap-point styles when a duplicate-coordinate pointermove arrives [drw-145]', async () => {
		const fixture = TestBed.createComponent(SnapGestureHost);
		fixture.componentInstance.snapPoints.set(['100px', 1]);
		fixture.componentInstance.popupHeight.set(100);
		await settle(fixture);
		const viewport = need('viewport');
		const popup = need('popup');
		restores.push(pointHitsAt(() => popup));
		const step = async (type: TimedSwipeStep['type'], x: number, y: number, time: number) => {
			firePointer(viewport, { type, x, y, time });
			await settle(fixture);
		};

		await step('down', 0, 100, 1000);
		await step('move', 0, 100, 1010);
		await step('move', 0, 0, 1020);

		expect(popup.style.transform).toBe('');
		const dampedMovementY = popup.style.getPropertyValue('--drawer-swipe-movement-y');
		expect(dampedMovementY).toBe('-10px');

		await step('move', 0, 0, 1030);
		expect(popup.style.transform).toBe('');
		expect(popup.style.getPropertyValue('--drawer-swipe-movement-y')).toBe(dampedMovementY);

		await step('move', 5, 0, 1040);
		expect(popup.style.transform).toBe('');
		expect(popup.style.getPropertyValue('--drawer-swipe-movement-y')).toBe(dampedMovementY);
	});
});
