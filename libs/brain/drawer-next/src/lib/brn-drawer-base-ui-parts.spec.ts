import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnDrawerImports, type BrnDrawerSnapPoint } from '../index';
import { firePointer, need, settle, simulateTimedDownSwipe } from './brn-drawer-testing.test';

@Component({
	imports: [BrnDrawerImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDrawer [modal]="false">
			<button brnDrawerTrigger data-testid="open">Open</button>
			<button brnDrawerTrigger disabled data-testid="disabled">Disabled</button>
			<button brnDrawerClose disabled data-testid="close">Close</button>
		</div>
	`,
})
class BorrowedPartsHost {}

@Component({
	imports: [BrnDrawerImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDrawer [open]="true" [defaultSnapPoint]="1" [snapPoints]="snapPoints" swipeDirection="down">
			<div
				brnDrawerViewport
				*brnDrawerPortal
				data-testid="viewport"
				style="position: fixed; top: 0; left: 0; width: 300px; height: 400px"
			>
				<div brnDrawerPopup data-testid="popup" style="position: fixed; top: 0; left: 0; width: 300px; height: 400px">
					Drawer
				</div>
			</div>
		</div>
	`,
})
class OvershootHost {
	public readonly snapPoints: readonly BrnDrawerSnapPoint[] = ['100px', 1];
}

@Component({
	imports: [BrnDrawerImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div data-testid="active-snap">{{ snapPoint() }}</div>
		<div
			brnDrawer
			[open]="open()"
			(openChange)="open.set($event); opens.push($event)"
			[snapPoints]="snapPoints"
			[snapPoint]="snapPoint()"
			(snapPointChange)="snapPoint.set($event)"
			swipeDirection="down"
		>
			<div
				brnDrawerViewport
				*brnDrawerPortal
				data-testid="viewport"
				style="position: fixed; top: 0; left: 0; width: 300px; height: 600px"
			>
				<div brnDrawerPopup data-testid="popup" style="position: fixed; top: 0; left: 0; width: 300px; height: 600px">
					Drawer
				</div>
			</div>
		</div>
	`,
})
class SnapSwipeHost {
	public readonly snapPoints: readonly BrnDrawerSnapPoint[] = ['100px', '300px', 1];
	public readonly open = signal(true);
	public readonly snapPoint = signal<BrnDrawerSnapPoint | null>('100px');
	public readonly opens: boolean[] = [];
}

@Component({
	imports: [BrnDrawerImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDrawer defaultSnapPoint="100px" [open]="true" [modal]="false" [snapPoints]="snapPoints" swipeDirection="up">
			<div brnDrawerViewport *brnDrawerPortal style="position: fixed; top: 0; left: 0; width: 300px; height: 400px">
				<div brnDrawerPopup data-testid="popup" style="position: fixed; top: 0; left: 0; width: 300px; height: 300px">
					<div brnDrawerContent data-testid="content">Content</div>
				</div>
			</div>
		</div>
	`,
})
class UpwardHost {
	public readonly snapPoints: readonly BrnDrawerSnapPoint[] = ['100px', '300px'];
}

describe('BrnDrawer parts, from Base UI', () => {
	it('exposes the attributes rendered by borrowed trigger and close parts [drw-1]', async () => {
		const fixture = TestBed.createComponent(BorrowedPartsHost);
		await settle(fixture);
		expect(need('disabled')).toHaveAttribute('data-disabled');
		expect(need('close')).toHaveAttribute('data-disabled');

		await userEvent.click(need('open'));
		await settle(fixture);
		expect(need('open')).toHaveAttribute('data-popup-open');
	});

	it('damps active snap point overshoot after the swipe direction is established [drw-19]', async () => {
		const fixture = TestBed.createComponent(OvershootHost);
		await settle(fixture);
		const viewport = need('viewport');
		const popup = need('popup');

		firePointer(viewport, { type: 'down', x: 100, y: 200, time: 1000 });
		firePointer(viewport, { type: 'move', x: 100, y: 200, time: 1010 });
		firePointer(viewport, { type: 'move', x: 100, y: 100, time: 1020 });
		firePointer(viewport, { type: 'move', x: 100, y: 50, time: 1030 });
		await settle(fixture);

		expect(popup.style.transform).toBe('');
		expect(popup).toHaveAttribute('data-swiping', '');
		expect(Number.parseFloat(popup.style.getPropertyValue('--drawer-swipe-movement-y'))).toBeCloseTo(-Math.sqrt(150));

		firePointer(viewport, { type: 'cancel', x: 100, y: 50, time: 1040 });
	});

	it('keeps the drawer open on low-velocity swipes near a snap point [drw-24]', async () => {
		const fixture = TestBed.createComponent(SnapSwipeHost);
		await settle(fixture);

		await simulateTimedDownSwipe(fixture, need('viewport'), 100, 120, 1000, 1005, 1035, 1015);
		await settle(fixture);

		expect(fixture.componentInstance.opens).not.toContain(false);
		expect(need('active-snap').textContent).toBe('100px');
		expect(need('popup')).toHaveAttribute('data-open', '');
	});

	it('applies a negative snap point offset to upward drawers [drw-60]', async () => {
		const fixture = TestBed.createComponent(UpwardHost);
		await settle(fixture);
		expect(need('popup').style.getPropertyValue('--drawer-snap-point-offset')).toBe('-200px');
		expect(need('popup')).toHaveAttribute('data-swipe-direction', 'up');
	});

	it('does not add public swipe-ignore attributes [drw-71]', async () => {
		const fixture = TestBed.createComponent(UpwardHost);
		await settle(fixture);
		expect(need('content')).toHaveAttribute('data-drawer-content', '');
		expect(need('content')).not.toHaveAttribute('data-swipe-ignore');
		expect(need('content')).not.toHaveAttribute('data-brn-swipe-ignore');
	});
});
