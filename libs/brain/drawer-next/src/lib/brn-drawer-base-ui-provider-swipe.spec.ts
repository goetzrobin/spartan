import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnDrawerImports } from '../index';
import { firePointer, need, settle, type TimedSwipeStep } from './brn-drawer-testing.test';
import { pointHitsAt } from './brn-drawer-viewport-testing.test';

@Component({
	imports: [BrnDrawerImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDrawerProvider>
			<div brnDrawerIndent data-testid="indent"></div>
			<div brnDrawer [open]="true">
				<div
					brnDrawerViewport
					*brnDrawerPortal
					data-testid="viewport"
					style="position: fixed; inset: 0 auto auto 0; width: 500px; height: 400px"
				>
					<div brnDrawerPopup data-testid="popup" style="width: 200px; height: 100px">Drawer</div>
				</div>
			</div>
		</div>
	`,
})
class ProviderSwipeHost {}

const restores: (() => void)[] = [];

afterEach(() => {
	restores.splice(0).forEach((restore) => restore());
});

describe('BrnDrawerProvider swipe progress, from Base UI DrawerViewport.test.tsx', () => {
	it('publishes and clears swipe progress through Drawer.Provider [drw-188]', async () => {
		const fixture = TestBed.createComponent(ProviderSwipeHost);
		await settle(fixture);
		const viewport = need('viewport');
		const popup = need('popup');
		const indent = need('indent');
		restores.push(pointHitsAt(() => popup));
		const fire = async (step: TimedSwipeStep): Promise<void> => {
			firePointer(viewport, step);
			await settle(fixture);
		};

		await fire({ type: 'down', x: 0, y: 0, time: 1000 });
		await fire({ type: 'move', x: 0, y: 1, time: 1050 });
		await fire({ type: 'move', x: 0, y: 40, time: 1150 });

		expect(Number.parseFloat(indent.style.getPropertyValue('--drawer-swipe-progress'))).toBeCloseTo(0.39);
		expect(indent.style.getPropertyValue('--drawer-height')).toBe('100px');

		await fire({ type: 'move', x: 0, y: 0, time: 1200 });

		expect(indent.style.getPropertyValue('--drawer-swipe-progress')).toBe('0');
		expect(indent.style.getPropertyValue('--drawer-height')).toBe('');
	});
});
