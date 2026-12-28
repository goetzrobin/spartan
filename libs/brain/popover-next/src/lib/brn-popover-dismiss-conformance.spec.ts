import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import {
	DismissHost,
	TwoInstancesHost,
	clickMouse,
	escapeOn,
	find,
	focusedTarget,
	get,
	pressEscape,
	reasons,
	settle,
	until,
} from './brn-popover-dismiss-testing.test';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

const VERTICAL = { clientWidth: 90, clientHeight: 100, scrollWidth: 90, scrollHeight: 300 };
const HORIZONTAL = { clientWidth: 100, clientHeight: 90, scrollWidth: 300, scrollHeight: 90 };

describe.each(brnChangeDetectionModes)('BrnPopover popup dismiss conformance (%s)', (_mode, providers) => {
	describe('document listeners', () => {
		afterEach(() => {
			vi.restoreAllMocks();
		});

		it('registers its document touch listeners as passive [dismiss-conformance-13]', async () => {
			const addEventListener = vi.spyOn(document, 'addEventListener');
			TestBed.configureTestingModule({ providers });
			const fixture = TestBed.createComponent(DismissHost);
			await until(fixture, () => find('popup') !== null);

			const touchListeners = addEventListener.mock.calls.filter(([type]) => type.startsWith('touch'));
			expect(new Set(touchListeners.map(([type]) => type))).toEqual(new Set(['touchstart', 'touchmove', 'touchend']));
			expect(
				touchListeners.filter(([, , options]) => !(typeof options === 'object' && options.passive === true)),
			).toEqual([]);
			fixture.destroy();
		});
	});

	describe('an element added to the page while open', () => {
		it('stays open on a click on an element added to the page while open [dismiss-conformance-15]', async () => {
			TestBed.configureTestingModule({ providers });
			const fixture = TestBed.createComponent(DismissHost);
			await until(fixture, () => find('popup') !== null);
			const added = document.body.appendChild(document.createElement('div'));
			added.style.cssText = 'position: fixed; top: 400px; left: 400px; width: 40px; height: 40px';

			await userEvent.click(added);

			expect(fixture.componentInstance.changes).toEqual([]);
			added.remove();
			fixture.destroy();
		});
	});

	describe('one instance', () => {
		let fixture: ComponentFixture<DismissHost>;
		let host: DismissHost;

		beforeEach(async () => {
			TestBed.configureTestingModule({ providers });
			fixture = TestBed.createComponent(DismissHost);
			host = fixture.componentInstance;
			await until(fixture, () => find('popup') !== null);
		});

		afterEach(() => {
			fixture.destroy();
		});

		describe('Escape key', () => {
			it('prevents the default action of the Escape key that closes it [dismiss-conformance-1]', async () => {
				const notCanceled = pressEscape();

				expect(notCanceled).toBe(false);
				expect(reasons(host.changes)).toEqual([{ open: false, reason: 'escape-key' }]);
				await until(fixture, () => find('popup') === null);
			});

			it('passes the Escape keydown to onOpenChange [dismiss-conformance-2]', () => {
				const event = escapeOn();

				focusedTarget().dispatchEvent(event);

				expect(reasons(host.changes)).toEqual([{ open: false, reason: 'escape-key' }]);
				expect(host.changes[0]?.event).toBe(event);
			});

			it('keeps the default action of an Escape key whose close is canceled [dismiss-conformance-3]', async () => {
				host.cancels.set(true);

				const notCanceled = pressEscape();
				await settle(fixture);

				expect(reasons(host.changes)).toEqual([{ open: false, reason: 'escape-key' }]);
				expect(notCanceled).toBe(true);
				expect(find('popup')).not.toBeNull();
			});
		});

		describe('IME composition', () => {
			it('dismisses on an Escape after the composition ends [dismiss-conformance-5]', async () => {
				const target = focusedTarget();

				target.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
				target.dispatchEvent(escapeOn({ isComposing: true }));
				target.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }));
				await new Promise((resolve) => setTimeout(resolve, 10));
				expect(host.changes).toEqual([]);

				pressEscape();

				expect(reasons(host.changes)).toEqual([{ open: false, reason: 'escape-key' }]);
			});
		});

		describe('outside press', () => {
			it('closes on an outside click [dismiss-conformance-7]', async () => {
				await userEvent.click(get('outside'));

				expect(reasons(host.changes)).toEqual([{ open: false, reason: 'outside-press' }]);
			});

			it('stays open on a click inside the popup [dismiss-conformance-8]', async () => {
				clickMouse(get('popup'));
				await settle(fixture);

				expect(host.changes).toEqual([]);
				expect(find('popup')).not.toBeNull();
			});

			it('closes on an outside press that a listener on its target stops [dismiss-conformance-9]', () => {
				const outside = get('outside');
				const stop = (event: Event) => {
					event.stopPropagation();
				};
				for (const type of ['pointerdown', 'mousedown', 'click']) outside.addEventListener(type, stop);

				clickMouse(outside);

				expect(reasons(host.changes)).toEqual([{ open: false, reason: 'outside-press' }]);
			});

			it.each([
				{ name: 'stays open', on: 'a vertical scrollbar', layout: VERTICAL, direction: 'ltr', offset: [95, 50] },
				{
					name: 'stays open',
					on: 'a left vertical scrollbar in RTL',
					layout: VERTICAL,
					direction: 'rtl',
					offset: [5, 50],
				},
				{ name: 'stays open', on: 'a horizontal scrollbar', layout: HORIZONTAL, direction: 'ltr', offset: [50, 95] },
				{
					name: 'closes',
					on: 'the content beside a vertical scrollbar',
					layout: VERTICAL,
					direction: 'ltr',
					offset: [50, 50],
				},
				{
					name: 'closes',
					on: 'the content beside a left vertical scrollbar in RTL',
					layout: VERTICAL,
					direction: 'rtl',
					offset: [50, 50],
				},
				{
					name: 'closes',
					on: 'the content above a horizontal scrollbar',
					layout: HORIZONTAL,
					direction: 'ltr',
					offset: [50, 50],
				},
			])(
				'$name on a press on $on of a scrolling outside element [dismiss-conformance-11]',
				({ name, layout, direction, offset: [offsetX, offsetY] }) => {
					const outside = get('outside');
					outside.style.overflowX = 'auto';
					outside.style.direction = direction;
					const sizes = { ...layout, offsetWidth: 100, offsetHeight: 100 };
					for (const [key, value] of Object.entries(sizes)) Object.defineProperty(outside, key, { value });
					const at = (event: Event) => {
						Object.defineProperties(event, { offsetX: { value: offsetX }, offsetY: { value: offsetY } });
					};
					const types = ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click'];
					for (const type of types) window.addEventListener(type, at, { capture: true, once: true });

					clickMouse(outside);

					expect(reasons(host.changes)).toEqual(name === 'closes' ? [{ open: false, reason: 'outside-press' }] : []);
				},
			);

			it('does not cancel the default action of an outside touchmove [dismiss-conformance-14]', () => {
				const outside = get('outside');
				const start = new Touch({ identifier: 1, target: outside, clientX: 0, clientY: 0 });
				outside.dispatchEvent(
					new TouchEvent('touchstart', { bubbles: true, touches: [start], changedTouches: [start] }),
				);
				const moved = new Touch({ identifier: 1, target: outside, clientX: 12, clientY: 0 });

				const notCanceled = outside.dispatchEvent(
					new TouchEvent('touchmove', { bubbles: true, cancelable: true, touches: [moved], changedTouches: [moved] }),
				);

				expect(notCanceled).toBe(true);
			});
		});
	});

	describe.each([
		{ order: 'declaration order', earlier: 'first', later: 'second' },
		{ order: 'reverse declaration order', earlier: 'second', later: 'first' },
	] as const)('BrnPopover dismiss conformance with two instances opened in $order', ({ earlier, later }) => {
		let twoFixture: ComponentFixture<TwoInstancesHost>;
		let two: TwoInstancesHost;

		beforeEach(async () => {
			TestBed.configureTestingModule({ providers });
			twoFixture = TestBed.createComponent(TwoInstancesHost);
			two = twoFixture.componentInstance;
			two[earlier].set(true);
			await until(twoFixture, () => find(earlier) !== null);
			two[later].set(true);
			await until(twoFixture, () => find(later) !== null);
		});

		afterEach(() => {
			twoFixture.destroy();
		});

		it('closes only the later of the two on Escape, and the earlier on the next [dismiss-conformance-4]', async () => {
			pressEscape();
			expect(two.changes.map(({ id, details }) => [id, details.open, details.reason])).toEqual([
				[later, false, 'escape-key'],
			]);
			await settle(twoFixture);

			pressEscape();
			expect(two.changes.map(({ id, details }) => [id, details.open, details.reason])).toEqual([
				[later, false, 'escape-key'],
				[earlier, false, 'escape-key'],
			]);
		});

		it.each([
			{ name: 'keeps both open', pressed: 'later', closesLater: false },
			{ name: 'closes the later', pressed: 'earlier', closesLater: true },
		] as const)(
			'$name on a press inside the $pressed of the two [dismiss-conformance-16]',
			async ({ pressed, closesLater }) => {
				clickMouse(get(pressed === 'later' ? later : earlier));
				await settle(twoFixture);

				expect(two.changes.filter(({ id }) => id === earlier)).toEqual([]);
				expect(two.changes.filter(({ id }) => id === later)).toHaveLength(closesLater ? 1 : 0);
			},
		);
	});
});
