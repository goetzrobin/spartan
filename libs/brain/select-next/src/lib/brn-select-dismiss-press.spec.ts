import { inputBinding } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import {
	clickMouse,
	DismissHost,
	DismissShadowHost,
	escapeOn,
	fire,
	focusedTarget,
	pressEscape,
	reasons,
	shown,
	touch,
	touchAt,
} from './brn-select-dismiss-testing.test';
import { get, settle, until } from './brn-select-testing.test';

const CLOSED_OUTSIDE = [{ open: false, reason: 'outside-press' }];

/** Headless browsers draw no scrollbars, so these lay out a 10px wide one. */
const SCROLLBARS = {
	vertical: { clientWidth: 90, clientHeight: 100, scrollWidth: 90, scrollHeight: 300 },
	horizontal: { clientWidth: 100, clientHeight: 90, scrollWidth: 300, scrollHeight: 90 },
};

describe('SelectRoot.test.tsx › popupDismissConformanceTests on the rewrite, presses and compositions', () => {
	async function opened(): Promise<{
		fixture: ComponentFixture<DismissHost>;
		host: DismissHost;
		outside: HTMLElement;
	}> {
		const fixture = TestBed.createComponent(DismissHost);
		await until(fixture, () => expect(shown()).toBe(true));
		await settle(fixture);
		return { fixture, host: fixture.componentInstance, outside: get('outside') };
	}

	async function reopened(
		fixture: ComponentFixture<DismissHost>,
		whileClosed = () => undefined as void,
	): Promise<void> {
		fixture.componentInstance.open.set(false);
		await settle(fixture);
		whileClosed();
		fixture.componentInstance.open.set(true);
		await until(fixture, () => expect(shown()).toBe(true));
		await settle(fixture);
	}

	const start = (target: Element) => touch(target, 'touchstart', touchAt(target, 0));
	const move = (target: Element, distance: number) => touch(target, 'touchmove', touchAt(target, distance));
	const end = (target: Element, distance: number) => touch(target, 'touchend', touchAt(target, distance), true);

	it('dismisses after a composition is dropped without compositionend [sel-424]', async () => {
		const { fixture, host } = await opened();
		get('popup').dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
		await userEvent.keyboard('{Escape}');

		expect(reasons(host.changes)).toEqual([{ open: false, reason: 'escape-key' }]);
		await until(fixture, () => expect(shown()).toBe(false));
	});

	it.each([
		{ name: 'isComposing', isComposing: true, keyCode: 27 },
		{ name: 'keyCode 229', isComposing: false, keyCode: 229 },
	])('preserves the popup for an IME Escape identified by $name [sel-425]', async ({ isComposing, keyCode }) => {
		const { fixture, host } = await opened();
		focusedTarget().dispatchEvent(escapeOn({ isComposing, keyCode }));
		await settle(fixture);

		expect(host.changes).toEqual([]);
		expect(shown()).toBe(true);
	});

	it('dismisses a reopened popup when the composition ended while it was closed', async () => {
		const { fixture, host } = await opened();
		const compose = (type: string) => {
			document.body.dispatchEvent(new CompositionEvent(type, { bubbles: true }));
		};
		compose('compositionstart');
		await reopened(fixture, () => {
			compose('compositionend');
		});
		host.changes.splice(0);
		pressEscape();

		expect(reasons(host.changes)).toEqual([{ open: false, reason: 'escape-key' }]);
	});

	it.each([
		{ closes: false, on: 'a vertical scrollbar', layout: 'vertical', direction: 'ltr', at: [95, 50] },
		{ closes: false, on: 'a left vertical scrollbar in RTL', layout: 'vertical', direction: 'rtl', at: [5, 50] },
		{ closes: false, on: 'a horizontal scrollbar', layout: 'horizontal', direction: 'ltr', at: [50, 95] },
		{ closes: true, on: 'the content beside a vertical scrollbar', layout: 'vertical', direction: 'ltr', at: [50, 50] },
		{
			closes: true,
			on: 'the content beside a left vertical scrollbar in RTL',
			layout: 'vertical',
			direction: 'rtl',
			at: [50, 50],
		},
		{
			closes: true,
			on: 'the content above a horizontal scrollbar',
			layout: 'horizontal',
			direction: 'ltr',
			at: [50, 50],
		},
	] as const)(
		'closes $closes on a press on $on of a scrolling outside element [sel-592]',
		async ({ closes, layout, direction, at }) => {
			const { host, outside } = await opened();
			outside.style.overflowX = 'auto';
			outside.style.direction = direction;
			for (const [key, value] of Object.entries({ ...SCROLLBARS[layout], offsetWidth: 100, offsetHeight: 100 })) {
				Object.defineProperty(outside, key, { value });
			}
			const press = (type: string) => {
				const init = { bubbles: true, cancelable: true, composed: true, pointerType: 'mouse', button: 0, detail: 1 };
				const event = type.startsWith('pointer') ? new PointerEvent(type, init) : new MouseEvent(type, init);
				Object.defineProperties(event, { offsetX: { value: at[0] }, offsetY: { value: at[1] } });
				outside.dispatchEvent(event);
			};
			for (const type of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click']) press(type);

			expect(host.changes).toHaveLength(closes ? 1 : 0);
		},
	);

	it('registers its document touch listeners as passive [sel-594]', async () => {
		const added = vi.spyOn(document, 'addEventListener');
		await opened();
		const listeners = added.mock.calls.filter(([type]) => type.startsWith('touch'));
		added.mockRestore();

		expect(new Set(listeners.map(([type]) => type))).toEqual(new Set(['touchstart', 'touchmove', 'touchend']));
		expect(listeners.filter(([, , options]) => typeof options !== 'object' || options.passive !== true)).toEqual([]);
	});

	it('stays open on a click on an element added to the page while open [sel-596]', async () => {
		const { fixture, host } = await opened();
		const added = document.body.appendChild(document.createElement('div'));
		clickMouse(added);
		await settle(fixture);
		added.remove();

		expect(host.changes).toEqual([]);
		expect(shown()).toBe(true);
	});

	it.each(['mouse', 'pen'])('closes on the outside %s press, before its click [sel-597]', async (pointerType) => {
		const { host, outside } = await opened();
		fire(outside, 'pointerdown', { pointerType, button: 0 });
		fire(outside, 'mousedown', { button: 0 });

		expect(reasons(host.changes)).toEqual(CLOSED_OUTSIDE);
	});

	it('closes as soon as an outside touch moves more than 10px [sel-598]', async () => {
		const { host, outside } = await opened();
		start(outside);
		move(outside, 6);
		expect(host.changes).toEqual([]);
		move(outside, 12);

		expect(reasons(host.changes)).toEqual(CLOSED_OUTSIDE);
	});

	it.each([
		{ name: 'closes', distance: 6, closes: true },
		{ name: 'stays open', distance: 4, closes: false },
	])('$name when an outside touch that moved $distance px ends [sel-599]', async ({ distance, closes }) => {
		const { host, outside } = await opened();
		start(outside);
		move(outside, distance);
		expect(host.changes).toEqual([]);
		end(outside, distance);

		expect(host.changes).toHaveLength(closes ? 1 : 0);
	});

	it.each([6, 12])(
		'ignores a touch that began before the popup reopened and moves %s px [sel-600]',
		async (distance) => {
			const { fixture, host, outside } = await opened();
			start(outside);
			await reopened(fixture);
			host.changes.splice(0);
			move(outside, distance);
			end(outside, distance);
			expect(host.changes).toEqual([]);

			start(outside);
			move(outside, 12);
			expect(reasons(host.changes)).toEqual(CLOSED_OUTSIDE);
		},
	);

	it('closes on the mouse event that follows an outside tap, not on its pointerdown [sel-601]', async () => {
		const { host, outside } = await opened();
		fire(outside, 'pointerdown', { pointerType: 'touch', button: 0 });
		start(outside);
		expect(host.changes).toEqual([]);
		end(outside, 0);
		fire(outside, 'mousedown');

		expect(reasons(host.changes)).toEqual(CLOSED_OUTSIDE);
	});

	it.each([
		{ name: 'closes', heldFor: 999, closes: true },
		{ name: 'stays open', heldFor: 1000, closes: false },
	])(
		'$name on a mouse event $heldFor ms into an outside touch that has not ended [sel-602]',
		async ({ heldFor, closes }) => {
			const { host, outside } = await opened();
			vi.useFakeTimers();
			try {
				start(outside);
				vi.advanceTimersByTime(heldFor);
				fire(outside, 'mousedown');
			} finally {
				vi.useRealTimers();
			}

			expect(host.changes).toHaveLength(closes ? 1 : 0);
		},
	);
});

describe('SelectRoot.test.tsx › popupDismissConformanceTests on the rewrite, in a shadow root', () => {
	it.each(['another element in the same shadow root', 'the page outside the shadow root'])(
		'closes on a press on %s when rendered in a shadow root [sel-593]',
		async (target) => {
			const page = document.body.appendChild(document.createElement('div'));
			const shadowRoot = page.attachShadow({ mode: 'open' });
			const inShadow = (id: string) => shadowRoot.querySelector<HTMLElement>(`[data-testid="${id}"]`);
			const fixture = TestBed.createComponent(DismissShadowHost, {
				bindings: [inputBinding('container', () => shadowRoot)],
			});
			shadowRoot.append(fixture.nativeElement);
			await settle(fixture);
			const trigger = inShadow('trigger');
			const outside = target.startsWith('another') ? inShadow('outside') : document.body;
			if (trigger === null || outside === null) throw new Error('nothing is rendered in the shadow root');
			clickMouse(trigger);
			await until(fixture, () => expect(inShadow('popup')).not.toBeNull());
			await settle(fixture);
			const { changes } = fixture.componentInstance;
			changes.splice(0);
			clickMouse(outside);

			expect(reasons(changes)).toEqual(CLOSED_OUTSIDE);
			expect(changes[0]?.triggerId).toBe(trigger.id);
			fixture.destroy();
			page.remove();
		},
	);
});
