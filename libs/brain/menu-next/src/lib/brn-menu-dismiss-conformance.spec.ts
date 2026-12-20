import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import {
	clickMouse,
	escapeOn,
	find,
	focusedTarget,
	get,
	MenuDismissHost,
	MenuTwoInstancesHost,
	pressEscape,
	reasons,
	settle,
	until,
} from './brn-menu-dismiss-testing.test';

describe('BrnMenu popup dismiss conformance', () => {
	describe('one instance', () => {
		let fixture: ComponentFixture<MenuDismissHost>;
		let host: MenuDismissHost;

		beforeEach(async () => {
			fixture = TestBed.createComponent(MenuDismissHost);
			host = fixture.componentInstance;
			await until(fixture, () => find('popup') !== null);
			await settle(fixture);
		});

		afterEach(() => {
			fixture.destroy();
		});

		describe('Escape key', () => {
			it('prevents the default action of the Escape key that closes it [menu-805]', async () => {
				const notCanceled = pressEscape();

				expect(notCanceled).toBe(false);
				expect(reasons(host.changes)).toEqual([{ open: false, reason: 'escape-key' }]);
				await until(fixture, () => find('popup') === null);
			});

			it('passes the Escape keydown to onOpenChange [menu-806]', () => {
				const event = escapeOn();

				focusedTarget().dispatchEvent(event);

				expect(reasons(host.changes)).toEqual([{ open: false, reason: 'escape-key' }]);
				expect(host.changes[0]?.event).toBe(event);
			});

			it('keeps the default action of an Escape key whose close is canceled [menu-807]', async () => {
				host.cancels.set(true);

				const notCanceled = pressEscape();
				await settle(fixture);

				expect(reasons(host.changes)).toEqual([{ open: false, reason: 'escape-key' }]);
				expect(notCanceled).toBe(true);
				expect(find('popup')).not.toBeNull();
			});
		});

		describe('IME composition', () => {
			it('dismisses on an Escape after the composition ends [menu-809]', async () => {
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
			it('closes on an outside click [menu-812]', async () => {
				await userEvent.click(get('outside'), { force: true });

				expect(reasons(host.changes)).toEqual([{ open: false, reason: 'outside-press' }]);
			});

			it('stays open on a click inside the popup [menu-813]', async () => {
				clickMouse(get('popup'));
				await settle(fixture);

				expect(host.changes).toEqual([]);
				expect(find('popup')).not.toBeNull();
			});

			it('closes on an outside press that a listener on its target stops [menu-814]', () => {
				const outside = get('outside');
				const stop = (event: Event) => {
					event.stopPropagation();
				};
				for (const type of ['pointerdown', 'mousedown', 'click']) outside.addEventListener(type, stop);

				clickMouse(outside);

				expect(reasons(host.changes)).toEqual([{ open: false, reason: 'outside-press' }]);
			});

			it('stays open on a click on an element added to the page while open [menu-820]', async () => {
				const added = document.createElement('div');
				added.textContent = 'Added';
				document.body.append(added);

				try {
					await settle(fixture);
					clickMouse(added);
					await settle(fixture);
					expect(host.changes).toEqual([]);
				} finally {
					added.remove();
				}
			});
		});
	});

	describe.each([
		{ order: 'declaration order', earlier: 'first', later: 'second' },
		{ order: 'reverse declaration order', earlier: 'second', later: 'first' },
	] as const)('with two instances opened in $order', ({ earlier, later }) => {
		let fixture: ComponentFixture<MenuTwoInstancesHost>;
		let two: MenuTwoInstancesHost;

		beforeEach(async () => {
			fixture = TestBed.createComponent(MenuTwoInstancesHost);
			two = fixture.componentInstance;
			two[earlier].set(true);
			await until(fixture, () => find(earlier) !== null);
			two[later].set(true);
			await until(fixture, () => find(later) !== null);
			await settle(fixture);
		});

		afterEach(() => {
			fixture.destroy();
		});

		const closed = () => two.changes.map(({ id, details }) => [id, details.open, details.reason]);

		it('closes only the later of the two on Escape, and the earlier on the next [menu-808]', async () => {
			pressEscape();
			expect(closed()).toEqual([[later, false, 'escape-key']]);
			await settle(fixture);

			pressEscape();
			expect(closed()).toEqual([
				[later, false, 'escape-key'],
				[earlier, false, 'escape-key'],
			]);
		});

		it.each([
			{ name: 'keeps both open', pressed: 'later', closesLater: false },
			{ name: 'closes the later', pressed: 'earlier', closesLater: true },
		] as const)('$name on a press inside the $pressed of the two [menu-821]', async ({ pressed, closesLater }) => {
			clickMouse(get(pressed === 'later' ? later : earlier));
			await settle(fixture);

			expect(two.changes.filter(({ id }) => id === earlier)).toEqual([]);
			expect(two.changes.filter(({ id }) => id === later)).toHaveLength(closesLater ? 1 : 0);
		});
	});
});
