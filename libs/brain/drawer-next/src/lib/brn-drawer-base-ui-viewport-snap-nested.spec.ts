import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnDrawerImports } from '../index';
import { firePointer, need, settle, type TimedSwipeStep } from './brn-drawer-testing.test';
import { pointHitsAt } from './brn-drawer-viewport-testing.test';

const VIEWPORT = 'position: fixed; inset: 0 auto auto 0; width: 500px; height: 400px';

@Component({
	imports: [BrnDrawerImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDrawer [open]="true" swipeDirection="down">
			<div brnDrawerViewport *brnDrawerPortal>
				<div brnDrawerPopup data-testid="parent-popup" style="position: fixed; top: 0; left: 0; width: 300px">
					<div brnDrawer [open]="true" [snapPoints]="['100px', '200px']" swipeDirection="down">
						<div brnDrawerViewport *brnDrawerPortal data-testid="child-viewport" style="${VIEWPORT}">
							<div brnDrawerPopup data-testid="child-popup" style="width: 200px; height: 300px">Child</div>
						</div>
					</div>
				</div>
			</div>
		</div>
	`,
})
class NestedSnapHost {}

@Component({
	imports: [BrnDrawerImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDrawer [open]="true" [snapPoints]="['100px', '200px']" swipeDirection="down">
			<div brnDrawerViewport *brnDrawerPortal data-testid="viewport" style="${VIEWPORT}">
				<div brnDrawerBackdrop data-testid="backdrop"></div>
				<div brnDrawerPopup data-testid="popup" style="width: 200px; height: 300px">
					<div brnDrawerContent data-testid="content">Drawer</div>
				</div>
			</div>
		</div>
	`,
})
class RestingSnapHost {}

const restores: (() => void)[] = [];

afterEach(() => {
	restores.splice(0).forEach((restore) => restore());
});

async function fire(fixture: ComponentFixture<unknown>, target: HTMLElement, step: TimedSwipeStep): Promise<void> {
	firePointer(target, step);
	await settle(fixture);
}

async function nested() {
	const fixture = TestBed.createComponent(NestedSnapHost);
	await settle(fixture);
	const childPopup = need('child-popup');
	restores.push(pointHitsAt(() => childPopup));
	return { fixture, parentPopup: need('parent-popup'), childPopup, childViewport: need('child-viewport') };
}

describe('BrnDrawerViewport nested snap point swipes, from Base UI DrawerViewport.test.tsx', () => {
	it('clears nested swipe state after an unattributed snap point gesture [drw-171]', async () => {
		const { fixture, parentPopup, childViewport } = await nested();

		await fire(fixture, childViewport, { type: 'down', x: 100, y: 10, time: 1000 });
		await fire(fixture, childViewport, { type: 'move', x: 120, y: 12, time: 1050 });
		await fire(fixture, childViewport, { type: 'move', x: 200, y: 30, time: 1150 });

		expect(parentPopup).toHaveAttribute('data-nested-drawer-swiping', '');
		expect(parentPopup.style.getPropertyValue('--drawer-swipe-progress')).not.toBe('0');

		await fire(fixture, childViewport, { type: 'up', x: 200, y: 30, time: 1200 });

		expect(parentPopup.style.getPropertyValue('--drawer-swipe-progress')).toBe('0');
		expect(parentPopup).not.toHaveAttribute('data-nested-drawer-swiping');
	});

	it('clears nested swipe state after an attributed drag settles on a snap point [drw-172]', async () => {
		const { fixture, parentPopup, childPopup, childViewport } = await nested();

		await fire(fixture, childViewport, { type: 'down', x: 100, y: 10, time: 1000 });
		await fire(fixture, childViewport, { type: 'move', x: 100, y: 24, time: 1050 });
		await fire(fixture, childViewport, { type: 'move', x: 100, y: 48, time: 1150 });

		expect(parentPopup).toHaveAttribute('data-nested-drawer-swiping', '');
		expect(parentPopup.style.getPropertyValue('--drawer-swipe-progress')).not.toBe('0');

		await fire(fixture, childViewport, { type: 'move', x: 100, y: 44, time: 1250 });
		await fire(fixture, childViewport, { type: 'up', x: 100, y: 44, time: 1600 });

		expect(childPopup).not.toHaveAttribute('data-ending-style');
		expect(childPopup).not.toHaveAttribute('data-swipe-dismiss');
		expect(parentPopup.style.getPropertyValue('--drawer-swipe-progress')).toBe('0');
		expect(parentPopup).not.toHaveAttribute('data-nested-drawer-swiping');
	});
});

describe('BrnDrawerViewport resting snap point progress, from Base UI DrawerViewport.test.tsx', () => {
	it('keeps the resting snap point progress when a press never starts a swipe [drw-177]', async () => {
		const fixture = TestBed.createComponent(RestingSnapHost);
		await settle(fixture);
		const backdrop = need('backdrop');
		const content = need('content');
		restores.push(pointHitsAt(() => content));

		expect(backdrop.style.getPropertyValue('--drawer-swipe-progress')).toBe('1');

		await fire(fixture, content, { type: 'down', x: 100, y: 100, time: 1000 });
		await fire(fixture, content, { type: 'up', x: 100, y: 100, time: 1010 });

		expect(backdrop.style.getPropertyValue('--drawer-swipe-progress')).toBe('1');
	});
});
