import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
	BrnDrawerImports,
	type BrnDrawerChangeDetails,
	type BrnDrawerSnapPoint,
	type BrnDrawerSnapPointChangeDetails,
} from '../index';
import { need, settle, simulateTimedDownSwipe, simulateTimedRightSwipe } from './brn-drawer-testing.test';

const POPUP = 'position: fixed; top: 0; left: 0; width: 300px;';

@Component({
	imports: [BrnDrawerImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDrawer [open]="open()" (openChange)="open.set($event); opens.push($event)" swipeDirection="right">
			<div brnDrawerViewport *brnDrawerPortal data-testid="viewport" style="position: fixed; inset: 0">
				<div brnDrawerPopup data-testid="popup" style="position: fixed; top: 0; left: 0; width: 200px; height: 300px">
					Drawer
				</div>
			</div>
		</div>
	`,
})
class RightHost {
	public readonly open = signal(true);
	public readonly opens: boolean[] = [];
}

@Component({
	imports: [BrnDrawerImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div data-testid="active-snap">{{ snapPoint() }}</div>
		<div
			brnDrawer
			#drawer="brnDrawer"
			[open]="open()"
			(openChangeDetails)="changed($event)"
			[snapPoints]="snapPoints"
			[snapPoint]="controlled() ? snapPoint() : undefined"
			[defaultSnapPoint]="defaultSnapPoint()"
			(snapPointChange)="snapPoint.set($event)"
			(snapPointChangeDetails)="asked($event)"
		>
			<output data-testid="context-active-snap-point">{{ drawer.activeSnapPoint() }}</output>
			<button data-testid="set-canceled" (click)="drawer.setSnapPoint('100px')">Set canceled snap point</button>
			<button data-testid="set-invalid" (click)="drawer.setSnapPoint(999)">Set invalid snap point</button>

			<div
				brnDrawerViewport
				*brnDrawerPortal
				data-testid="viewport"
				style="position: fixed; top: 0; left: 0; width: 300px; height: 600px"
			>
				<div brnDrawerBackdrop data-testid="backdrop"></div>
				<div brnDrawerPopup data-testid="popup" style="${POPUP} height: 600px">
					Drawer
					<button brnDrawerClose data-testid="close">Close</button>
				</div>
			</div>
		</div>
	`,
})
class SnapHost {
	public readonly snapPoints: readonly BrnDrawerSnapPoint[] = ['100px', '300px', 1];
	public readonly open = signal(true);
	public readonly controlled = signal(true);
	public readonly snapPoint = signal<BrnDrawerSnapPoint | null>(1);
	public readonly defaultSnapPoint = signal<BrnDrawerSnapPoint | null | undefined>(undefined);
	public readonly cancelsClose = signal<'never' | 'always' | 'swipe'>('never');
	public readonly cancelsSnapPoint = signal<BrnDrawerSnapPoint | null | undefined>(undefined);
	public readonly asks: BrnDrawerSnapPointChangeDetails[] = [];

	changed(details: BrnDrawerChangeDetails): void {
		const cancels = this.cancelsClose();
		if (!details.open && (cancels === 'always' || (cancels === 'swipe' && details.reason === 'swipe'))) {
			details.cancel();
			return;
		}
		this.open.set(details.open);
	}

	asked(details: BrnDrawerSnapPointChangeDetails): void {
		this.asks.push(details);
		if (details.snapPoint === this.cancelsSnapPoint()) details.cancel();
	}
}

@Component({
	imports: [BrnDrawerImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDrawer [open]="open()" (openChangeDetails)="changed($event)" swipeDirection="down">
			<div
				brnDrawerViewport
				*brnDrawerPortal
				data-testid="viewport"
				style="position: fixed; top: 0; left: 0; width: 300px; height: 300px"
			>
				<div brnDrawerBackdrop data-testid="backdrop"></div>
				<div brnDrawerPopup data-testid="popup" style="${POPUP} height: 200px">Drawer</div>
			</div>
		</div>
	`,
})
class DownHost {
	public readonly open = signal(true);
	public readonly mode = signal<'cancel-swipe' | 'always-open'>('cancel-swipe');
	public readonly changes: BrnDrawerChangeDetails[] = [];

	changed(details: BrnDrawerChangeDetails): void {
		this.changes.push(details);
		if (this.mode() === 'cancel-swipe' && !details.open && details.reason === 'swipe') details.cancel();
	}
}

@Component({
	imports: [BrnDrawerImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDrawerContent>Content</div>
	`,
})
class MissingRootHost {}

async function render<T>(host: new () => T) {
	const fixture = TestBed.createComponent(host);
	await settle(fixture);
	return fixture;
}

describe('BrnDrawer root, from Base UI DrawerRoot.test.tsx', () => {
	it('uses a size-based swipe threshold [drw-2]', async () => {
		const fixture = await render(RightHost);
		const viewport = need('viewport');

		await simulateTimedRightSwipe(fixture, viewport, 100, 190, 1000, 1100, 1600);
		expect(fixture.componentInstance.opens).toEqual([]);

		await simulateTimedRightSwipe(fixture, viewport, 100, 220, 2000, 2100, 2600);
		expect(fixture.componentInstance.opens).toEqual([false]);
	});

	it('resets the active snap point when closing [drw-8]', async () => {
		const fixture = await render(SnapHost);
		need('close').click();
		await settle(fixture);
		expect(need('active-snap').textContent).toBe('100px');
	});

	it('resets to the default snap point when provided [drw-9]', async () => {
		const fixture = TestBed.createComponent(SnapHost);
		fixture.componentInstance.defaultSnapPoint.set('300px');
		fixture.componentInstance.controlled.set(false);
		await settle(fixture);
		expect(need('context-active-snap-point').textContent).toBe('300px');

		need('close').click();
		await settle(fixture);
		expect(need('context-active-snap-point').textContent).toBe('300px');
		expect(need('active-snap').textContent).toBe('300px');
	});

	it('provides event details when snap point changes [drw-10]', async () => {
		const fixture = await render(SnapHost);
		need('close').click();
		await settle(fixture);
		expect(fixture.componentInstance.asks.length).toBeGreaterThan(0);
		expect(fixture.componentInstance.asks[0]?.reason).toBe('close-press');
	});

	it('does not reset snap point when a close is canceled [drw-11]', async () => {
		const fixture = TestBed.createComponent(SnapHost);
		fixture.componentInstance.cancelsClose.set('always');
		await settle(fixture);
		expect(need('active-snap').textContent).toBe('1');

		need('close').click();
		await settle(fixture);
		expect(need('active-snap').textContent).toBe('1');
	});

	it('honors canceled snap point changes and falls back from invalid uncontrolled values [drw-12]', async () => {
		const fixture = TestBed.createComponent(SnapHost);
		fixture.componentInstance.open.set(false);
		fixture.componentInstance.controlled.set(false);
		fixture.componentInstance.defaultSnapPoint.set('300px');
		fixture.componentInstance.cancelsSnapPoint.set('100px');
		await settle(fixture);
		expect(need('context-active-snap-point').textContent).toBe('300px');

		need('set-canceled').click();
		await settle(fixture);
		expect(need('context-active-snap-point').textContent).toBe('300px');

		need('set-invalid').click();
		await settle(fixture);
		expect(need('context-active-snap-point').textContent).toBe('300px');
		const last = fixture.componentInstance.asks.at(-1);
		expect([last?.snapPoint, last?.reason]).toEqual([999, 'none']);
	});

	it('throws a descriptive error when the root context is missing [drw-14]', () => {
		expect(() => TestBed.createComponent(MissingRootHost)).toThrow(
			'BrnDrawer: brnDrawerContent is not inside a brnDrawer. ' +
				'Drawer parts read the swipe and the snap point from their drawer. ' +
				'Fix: place `brnDrawerContent` within an element that has `brnDrawer`.',
		);
	});
});

describe('BrnDrawer swipe to dismiss and snap points, from Base UI DrawerRoot.test.tsx', () => {
	it('clears swipe-dismiss styles when swipe close is canceled [drw-15]', async () => {
		const fixture = await render(DownHost);
		const popup = need('popup');
		const backdrop = need('backdrop');

		await simulateTimedDownSwipe(fixture, need('viewport'), 100, 250, 1000, 1010, 1040);

		expect(fixture.componentInstance.changes.map((change) => change.reason)).toEqual(['swipe']);
		expect(popup).not.toHaveAttribute('data-swipe-dismiss');
		expect(backdrop).not.toHaveAttribute('data-swipe-dismiss');
		expect(popup).not.toHaveAttribute('data-ending-style');
		expect(backdrop).not.toHaveAttribute('data-swiping');
		expect(popup).toHaveAttribute('data-open', '');
		expect(popup.style.getPropertyValue('--drawer-swipe-movement-y')).toBe('0px');
	});

	it('does not dismiss a controlled drawer via swipe when open is always true [drw-16]', async () => {
		const fixture = TestBed.createComponent(DownHost);
		fixture.componentInstance.mode.set('always-open');
		await settle(fixture);
		const popup = need('popup');

		await simulateTimedDownSwipe(fixture, need('viewport'), 100, 250, 1000, 1010, 1040);
		expect(fixture.componentInstance.changes.map((change) => [change.open, change.reason])).toEqual([[false, 'swipe']]);

		await settle(fixture);
		expect(popup).not.toHaveAttribute('data-swipe-dismiss');
		expect(need('backdrop')).not.toHaveAttribute('data-swipe-dismiss');
		expect(popup).not.toHaveAttribute('data-ending-style');
		expect(popup).toHaveAttribute('data-open', '');
	});

	it('does not restore snap point when a controlled swipe close is accepted by the parent [drw-17]', async () => {
		const fixture = TestBed.createComponent(SnapHost);
		fixture.componentInstance.snapPoint.set('300px');
		await settle(fixture);

		await simulateTimedDownSwipe(fixture, need('viewport'), 100, 260, 1000, 1010, 1040);
		await settle(fixture);
		expect(fixture.componentInstance.open()).toBe(false);
		expect(need('active-snap').textContent).toBe('100px');
	});

	it('restores snap point and swipe offsets when swipe close is canceled [drw-18]', async () => {
		const fixture = TestBed.createComponent(SnapHost);
		fixture.componentInstance.snapPoint.set('100px');
		fixture.componentInstance.cancelsClose.set('swipe');
		await settle(fixture);
		const popup = need('popup');

		await simulateTimedDownSwipe(fixture, need('viewport'), 100, 260, 1000, 1010, 1040);
		await settle(fixture);

		expect(need('active-snap').textContent).toBe('100px');
		expect(popup).toHaveAttribute('data-open', '');
		expect(popup).not.toHaveAttribute('data-swipe-dismiss');
		expect(popup).not.toHaveAttribute('data-ending-style');
		expect(popup.style.getPropertyValue('--drawer-swipe-movement-y')).toBe('0px');
	});
});
