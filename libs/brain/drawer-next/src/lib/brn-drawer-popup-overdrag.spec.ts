import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnDrawerImports, type BrnDrawerSnapPoint } from '../index';
import { need, settle } from './brn-drawer-testing.test';
import { firePointerAt, pointHitsAt } from './brn-drawer-viewport-testing.test';

@Component({
	imports: [BrnDrawerImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDrawer [open]="true" [snapPoints]="snapPoints()" [snapPoint]="snapPoint()">
			<div
				brnDrawerViewport
				*brnDrawerPortal
				data-testid="viewport"
				style="position: fixed; inset: 0 auto auto 0; width: 500px; height: 400px"
			>
				<div brnDrawerPopup data-testid="popup" style="width: 300px; height: 200px">Drawer</div>
			</div>
		</div>
	`,
})
class DragHost {
	public readonly snapPoints = signal<readonly BrnDrawerSnapPoint[] | undefined>(undefined);
	public readonly snapPoint = signal<BrnDrawerSnapPoint | null | undefined>(undefined);
}

const restores: (() => void)[] = [];

afterEach(() => {
	restores.splice(0).forEach((restore) => restore());
});

async function dragged(to: number, setup: (host: DragHost) => void): Promise<void> {
	const fixture = TestBed.createComponent(DragHost);
	setup(fixture.componentInstance);
	await settle(fixture);
	const popup = need('popup');
	restores.push(pointHitsAt(() => popup));
	const viewport = need('viewport');
	firePointerAt(viewport, 'pointerdown', { x: 0, y: 100 });
	firePointerAt(viewport, 'pointermove', { x: 0, y: 100 });
	firePointerAt(viewport, 'pointermove', { x: 0, y: 100 + to });
	await settle(fixture);
}

describe('BrnDrawerPopup overdrag, from Base UI DrawerViewport.tsx', () => {
	it('resists an upward drag while no snap point is active', async () => {
		await dragged(-49, (host) => {
			host.snapPoints.set(['100px', '200px']);
			host.snapPoint.set(null);
		});
		expect(need('popup').style.getPropertyValue('--drawer-swipe-movement-y')).toBe('-7px');
	});
});
