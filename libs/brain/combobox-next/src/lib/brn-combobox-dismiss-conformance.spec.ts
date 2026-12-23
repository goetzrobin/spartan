import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnPopoverChangeDetails } from '@spartan-ng/brain/popover-next';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import {
	clickMouse,
	clickOfTouch,
	escapeOn,
	focusedTarget,
	moveTouch,
	pressEscape,
	reasons,
	startTouch,
	touchBeforeClick,
} from './brn-combobox-press-testing.test';
import { find, get, settle, until } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox [open]="open()" (openChangeDetails)="changed($event)">
			<input brnComboboxInput data-testid="trigger" />
			<div brnComboboxPopup *brnComboboxPortal data-testid="popup">
				<div brnComboboxList><div brnComboboxItem value="item">Item</div></div>
			</div>
		</div>
		<div data-testid="outside" style="overflow-y: auto">Outside</div>
	`,
})
class DismissHost {
	public readonly open = signal(true);
	public readonly answers = signal<'follow' | 'cancel'>('follow');
	public readonly changes: BrnPopoverChangeDetails[] = [];

	protected changed(details: BrnPopoverChangeDetails): void {
		this.changes.push(details);
		if (this.answers() === 'cancel') details.cancel();
		if (this.answers() === 'follow') this.open.set(details.open);
	}
}

const CLOSED_BY_PRESS = [{ open: false, reason: 'outside-press' }];
const CLOSED_BY_ESCAPE = [{ open: false, reason: 'escape-key' }];
const VERTICAL = { clientWidth: 90, clientHeight: 100, scrollWidth: 90, scrollHeight: 300 };
const HORIZONTAL = { clientWidth: 100, clientHeight: 90, scrollWidth: 300, scrollHeight: 90 };

function addTo(parent: Element, tag: 'button' | 'div'): HTMLElement {
	const added = parent.appendChild(document.createElement(tag));
	added.textContent = 'added';
	return added;
}

function shown(): boolean {
	return find('popup')?.hasAttribute('data-open') ?? false;
}

describe('ComboboxRoot.test.tsx › popupDismissConformanceTests on the rewrite', () => {
	let fixture: ComponentFixture<DismissHost>;
	let host: DismissHost;
	let listeners: { type: string; passive: boolean }[];

	beforeEach(async () => {
		const added = vi.spyOn(document, 'addEventListener');
		fixture = TestBed.createComponent(DismissHost);
		host = fixture.componentInstance;
		await until(fixture, () => {
			expect(shown()).toBe(true);
		});
		await settle(fixture);
		listeners = added.mock.calls.map(([type, , options]) => ({
			type,
			passive: typeof options === 'object' && options?.passive === true,
		}));
		added.mockRestore();
	});

	afterEach(() => {
		fixture.destroy();
	});

	describe('Escape key', () => {
		it('prevents the default action of the Escape key that closes it [cbx-864]', async () => {
			expect(pressEscape()).toBe(false);
			expect(reasons(host.changes)).toEqual(CLOSED_BY_ESCAPE);
			await until(fixture, () => {
				expect(shown()).toBe(false);
			});
		});

		it('passes the Escape keydown to onOpenChange [cbx-865]', () => {
			const event = escapeOn();
			focusedTarget().dispatchEvent(event);
			expect(reasons(host.changes)).toEqual(CLOSED_BY_ESCAPE);
			expect(host.changes[0]?.event).toBe(event);
		});

		it('keeps the default action of an Escape key whose close is canceled [cbx-866]', async () => {
			host.answers.set('cancel');
			const notCanceled = pressEscape();
			await settle(fixture);
			expect(reasons(host.changes)).toEqual(CLOSED_BY_ESCAPE);
			expect(notCanceled).toBe(true);
			expect(shown()).toBe(true);
		});
	});

	describe('IME composition', () => {
		it('dismisses after a composition is dropped without compositionend [cbx-748]', async () => {
			get('popup').dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
			await userEvent.keyboard('{Escape}');
			expect(reasons(host.changes)).toEqual(CLOSED_BY_ESCAPE);
			await until(fixture, () => {
				expect(shown()).toBe(false);
			});
		});

		it('dismisses on an Escape after the composition ends [cbx-868]', async () => {
			const target = focusedTarget();
			target.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
			target.dispatchEvent(escapeOn({ isComposing: true }));
			target.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }));
			await settle(fixture);
			expect(host.changes).toEqual([]);
			pressEscape();
			expect(reasons(host.changes)).toEqual(CLOSED_BY_ESCAPE);
		});

		it.each([
			{ name: 'isComposing', isComposing: true, keyCode: 27 },
			{ name: 'keyCode 229', isComposing: false, keyCode: 229 },
		])('preserves the popup for an IME Escape identified by $name [cbx-749]', async ({ isComposing, keyCode }) => {
			focusedTarget().dispatchEvent(escapeOn({ isComposing, keyCode }));
			await settle(fixture);
			expect(shown()).toBe(true);
			expect(host.changes).toEqual([]);
		});
	});

	describe('outside press', () => {
		it('closes on an outside click [cbx-870]', async () => {
			await userEvent.click(get('outside'));
			expect(reasons(host.changes)).toEqual(CLOSED_BY_PRESS);
		});

		it('stays open on a click inside the popup [cbx-871]', async () => {
			clickMouse(get('popup'));
			await settle(fixture);
			expect(host.changes).toEqual([]);
			expect(shown()).toBe(true);
		});

		it('closes on an outside press that a listener on its target stops [cbx-872]', () => {
			const outside = get('outside');
			for (const type of ['pointerdown', 'mousedown', 'click']) {
				outside.addEventListener(type, (event) => {
					event.stopPropagation();
				});
			}
			clickMouse(outside);
			expect(reasons(host.changes)).toEqual(CLOSED_BY_PRESS);
		});

		it.each([
			{ name: 'stays open', on: 'a vertical scrollbar', layout: VERTICAL, direction: 'ltr', at: [95, 50] },
			{
				name: 'stays open',
				on: 'a left vertical scrollbar in RTL',
				layout: VERTICAL,
				direction: 'rtl',
				at: [5, 50],
			},
			{ name: 'stays open', on: 'a horizontal scrollbar', layout: HORIZONTAL, direction: 'ltr', at: [50, 95] },
			{
				name: 'closes',
				on: 'the content beside a vertical scrollbar',
				layout: VERTICAL,
				direction: 'ltr',
				at: [50, 50],
			},
			{
				name: 'closes',
				on: 'the content beside a left vertical scrollbar in RTL',
				layout: VERTICAL,
				direction: 'rtl',
				at: [50, 50],
			},
			{
				name: 'closes',
				on: 'the content above a horizontal scrollbar',
				layout: HORIZONTAL,
				direction: 'ltr',
				at: [50, 50],
			},
		])('$name on a press on $on of a scrolling outside element [cbx-873]', ({ name, layout, direction, at }) => {
			const outside = get('outside');
			outside.style.overflowX = 'auto';
			outside.style.direction = direction;
			for (const [key, value] of Object.entries({ ...layout, offsetWidth: 100, offsetHeight: 100 })) {
				Object.defineProperty(outside, key, { value });
			}
			const place = (event: Event): void => {
				Object.defineProperties(event, { offsetX: { value: at[0] }, offsetY: { value: at[1] } });
			};
			for (const type of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click']) {
				window.addEventListener(type, place, { capture: true, once: true });
			}
			clickMouse(outside);
			expect(reasons(host.changes)).toEqual(name === 'closes' ? CLOSED_BY_PRESS : []);
		});

		it('registers its document touch listeners as passive [cbx-875]', () => {
			const touches = listeners.filter(({ type }) => type.startsWith('touch'));
			expect(new Set(touches.map(({ type }) => type))).toEqual(new Set(['touchstart', 'touchmove', 'touchend']));
			expect(touches.filter(({ passive }) => !passive)).toEqual([]);
		});

		it('does not cancel the default action of an outside touchmove [cbx-876]', () => {
			startTouch(get('outside'));
			expect(moveTouch(get('outside'), 12)).toBe(true);
		});

		it('stays open on a click on an element added to the page while open [cbx-877]', async () => {
			const added = addTo(document.body, 'div');
			try {
				await userEvent.click(added);
				expect(host.changes).toEqual([]);
			} finally {
				added.remove();
			}
		});

		it('closes on a click on an element added inside the app while open', async () => {
			const added = addTo(get('outside'), 'div');
			await userEvent.click(added);
			expect(reasons(host.changes)).toEqual(CLOSED_BY_PRESS);
		});

		it('closes when the click on an added element moves focus to it', async () => {
			host.open.set(false);
			await until(fixture, () => {
				expect(shown()).toBe(false);
			});
			await userEvent.click(get('trigger'));
			await until(fixture, () => {
				expect(shown()).toBe(true);
			});
			await settle(fixture);
			host.changes.splice(0);
			const added = addTo(document.body, 'button');
			try {
				await userEvent.click(added);
				expect(reasons(host.changes)).toEqual([{ open: false, reason: 'focus-out' }]);
			} finally {
				added.remove();
			}
		});

		it('closes on the click after an outside tap, not on its touch or compatibility mouse events [cbx-891]', () => {
			touchBeforeClick(get('outside'));
			expect(host.changes).toEqual([]);
			expect(shown()).toBe(true);
			clickOfTouch(get('outside'));
			expect(reasons(host.changes)).toEqual(CLOSED_BY_PRESS);
		});
	});
});
