import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnDrawerImports } from '../index';
import { need, settle } from './brn-drawer-testing.test';
import { fireTouch } from './brn-drawer-viewport-testing.test';

@Component({
	imports: [BrnDrawerImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="height: 5000px"></div>
		<div brnDrawer [open]="true" [modal]="false" swipeDirection="down" [snapPoints]="[300, 100]">
			<div brnDrawerViewport *brnDrawerPortal style="position: fixed; inset: 0; pointer-events: none">
				<div brnDrawerBackdrop data-testid="backdrop"></div>
				<div
					brnDrawerPopup
					data-testid="popup"
					style="position: absolute; left: 0; right: 0; bottom: 0; height: 300px; pointer-events: auto; transform: translateY(calc(var(--drawer-snap-point-offset) + var(--drawer-swipe-movement-y)))"
				>
					<div data-testid="drag" style="height: 100px">Drag</div>
				</div>
			</div>
		</div>
	`,
})
class PageScrollHost {}

const html = document.documentElement;
const { body } = document;
const previous = { html: html.style.cssText, body: body.style.cssText };

afterEach(() => {
	html.style.cssText = previous.html;
	body.style.cssText = previous.body;
});

describe('BrnDrawerViewport page scroll container, from Base UI DrawerViewport.test.tsx', () => {
	it('starts a swipe away from the page scroll edge when the body is a scroll container [drw-135]', async () => {
		html.style.cssText = 'height: 100%; overflow-y: auto';
		body.style.cssText = 'height: 100%; overflow-y: auto';
		const fixture = TestBed.createComponent(PageScrollHost);
		await settle(fixture);
		const popup = need('popup');
		const drag = need('drag');
		const backdrop = need('backdrop');

		await expect.poll(() => popup.style.getPropertyValue('--drawer-snap-point-offset')).toBe('0px');
		expect(body.scrollTop).toBe(0);
		expect(body.scrollHeight).toBeGreaterThan(body.clientHeight);

		const rect = drag.getBoundingClientRect();
		const clientX = rect.left + 20;
		const clientY = rect.top + 80;
		fireTouch(drag, 'touchstart', [{ clientX, clientY }]);
		fireTouch(drag, 'touchmove', [{ clientX, clientY: clientY - 30 }]);
		await settle(fixture);

		await expect.poll(() => backdrop.hasAttribute('data-swiping')).toBe(true);
		fireTouch(drag, 'touchend', [{ clientX, clientY: clientY - 30 }]);
		await settle(fixture);
	});
});
