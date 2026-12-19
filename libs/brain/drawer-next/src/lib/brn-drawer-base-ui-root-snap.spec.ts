import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnDrawerImports, type BrnDrawerSnapPoint, type BrnDrawerSwipeDirection } from '../index';
import { need, settle, simulateTimedSwipe } from './brn-drawer-testing.test';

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
	it('restores a snap point when a controlled parent rejects dismissal [drw-37]', async () => {
		const fixture = await renderGesture({ initialSnapPoint: '300px', rejectClose: true });
		await simulateTimedSwipe(fixture, need('viewport'), drag([100, 101, 160], [1000, 1010, 1020]));
		await settle(fixture);
		expect(activeSnap()).toBe('300px');
		expect(need('popup')).toHaveAttribute('data-open', '');
	});
});
