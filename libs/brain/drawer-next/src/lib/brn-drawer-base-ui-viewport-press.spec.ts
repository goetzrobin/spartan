import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnDrawerImports, type BrnDrawerChangeDetails } from '../index';
import { need, settle } from './brn-drawer-testing.test';
import { firePointerAt, fireTouch, pointHitsAt } from './brn-drawer-viewport-testing.test';

const VIEWPORT = 'position: fixed; inset: 0';
const POPUP = 'position: fixed; top: 0; left: 0; width: 300px; height: 200px';

@Component({
	imports: [BrnDrawerImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		@if (shown()) {
			<div brnDrawer [open]="true" (openChangeDetails)="changes.push($event)" swipeDirection="down">
				<div brnDrawerViewport *brnDrawerPortal data-testid="viewport" style="${VIEWPORT}">
					<div brnDrawerBackdrop data-testid="backdrop"></div>
					<div brnDrawerPopup data-testid="popup" style="${POPUP}">
						<div brnDrawerContent>
							<button type="button" data-testid="button">Action</button>
						</div>
					</div>
				</div>
			</div>
		}
	`,
})
class PressHost {
	public readonly shown = signal(true);
	public readonly changes: BrnDrawerChangeDetails[] = [];
}

const restores: (() => void)[] = [];

afterEach(() => {
	for (const restore of restores.splice(0)) restore();
});

async function render() {
	const fixture = TestBed.createComponent(PressHost);
	await settle(fixture);
	return fixture;
}

describe('BrnDrawerViewport swipe start, from Base UI DrawerViewport.test.tsx', () => {
	it('starts touch swipes from interactive elements [drw-109]', async () => {
		const fixture = await render();
		const button = need('button');
		restores.push(pointHitsAt(() => button));

		fireTouch(button, 'touchstart', [{ clientX: 0, clientY: 0 }]);
		await settle(fixture);

		expect(need('backdrop')).toHaveAttribute('data-swiping', '');
	});

	it('clears the backdrop data-swiping attribute when the drawer unmounts mid-swipe [drw-112]', async () => {
		const fixture = await render();
		const button = need('button');
		const backdrop = need('backdrop');
		restores.push(pointHitsAt(() => button));

		fireTouch(button, 'touchstart', [{ clientX: 0, clientY: 0 }]);
		await settle(fixture);
		expect(backdrop).toHaveAttribute('data-swiping', '');

		fixture.componentInstance.shown.set(false);
		await settle(fixture);

		expect(backdrop.isConnected).toBe(false);
		expect(backdrop).not.toHaveAttribute('data-swiping');
	});

	it('does not ignore a touch swipe on the drawer after a pen pointerdown in a portaled descendant [drw-294]', async () => {
		const fixture = await render();
		const portaled = document.body.appendChild(document.createElement('div'));
		restores.push(() => portaled.remove());
		const popup = need('popup');
		const backdrop = need('backdrop');
		const hit: { at: Element } = { at: portaled };
		restores.push(pointHitsAt(() => hit.at));
		expect(backdrop).not.toHaveAttribute('data-swiping');

		firePointerAt(portaled, 'pointerdown', { x: 0, y: 0, pointerType: 'pen' });
		hit.at = popup;
		fireTouch(popup, 'touchstart', [{ clientX: 0, clientY: 0 }]);
		await settle(fixture);

		expect(backdrop).toHaveAttribute('data-swiping', '');
	});

	it('treats pen interactions on Drawer.Content as non-touch swipes [drw-129]', async () => {
		const fixture = await render();
		const button = need('button');
		restores.push(pointHitsAt(() => button));

		firePointerAt(button, 'pointerdown', { x: 0, y: 0, pointerType: 'pen' });
		fireTouch(button, 'touchstart', [{ clientX: 0, clientY: 0 }]);
		await settle(fixture);
		expect(need('backdrop')).not.toHaveAttribute('data-swiping');

		const dispatched = fireTouch(button, 'touchmove', [{ clientX: 0, clientY: 10 }]);

		expect(dispatched).toBe(true);
	});

	it('does not jump when touch starts outside the popup and then enters it [drw-127]', async () => {
		const fixture = await render();
		const viewport = need('viewport');
		const popup = need('popup');
		restores.push(pointHitsAt((_x, y) => (y < 100 ? viewport : popup)));

		fireTouch(viewport, 'touchstart', [{ clientX: 0, clientY: 0 }]);
		fireTouch(viewport, 'touchmove', [{ clientX: 0, clientY: 120 }]);
		await settle(fixture);

		expect(need('backdrop')).toHaveAttribute('data-swiping', '');
		expect(Number.parseFloat(popup.style.getPropertyValue('--drawer-swipe-movement-y'))).toBe(0);
	});

	it('dismisses when touch starts outside the popup, then continues swiping down inside it [drw-128]', async () => {
		const fixture = await render();
		const viewport = need('viewport');
		const popup = need('popup');
		restores.push(pointHitsAt((_x, y) => (y < 100 ? viewport : popup)));

		fireTouch(viewport, 'touchstart', [{ clientX: 0, clientY: 0 }], true, 1000);
		fireTouch(viewport, 'touchmove', [{ clientX: 0, clientY: 120 }], true, 1020);
		fireTouch(viewport, 'touchmove', [{ clientX: 0, clientY: 170 }], true, 1040);
		fireTouch(viewport, 'touchend', [{ clientX: 0, clientY: 170 }], true, 1060);
		await settle(fixture);

		expect(fixture.componentInstance.changes.map((change) => [change.open, change.reason])).toEqual([[false, 'swipe']]);
	});
});
