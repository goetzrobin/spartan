import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnDrawerImports } from '../index';
import { pointer, step, swipe, swipeUp, until } from './brn-drawer-swipe-area-testing.test';
import { need, settle } from './brn-drawer-testing.test';

@Component({
	imports: [BrnDrawerImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDrawerProvider>
			<div brnDrawerIndent data-testid="indent"></div>
			<div brnDrawer [initialFocus]="false">
				<div
					brnDrawerSwipeArea
					data-testid="swipe-area"
					swipeDirection="left"
					style="position: fixed; top: 0; right: 0; width: 40px; height: 100%"
				></div>
				<div brnDrawerViewport *brnDrawerPortal>
					<div brnDrawerBackdrop data-testid="backdrop"></div>
					<div
						brnDrawerPopup
						data-testid="popup"
						[style.height.px]="popupHeight()"
						style="position: fixed; bottom: 0; left: 0; width: 100px"
					>
						Drawer
					</div>
				</div>
			</div>
		</div>
	`,
})
class OvershootHost {
	public readonly popupHeight = signal(100);
}

@Component({
	imports: [BrnDrawerImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDrawer [initialFocus]="false">
			<div
				brnDrawerSwipeArea
				data-testid="swipe-area"
				style="position: fixed; bottom: 0; left: 0; width: 100%; height: 40px"
			></div>
			<div brnDrawerViewport *brnDrawerPortal>
				<div
					brnDrawerPopup
					class="swipe-regrab-popup"
					data-testid="popup"
					style="position: fixed; bottom: 0; left: 0; width: 100%; height: 200px"
				>
					<button brnDrawerClose>Close</button>
				</div>
			</div>
		</div>
	`,
})
class RegrabHost {}

@Component({
	imports: [BrnDrawerImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDrawer swipeDirection="left" [initialFocus]="false">
			<div
				brnDrawerSwipeArea
				data-testid="swipe-area"
				swipeDirection="right"
				style="position: fixed; top: 0; left: 0; width: 40px; height: 100%"
			></div>
			<div brnDrawerViewport *brnDrawerPortal>
				<div
					brnDrawerPopup
					data-testid="popup"
					style="position: fixed; top: 0; left: 0; width: 100px; height: 100%; transform: matrix(1, 0, 0, 1, 60, 0)"
				>
					Drawer
				</div>
			</div>
		</div>
	`,
})
class TransformHost {}

function swipeLeft(
	fixture: ComponentFixture<unknown>,
	startX: number,
	endX: number,
	beforeRelease: () => Promise<void>,
) {
	return swipe(fixture, need('swipe-area'), { x: startX, y: 10 }, { x: endX, y: 10 }, { beforeRelease });
}

describe('BrnDrawerSwipeArea movement styles, from Base UI DrawerSwipeArea.test.tsx', () => {
	let fixture: ComponentFixture<OvershootHost>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(OvershootHost);
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('synchronizes overshoot styles across the popup, backdrop, and provider indent [drw-79]', async () => {
		const area = need('swipe-area');
		const indent = need('indent');
		await swipeLeft(fixture, 200, -50, async () => {
			await settle(fixture);
			const popup = need('popup');
			const backdrop = need('backdrop');
			expect(Number.parseFloat(popup.style.getPropertyValue('--drawer-swipe-movement-x'))).toBeCloseTo(-Math.sqrt(150));
			expect(popup.style.getPropertyValue('--drawer-swipe-movement-y')).toBe('0px');
			expect(popup.style.transition).toBe('none');
			expect(backdrop).toHaveAttribute('data-swiping', '');
			expect(backdrop.style.getPropertyValue('--drawer-height')).toBe('100px');
			expect(indent.style.getPropertyValue('--drawer-swipe-progress')).toBe('1');
			expect(indent.style.getPropertyValue('--drawer-height')).toBe('100px');

			pointer(area, 'pointermove', { x: 200, y: 0 }, 40, { buttons: 1 });
			await settle(fixture);
			expect(indent.style.getPropertyValue('--drawer-swipe-progress')).toBe('0');
			expect(indent.style.getPropertyValue('--drawer-height')).toBe('');

			pointer(area, 'pointermove', { x: -50, y: 0 }, 45, { buttons: 1 });
			await settle(fixture);
		});
		await settle(fixture);

		expect(need('backdrop')).not.toHaveAttribute('data-swiping');
		expect(need('backdrop').style.getPropertyValue('--drawer-swipe-progress')).toBe('0');
		expect(indent.style.getPropertyValue('--drawer-swipe-progress')).toBe('0');
		expect(indent.style.getPropertyValue('--drawer-height')).toBe('');
	});

	it('omits frontmost height when an opening drawer has no measured height [drw-81]', async () => {
		fixture.componentInstance.popupHeight.set(0);
		await settle(fixture);
		await swipeLeft(fixture, 100, 40, async () => {
			await settle(fixture);
			expect(need('popup')).toHaveAttribute('data-swiping', '');
			expect(need('backdrop').style.getPropertyValue('--drawer-height')).toBe('');
			expect(need('indent').style.getPropertyValue('--drawer-height')).toBe('');
		});
		await step(fixture);
	});
});

describe('BrnDrawerSwipeArea closed offset, from Base UI DrawerSwipeArea.test.tsx', () => {
	it('opens from the rendered transform distance in either horizontal direction [drw-80]', async () => {
		const fixture = TestBed.createComponent(TransformHost);
		try {
			await settle(fixture);
			await swipe(
				fixture,
				need('swipe-area'),
				{ x: 0, y: 10 },
				{ x: 40, y: 10 },
				{
					beforeRelease: async () => {
						await settle(fixture);
						const movement = need('popup').style.getPropertyValue('--drawer-swipe-movement-x');
						expect(Number.parseFloat(movement)).toBeCloseTo(-20);
					},
				},
			);
			await settle(fixture);
			expect(need('swipe-area')).toHaveAttribute('data-open', '');
		} finally {
			fixture.destroy();
		}
	});
});

describe('BrnDrawerSwipeArea re-grab, from Base UI DrawerSwipeArea.test.tsx', () => {
	it('keeps the swipe-area movement on the popup when re-grabbed during close [drw-99]', async () => {
		const style = document.createElement('style');
		style.textContent = `
			@keyframes swipe-regrab-exit { to { opacity: 0; } }
			.swipe-regrab-popup[data-ending-style] { animation: swipe-regrab-exit 200ms linear !important; }
		`;
		document.head.append(style);
		const fixture = TestBed.createComponent(RegrabHost);
		try {
			await settle(fixture);
			const area = need('swipe-area');
			await swipeUp(fixture, 220, 20);
			await settle(fixture);
			expect(area).toHaveAttribute('data-open', '');

			const popup = need('popup');
			need('popup').querySelector('button')?.click();
			await until(fixture, () => popup.hasAttribute('data-ending-style'));

			pointer(area, 'pointerdown', { x: 10, y: 120 }, 100, { buttons: 1 });
			await step(fixture);
			pointer(area, 'pointermove', { x: 10, y: 40 }, 116, { buttons: 1 });
			await step(fixture);

			expect(area).toHaveAttribute('data-open', '');
			expect(popup.style.getPropertyValue('--drawer-swipe-movement-y')).toBe('120px');
			pointer(area, 'pointercancel', { x: 10, y: 40 }, 132, { buttons: 0 });
		} finally {
			fixture.destroy();
			style.remove();
		}
	});
});
