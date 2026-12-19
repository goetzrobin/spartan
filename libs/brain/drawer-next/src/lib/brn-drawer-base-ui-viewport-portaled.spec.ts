import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnPopoverImports } from '@spartan-ng/brain/popover-next';
import { BrnDrawerImports, type BrnDrawerChangeDetails } from '../index';
import { need, settle } from './brn-drawer-testing.test';
import { firePointerAt, fireTouch, pointHitsAt } from './brn-drawer-viewport-testing.test';

const VIEWPORT = 'position: fixed; inset: 0';
const POPUP = 'position: fixed; top: 0; left: 0; width: 300px; height: 200px';

@Component({
	imports: [BrnDrawerImports, BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDrawer [open]="true" (openChangeDetails)="changes.push($event)" swipeDirection="down">
			<div brnDrawerViewport *brnDrawerPortal style="${VIEWPORT}">
				<div brnDrawerBackdrop data-testid="backdrop"></div>
				<div brnDrawerPopup data-testid="popup" style="${POPUP}">
					<div brnDrawerContent>
						<div brnPopover [defaultOpen]="true" [modal]="false">
							<button brnPopoverTrigger>Fruit</button>
							<div brnPopoverPopup *brnPopoverPortal data-testid="portaled-popup">Portaled popup</div>
						</div>
					</div>
				</div>
			</div>
		</div>
	`,
})
class PortaledHost {
	public readonly changes: BrnDrawerChangeDetails[] = [];
}

const restores: (() => void)[] = [];

afterEach(() => {
	for (const restore of restores.splice(0)) restore();
});

async function render() {
	const fixture = TestBed.createComponent(PortaledHost);
	await settle(fixture);
	return fixture;
}

describe('BrnDrawerViewport with portaled descendants, from Base UI DrawerViewport.test.tsx', () => {
	it('does not prevent native touch scrolling in portaled descendants [drw-124]', async () => {
		const fixture = await render();
		const portaled = need('portaled-popup');
		expect(need('popup').contains(portaled)).toBe(false);
		restores.push(pointHitsAt(() => portaled));

		fireTouch(portaled, 'touchstart', [{ clientX: 0, clientY: 0 }]);
		const prevented = !fireTouch(portaled, 'touchmove', [{ clientX: 0, clientY: 40 }]);
		await settle(fixture);

		expect(prevented).toBe(false);
	});

	it.each(['mouse', 'pen'])(
		'does not start a %s swipe when dragging from a portaled descendant onto the drawer [drw-293]',
		async (pointerType) => {
			const fixture = await render();
			const portaled = need('portaled-popup');
			const popup = need('popup');
			const backdrop = need('backdrop');
			Object.defineProperty(popup, 'offsetHeight', { value: 200, configurable: true });
			const hit = { at: portaled };
			restores.push(pointHitsAt(() => hit.at));

			firePointerAt(portaled, 'pointerdown', { x: 0, y: 0, pointerType });
			hit.at = popup;
			firePointerAt(popup, 'pointermove', { x: 0, y: 20, pointerType });
			firePointerAt(popup, 'pointermove', { x: 0, y: 140, pointerType });
			await settle(fixture);
			expect(backdrop).not.toHaveAttribute('data-swiping');

			firePointerAt(popup, 'pointerup', { x: 0, y: 140, pointerType });
			await settle(fixture);
			expect(fixture.componentInstance.changes).toEqual([]);
		},
	);
});
