import { TestBed } from '@angular/core/testing';
import { type BrnFocusReturn, BrnPopoverOwedFocus } from './brn-popover-owed-focus';

describe('BrnPopoverOwedFocus', () => {
	afterEach(() => {
		vi.unstubAllGlobals();
	});

	it('returns the focus at once where the browser has no frames', () => {
		const target = document.body.appendChild(document.createElement('button'));
		const back: BrnFocusReturn = {
			to: { kind: 'first-connected', elements: () => [null, document.createElement('button'), target] },
			popup: null,
			when: 'lost',
			ring: 'browser',
		};
		vi.stubGlobal('requestAnimationFrame', undefined);
		TestBed.inject(BrnPopoverOwedFocus).owe({}, back);
		expect(document.activeElement).toBe(target);
		target.remove();
	});
});
