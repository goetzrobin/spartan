import { type ComponentFixture, TestBed } from '@angular/core/testing';
import {
	clickMouse,
	DismissHost,
	escapeOn,
	focusedTarget,
	pressEscape,
	reasons,
	shown,
	touch,
	touchAt,
} from './brn-select-dismiss-testing.test';
import { get, settle, until } from './brn-select-testing.test';

describe('SelectRoot.test.tsx › popupDismissConformanceTests on the rewrite', () => {
	let fixture: ComponentFixture<DismissHost>;
	let host: DismissHost;

	beforeEach(async () => {
		fixture = TestBed.createComponent(DismissHost);
		host = fixture.componentInstance;
		await until(fixture, () => {
			expect(shown()).toBe(true);
		});
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	describe('Escape key', () => {
		it('prevents the default action of the Escape key that closes it [sel-584]', async () => {
			const notCanceled = pressEscape();

			expect(notCanceled).toBe(false);
			expect(reasons(host.changes)).toEqual([{ open: false, reason: 'escape-key' }]);
			await until(fixture, () => {
				expect(shown()).toBe(false);
			});
		});

		it('passes the Escape keydown to onOpenChange [sel-585]', () => {
			const event = escapeOn();

			focusedTarget().dispatchEvent(event);

			expect(reasons(host.changes)).toEqual([{ open: false, reason: 'escape-key' }]);
			expect(host.changes[0]?.event).toBe(event);
		});

		it('keeps the default action of an Escape key whose close is canceled [sel-586]', async () => {
			host.cancels.set(true);

			const notCanceled = pressEscape();
			await settle(fixture);

			expect(reasons(host.changes)).toEqual([{ open: false, reason: 'escape-key' }]);
			expect(notCanceled).toBe(true);
			expect(shown()).toBe(true);
		});
	});

	describe('IME composition', () => {
		it('dismisses on an Escape after the composition ends [sel-587]', async () => {
			const target = focusedTarget();

			target.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
			target.dispatchEvent(escapeOn({ isComposing: true }));
			target.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }));
			await settle(fixture);
			expect(host.changes).toEqual([]);

			pressEscape();

			expect(reasons(host.changes)).toEqual([{ open: false, reason: 'escape-key' }]);
		});
	});

	describe('outside press', () => {
		it('closes on an outside click [sel-589]', () => {
			clickMouse(get('outside'));

			expect(reasons(host.changes)).toEqual([{ open: false, reason: 'outside-press' }]);
		});

		it('stays open on a click inside the popup [sel-590]', async () => {
			clickMouse(get('popup'));
			await settle(fixture);

			expect(host.changes).toEqual([]);
			expect(shown()).toBe(true);
		});

		it('closes on an outside press that a listener on its target stops [sel-591]', () => {
			const outside = get('outside');
			const stop = (event: Event) => {
				event.stopPropagation();
			};
			for (const type of ['pointerdown', 'mousedown', 'click']) outside.addEventListener(type, stop);

			clickMouse(outside);

			expect(reasons(host.changes)).toEqual([{ open: false, reason: 'outside-press' }]);
		});

		it('does not cancel the default action of an outside touchmove [sel-595]', () => {
			const outside = get('outside');
			touch(outside, 'touchstart', touchAt(outside, 0));

			const notCanceled = touch(outside, 'touchmove', touchAt(outside, 12));

			expect(notCanceled).toBe(true);
		});

		it('stays open when a touch that starts inside the popup moves away [sel-603]', () => {
			const popup = get('popup');

			touch(popup, 'touchstart', touchAt(popup, 0));
			touch(popup, 'touchmove', touchAt(popup, 12));

			expect(host.changes).toEqual([]);
		});
	});
});
