import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnDrawerImports, type BrnDrawerSnapPoint, type BrnDrawerSwipeDirection } from '../index';
import { firePointer, need, settle } from './brn-drawer-testing.test';
import { pointHitsAt } from './brn-drawer-viewport-testing.test';

type Point = readonly [number, number];

@Component({
	imports: [BrnDrawerImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDrawer [(open)]="open" [swipeDirection]="direction()" [snapPoints]="snapPoints()">
			<div
				brnDrawerViewport
				*brnDrawerPortal
				data-testid="viewport"
				style="position: fixed; inset: 0 auto auto 0; width: 500px; height: 400px"
			>
				<div brnDrawerPopup data-testid="popup" style="width: 200px; height: 200px">Drawer</div>
			</div>
		</div>
	`,
})
class ThresholdHost {
	public readonly open = signal(true);
	public readonly direction = signal<BrnDrawerSwipeDirection>('down');
	public readonly snapPoints = signal<readonly BrnDrawerSnapPoint[]>([]);
}

const restores: (() => void)[] = [];

afterEach(() => {
	restores.splice(0).forEach((restore) => restore());
});

async function opensAfter(
	direction: BrnDrawerSwipeDirection,
	snapPoints: readonly BrnDrawerSnapPoint[],
	path: readonly Point[],
): Promise<boolean> {
	const fixture = TestBed.createComponent(ThresholdHost);
	const host = fixture.componentInstance;
	host.direction.set(direction);
	host.snapPoints.set(snapPoints);
	await settle(fixture);
	const popup = need('popup');
	restores.push(pointHitsAt(() => popup));
	const viewport = need('viewport');
	firePointer(viewport, { type: 'down', x: 200, y: 200, time: 1000 });
	firePointer(viewport, { type: 'move', x: 200, y: 200, time: 1010 });
	path.forEach(([x, y], index) => {
		firePointer(viewport, { type: 'move', x: 200 + x, y: 200 + y, time: 2000 + index * 1000 });
	});
	const [x, y] = path.at(-1) ?? [0, 0];
	firePointer(viewport, { type: 'up', x: 200 + x, y: 200 + y, time: 9000 });
	await settle(fixture);
	return host.open();
}

describe('BrnDrawerViewport drags decided by their travel, from Base UI useSwipeDismiss.ts', () => {
	it('keeps a horizontal drawer with snap points open when the drag turns back', async () => {
		expect(
			await opensAfter(
				'right',
				['100px'],
				[
					[150, 0],
					[120, 0],
				],
			),
		).toBe(true);
	});

	it('closes a down drawer without a valid snap point when it is pulled up past half its height', async () => {
		expect(await opensAfter('down', ['none'], [[0, -120]])).toBe(false);
	});
});
