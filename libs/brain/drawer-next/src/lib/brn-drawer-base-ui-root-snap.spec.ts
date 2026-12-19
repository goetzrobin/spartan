import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnDrawerImports, type BrnDrawerSnapPoint, type BrnDrawerSwipeDirection } from '../index';
import { find, need, settle, simulateTimedDownSwipe, simulateTimedSwipe } from './brn-drawer-testing.test';

const FRAME = 'position: fixed; top: 0; left: 0; width: 300px; height: 600px';

@Component({
	imports: [BrnDrawerImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<output data-testid="active-snap">{{ snapPoint() }}</output>
		<div
			brnDrawer
			[open]="open()"
			(openChange)="changed($event)"
			[snapPoints]="snapPoints"
			[snapPoint]="snapPoint()"
			(snapPointChange)="snapPoint.set($event)"
			[snapToSequentialPoints]="sequential()"
			[swipeDirection]="direction()"
			[keepMounted]="keepMounted()"
		>
			<div brnDrawerViewport *brnDrawerPortal data-testid="viewport" style="${FRAME}">
				<div brnDrawerBackdrop data-testid="backdrop"></div>
				<div brnDrawerPopup data-testid="popup" style="${FRAME}">Drawer</div>
			</div>
		</div>
	`,
})
class GestureHost {
	public readonly snapPoints: readonly BrnDrawerSnapPoint[] = ['100px', '300px', 1];
	public readonly snapPoint = signal<BrnDrawerSnapPoint | null>('100px');
	public readonly open = signal(true);
	public readonly opens: boolean[] = [];
	public readonly sequential = signal(false);
	public readonly direction = signal<BrnDrawerSwipeDirection>('down');
	public readonly keepMounted = signal(false);
	public readonly rejectClose = signal(false);

	changed(open: boolean): void {
		this.opens.push(open);
		if (!this.rejectClose()) this.open.set(open);
	}
}

interface GestureOptions {
	readonly initialSnapPoint: BrnDrawerSnapPoint | null;
	readonly sequential?: boolean;
	readonly direction?: BrnDrawerSwipeDirection;
	readonly keepMounted?: boolean;
	readonly rejectClose?: boolean;
}

async function renderGesture(options: GestureOptions) {
	const fixture = TestBed.createComponent(GestureHost);
	const host = fixture.componentInstance;
	host.snapPoint.set(options.initialSnapPoint);
	host.sequential.set(options.sequential ?? false);
	host.direction.set(options.direction ?? 'down');
	host.keepMounted.set(options.keepMounted ?? false);
	host.rejectClose.set(options.rejectClose ?? false);
	await settle(fixture);
	return fixture;
}

function drag(y: readonly [number, number, number], times: readonly [number, number, number]) {
	return [
		{ type: 'down', x: 100, y: y[0], time: times[0] },
		{ type: 'move', x: 100, y: y[1], time: times[1] },
		{ type: 'move', x: 100, y: y[2], time: times[2] },
		{ type: 'up', x: 100, y: y[2], time: times[2] + 1 },
	] as const;
}

function activeSnap(): string | null {
	return need('active-snap').textContent;
}

describe('BrnDrawer snap point gestures, from Base UI DrawerRoot.test.tsx', () => {
	it('allows dragging past a snap point when snapToSequentialPoints is enabled [drw-20]', async () => {
		const fixture = await renderGesture({ initialSnapPoint: '100px', sequential: true });
		await simulateTimedDownSwipe(fixture, need('viewport'), 500, 50, 1000, 1010, 1040);
		expect(activeSnap()).toBe('1');
	});

	it.each([false, true])(
		'advances on a short flick with a trailing stationary sample: %s [drw-21]',
		async (phantom) => {
			const fixture = await renderGesture({ initialSnapPoint: '100px', sequential: true });
			await simulateTimedSwipe(fixture, need('viewport'), [
				{ type: 'down', x: 100, y: 500, time: 992 },
				{ type: 'move', x: 100, y: 500, time: 1000 },
				{ type: 'move', x: 100, y: 488, time: 1016 },
				{ type: 'move', x: 100, y: 476, time: 1032 },
				{ type: 'move', x: 100, y: 464, time: 1048 },
				...(phantom ? [{ type: 'move' as const, x: 100, y: 463.5, time: 1064 }] : []),
				{ type: 'up', x: 100, y: phantom ? 463.5 : 464, time: phantom ? 1072 : 1056 },
			]);
			expect(activeSnap()).toBe('300px');
		},
	);

	it('stays on the current snap point after repeated stationary samples [drw-22]', async () => {
		const fixture = await renderGesture({ initialSnapPoint: '100px', sequential: true });
		await simulateTimedSwipe(fixture, need('viewport'), [
			{ type: 'down', x: 100, y: 500, time: 992 },
			{ type: 'move', x: 100, y: 500, time: 1000 },
			{ type: 'move', x: 100, y: 460, time: 1016 },
			{ type: 'move', x: 100, y: 460, time: 1032 },
			{ type: 'move', x: 100, y: 460, time: 1048 },
			{ type: 'move', x: 100, y: 460, time: 1064 },
			{ type: 'up', x: 100, y: 460, time: 1072 },
		]);
		expect(activeSnap()).toBe('100px');
	});

	it('advances to the next snap point on fast flicks when snapToSequentialPoints is enabled [drw-23]', async () => {
		const fixture = await renderGesture({ initialSnapPoint: '100px', sequential: true });
		await simulateTimedDownSwipe(fixture, need('viewport'), 500, 460, 2000, 2010, 2050);
		expect(activeSnap()).toBe('300px');
	});

	it('keeps the drawer open when the release velocity reverses during an upward swipe [drw-25]', async () => {
		const fixture = await renderGesture({ initialSnapPoint: '100px' });
		await simulateTimedSwipe(fixture, need('viewport'), [
			{ type: 'down', x: 100, y: 300, time: 1000 },
			{ type: 'move', x: 100, y: 299, time: 1003 },
			{ type: 'move', x: 100, y: 120, time: 1010 },
			{ type: 'move', x: 100, y: 140, time: 1015 },
			{ type: 'up', x: 100, y: 140, time: 1025 },
		]);
		expect(fixture.componentInstance.opens).not.toContain(false);
	});

	it('chooses the nearest sequential snap point on a slow drag [drw-26]', async () => {
		const fixture = await renderGesture({ initialSnapPoint: '100px', sequential: true });
		await simulateTimedSwipe(fixture, need('viewport'), drag([500, 499, 350], [1000, 1010, 2010]));
		expect(activeSnap()).toBe('300px');
	});

	it('advances a sequential snap point toward dismissal [drw-27]', async () => {
		const fixture = await renderGesture({ initialSnapPoint: 1, sequential: true });
		await simulateTimedSwipe(fixture, need('viewport'), drag([100, 101, 140], [1000, 1010, 1020]));
		expect(activeSnap()).toBe('300px');
	});

	it('dismisses past the final sequential snap point [drw-28]', async () => {
		const fixture = await renderGesture({ initialSnapPoint: '100px', sequential: true });
		await simulateTimedSwipe(fixture, need('viewport'), drag([100, 101, 160], [1000, 1010, 1020]));
		await settle(fixture);
		expect(find('popup')).toBe(null);
	});

	it('dismisses when a slow snap-point drag ends closer to closed [drw-29]', async () => {
		const fixture = await renderGesture({ initialSnapPoint: '100px', sequential: true });
		await simulateTimedSwipe(fixture, need('viewport'), drag([100, 101, 180], [1000, 1010, 2010]));
		await settle(fixture);
		expect(find('popup')).toBe(null);
	});

	it('dismisses from upward snap points using upward velocity [drw-30]', async () => {
		const fixture = await renderGesture({ initialSnapPoint: '100px', direction: 'up' });
		await simulateTimedSwipe(fixture, need('viewport'), drag([500, 499, 420], [1000, 1010, 1020]));
		await settle(fixture);
		expect(find('popup')).toBe(null);
	});

	it('opens from a controlled null snap point [drw-31]', async () => {
		const fixture = await renderGesture({ initialSnapPoint: null });
		await simulateTimedSwipe(fixture, need('viewport'), drag([100, 99, 60], [1000, 1010, 1020]));
		expect(activeSnap()).toBe('1');
	});

	it('dismisses from a controlled null snap point [drw-32]', async () => {
		const fixture = await renderGesture({ initialSnapPoint: null });
		await simulateTimedSwipe(fixture, need('viewport'), drag([100, 101, 160], [1000, 1010, 1020]));
		await settle(fixture);
		expect(find('popup')).toBe(null);
	});

	it('keeps the first sequential snap point on a fast opening flick [drw-33]', async () => {
		const fixture = await renderGesture({ initialSnapPoint: 1, sequential: true });
		await simulateTimedSwipe(fixture, need('viewport'), drag([100, 99, 40], [1000, 1010, 1020]));
		expect(activeSnap()).toBe('1');
	});

	it('keeps the current snap point after a sub-threshold drag [drw-34]', async () => {
		const fixture = await renderGesture({ initialSnapPoint: '300px' });
		await simulateTimedSwipe(fixture, need('viewport'), drag([100, 101, 105], [1000, 1010, 2010]));
		expect(activeSnap()).toBe('300px');
	});

	it('dismisses a non-sequential snap point when closed is nearest [drw-35]', async () => {
		const fixture = await renderGesture({ initialSnapPoint: '100px' });
		await simulateTimedSwipe(fixture, need('viewport'), drag([100, 101, 180], [1000, 1010, 2010]));
		await settle(fixture);
		expect(find('popup')).toBe(null);
	});

	it('finishes a controlled accepted dismissal while kept mounted [drw-36]', async () => {
		const fixture = await renderGesture({ initialSnapPoint: '100px', sequential: true, keepMounted: true });
		await simulateTimedSwipe(fixture, need('viewport'), drag([100, 101, 160], [1000, 1010, 1020]));
		await settle(fixture);
		expect(need('popup')).toHaveAttribute('data-closed', '');
	});

	it('restores a snap point when a controlled parent rejects dismissal [drw-37]', async () => {
		const fixture = await renderGesture({ initialSnapPoint: '300px', rejectClose: true });
		await simulateTimedSwipe(fixture, need('viewport'), drag([100, 101, 160], [1000, 1010, 1020]));
		await settle(fixture);
		expect(activeSnap()).toBe('300px');
		expect(need('popup')).toHaveAttribute('data-open', '');
	});
});

@Component({
	imports: [BrnDrawerImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDrawer [defaultOpen]="true" swipeDirection="down">
			<div brnDrawerViewport *brnDrawerPortal data-testid="viewport" style="position: fixed; inset: 0">
				<div brnDrawerPopup data-testid="popup" style="position: fixed; top: 0; left: 0; width: 300px; height: 200px">
					Drawer
				</div>
			</div>
		</div>
	`,
})
class UncontrolledHost {}

describe('BrnDrawer uncontrolled swipe, from Base UI DrawerRoot.test.tsx', () => {
	it('closes an uncontrolled drawer after a slow long drag [drw-38]', async () => {
		const fixture = TestBed.createComponent(UncontrolledHost);
		await settle(fixture);
		await simulateTimedSwipe(fixture, need('viewport'), drag([100, 101, 250], [1000, 1010, 2010]));
		await settle(fixture);
		expect(find('popup')).toBe(null);
	});
});
