import { brnTouch, brnTouchEvent } from '@spartan-ng/brain/testing';
import { stamped } from './brn-drawer-swipe-area-testing.test';
import { need, settle } from './brn-drawer-testing.test';
import { closes, fakeOverflow, render, restoreAll, restores } from './brn-drawer-touch-testing.test';
import { pointHitsAt } from './brn-drawer-viewport-testing.test';

afterEach(() => {
	restoreAll();
});

function timedTouch(target: HTMLElement, type: 'touchstart' | 'touchmove' | 'touchend', y: number, time: number) {
	const item = brnTouch({ identifier: 1, target, clientX: 0, clientY: y });
	const event = brnTouchEvent(type, {
		bubbles: true,
		cancelable: true,
		composed: true,
		touches: type === 'touchend' ? [] : [item],
		changedTouches: [item],
	});
	target.dispatchEvent(stamped(event, time));
}

describe('BrnDrawerViewport flicks from a scroll edge, from Base UI DrawerViewport.test.tsx', () => {
	it('dismisses from a top-edge scroll container on a fast flick after a held press [drw-295]', async () => {
		const fixture = await render((host) => host.overflowY.set('auto'));
		const scroll = need('target');
		fakeOverflow(scroll, 'y', 120, 40);
		scroll.scrollTop = 0;
		Object.defineProperty(need('popup'), 'offsetHeight', { value: 300, configurable: true });
		restores.push(pointHitsAt(() => scroll));

		timedTouch(scroll, 'touchstart', 0, 1000);
		timedTouch(scroll, 'touchmove', 25, 1200);
		await settle(fixture);
		expect(need('backdrop')).toHaveAttribute('data-swiping', '');

		timedTouch(scroll, 'touchmove', 50, 1232);
		timedTouch(scroll, 'touchend', 50, 1248);
		await settle(fixture);

		expect(closes(fixture.componentInstance)).toEqual([[false, 'swipe']]);
	});
});
