import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnDrawerImports, type BrnDrawerSnapPointChangeDetails } from '../index';
import { need, settle } from './brn-drawer-testing.test';
import { fireTouch, pointHitsAt } from './brn-drawer-viewport-testing.test';

type ScrollerKind = 'HTML scroller' | 'SVG scroller' | 'axis ignore marker';

@Component({
	imports: [BrnDrawerImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnDrawer
			[defaultOpen]="true"
			swipeDirection="down"
			[snapPoints]="['100px', '200px']"
			defaultSnapPoint="100px"
			(snapPointChangeDetails)="changed($event)"
		>
			<div
				brnDrawerViewport
				*brnDrawerPortal
				data-testid="viewport"
				style="position: fixed; inset: 0 auto auto 0; width: 500px; height: 400px"
			>
				<div brnDrawerBackdrop data-testid="backdrop"></div>
				<div brnDrawerPopup data-testid="popup" style="height: 200px">
					@switch (kind()) {
						@case ('SVG scroller') {
							<div data-testid="scroll" style="overflow-x: auto">
								<svg><rect data-testid="target" width="120" height="40" /></svg>
							</div>
						}
						@case ('axis ignore marker') {
							<div data-testid="scroll" data-brn-swipe-ignore="x">
								<div data-testid="target">Swipe here</div>
							</div>
						}
						@case ('HTML scroller') {
							<div data-testid="scroll" style="overflow-x: auto">
								<div data-testid="target">Swipe here</div>
							</div>
						}
					}
				</div>
			</div>
		</div>
	`,
})
class CollapsedHost {
	public readonly kind = signal<ScrollerKind>('HTML scroller');
	public readonly changes: { readonly snapPoint: unknown; readonly reason: string }[] = [];

	changed(details: BrnDrawerSnapPointChangeDetails): void {
		this.changes.push({ snapPoint: details.snapPoint, reason: details.reason });
	}
}

const restores: (() => void)[] = [];

afterEach(() => {
	restores.splice(0).forEach((restore) => restore());
});

describe('BrnDrawerViewport collapsed sheet, from Base UI DrawerViewport.test.tsx', () => {
	it.each<ScrollerKind>(['HTML scroller', 'SVG scroller', 'axis ignore marker'])(
		'expands a collapsed sheet when the first move from a %s leaves the popup [drw-152]',
		async (kind) => {
			const fixture = TestBed.createComponent(CollapsedHost);
			fixture.componentInstance.kind.set(kind);
			await settle(fixture);
			const popup = need('popup');
			const backdrop = need('backdrop');
			const viewport = need('viewport');
			const scroll = need('scroll');
			const target = need('target');
			if (kind !== 'axis ignore marker') {
				Object.defineProperty(scroll, 'scrollWidth', { value: 120, configurable: true });
				Object.defineProperty(scroll, 'clientWidth', { value: 40, configurable: true });
			}
			await expect.poll(() => popup.style.getPropertyValue('--drawer-snap-point-offset')).toBe('100px');
			restores.push(pointHitsAt((_x, y) => (y >= 300 ? target : viewport)));
			const { changes } = fixture.componentInstance;

			fireTouch(target, 'touchstart', [{ clientX: 100, clientY: 305 }]);
			await settle(fixture);
			expect(backdrop).not.toHaveAttribute('data-swiping');
			fireTouch(target, 'touchmove', [{ clientX: 100, clientY: 275 }]);
			await settle(fixture);
			expect(backdrop).toHaveAttribute('data-swiping');
			fireTouch(target, 'touchmove', [{ clientX: 100, clientY: 125 }]);
			await settle(fixture);
			expect(parseFloat(popup.style.getPropertyValue('--drawer-swipe-movement-y'))).toBeLessThan(0);
			fireTouch(target, 'touchend', [{ clientX: 100, clientY: 125 }]);
			await settle(fixture);
			expect(changes).toEqual([{ snapPoint: '200px', reason: 'swipe' }]);

			changes.splice(0);
			fireTouch(viewport, 'touchstart', [{ clientX: 100, clientY: 275 }]);
			fireTouch(viewport, 'touchmove', [{ clientX: 100, clientY: 125 }]);
			await settle(fixture);
			expect(backdrop).not.toHaveAttribute('data-swiping');
			fireTouch(viewport, 'touchend', [{ clientX: 100, clientY: 125 }]);
			await settle(fixture);
			expect(changes).toEqual([]);
		},
	);
});
