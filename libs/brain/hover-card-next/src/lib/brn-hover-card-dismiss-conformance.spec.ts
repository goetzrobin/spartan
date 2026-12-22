import {
	ChangeDetectionStrategy,
	Component,
	type EnvironmentProviders,
	type Provider,
	provideZoneChangeDetection,
	provideZonelessChangeDetection,
	signal,
} from '@angular/core';
import { type ComponentFixture, ComponentFixtureAutoDetect, TestBed } from '@angular/core/testing';
import type { BrnPopoverChangeDetails } from '@spartan-ng/brain/popover-next';
import { BrnHoverCardImports } from '../index';

const modes: [string, (Provider | EnvironmentProviders)[]][] = [
	['zone', [provideZoneChangeDetection(), { provide: ComponentFixtureAutoDetect, useValue: true }]],
	['zoneless', [provideZonelessChangeDetection()]],
];

@Component({
	imports: [BrnHoverCardImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnHoverCard [open]="open()" (openChangeDetails)="changed($event)">
			<button brnHoverCardTrigger data-testid="trigger">Trigger</button>
			<div brnHoverCardPopup *brnHoverCardPortal data-testid="popup">Popup</div>
		</div>
		<div data-testid="outside">Outside</div>
	`,
})
class DismissHost {
	public readonly open = signal(true);
	public readonly cancels = signal(false);
	public readonly changes: BrnPopoverChangeDetails[] = [];

	protected changed(details: BrnPopoverChangeDetails): void {
		this.changes.push(details);
		if (this.cancels()) {
			details.cancel();
			return;
		}
		this.open.set(details.open);
	}
}

function find(id: string): HTMLElement | null {
	return document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
}

function get(id: string): HTMLElement {
	const element = find(id);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

async function until(fixture: ComponentFixture<unknown>, done: () => boolean): Promise<void> {
	for (let attempt = 0; attempt < 40 && !done(); attempt++) {
		await new Promise((resolve) => setTimeout(resolve, 25));
		await settle(fixture);
	}
	expect(done()).toBe(true);
}

function escapeOn(init: KeyboardEventInit = {}): KeyboardEvent {
	return new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true, ...init });
}

function focusedTarget(): Element {
	return document.activeElement ?? document.body;
}

function pressEscape(): boolean {
	return focusedTarget().dispatchEvent(escapeOn());
}

function fire(target: Element, type: string, init: PointerEventInit = {}): boolean {
	const options = { bubbles: true, cancelable: true, composed: true, ...init };
	return target.dispatchEvent(
		type.startsWith('pointer') ? new PointerEvent(type, options) : new MouseEvent(type, options),
	);
}

function clickMouse(target: Element): void {
	fire(target, 'pointerdown', { pointerType: 'mouse', button: 0 });
	fire(target, 'mousedown', { button: 0 });
	fire(target, 'pointerup', { pointerType: 'mouse' });
	fire(target, 'mouseup');
	fire(target, 'click', { detail: 1 });
}

function touchAt(target: Element, clientX: number): Touch {
	return new Touch({ identifier: 1, target, clientX, clientY: 0 });
}

function touch(target: Element, type: string, point: Touch, ended = false): boolean {
	return target.dispatchEvent(
		new TouchEvent(type, { bubbles: true, cancelable: true, touches: ended ? [] : [point], changedTouches: [point] }),
	);
}

function reasons(changes: readonly BrnPopoverChangeDetails[]): { open: boolean; reason: string }[] {
	return changes.map(({ open, reason }) => ({ open, reason }));
}

const VERTICAL = { clientWidth: 90, clientHeight: 100, scrollWidth: 90, scrollHeight: 300 };
const HORIZONTAL = { clientWidth: 100, clientHeight: 90, scrollWidth: 300, scrollHeight: 90 };

describe.each(modes)('BrnHoverCard popup dismiss conformance (%s)', (_mode, providers) => {
	describe('one instance', () => {
		let fixture: ComponentFixture<DismissHost>;
		let host: DismissHost;

		beforeEach(async () => {
			TestBed.configureTestingModule({ providers });
			fixture = TestBed.createComponent(DismissHost);
			host = fixture.componentInstance;
			await until(fixture, () => find('popup') !== null);
			await settle(fixture);
		});

		afterEach(() => {
			fixture.destroy();
		});

		it('prevents the default action of the Escape key that closes it [pc-144]', async () => {
			const notCanceled = pressEscape();

			expect(notCanceled).toBe(false);
			expect(reasons(host.changes)).toEqual([{ open: false, reason: 'escape-key' }]);
			await until(fixture, () => find('popup') === null);
		});

		it('passes the Escape keydown to onOpenChange [pc-145]', () => {
			const event = escapeOn();

			focusedTarget().dispatchEvent(event);

			expect(reasons(host.changes)).toEqual([{ open: false, reason: 'escape-key' }]);
			expect(host.changes[0]?.event).toBe(event);
		});

		it('keeps the default action of an Escape key whose close is canceled [pc-146]', async () => {
			host.cancels.set(true);

			const notCanceled = pressEscape();
			await settle(fixture);

			expect(reasons(host.changes)).toEqual([{ open: false, reason: 'escape-key' }]);
			expect(notCanceled).toBe(true);
			expect(find('popup')).not.toBeNull();
		});

		it('dismisses on an Escape after the composition ends [pc-148]', async () => {
			const target = focusedTarget();

			target.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
			target.dispatchEvent(escapeOn({ isComposing: true }));
			target.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }));
			await new Promise((resolve) => setTimeout(resolve, 10));
			expect(host.changes).toEqual([]);

			pressEscape();

			expect(reasons(host.changes)).toEqual([{ open: false, reason: 'escape-key' }]);
		});

		it('closes on an outside click [pc-150]', () => {
			clickMouse(get('outside'));

			expect(reasons(host.changes)).toEqual([{ open: false, reason: 'outside-press' }]);
		});

		it('stays open on a click inside the popup [pc-151]', async () => {
			clickMouse(get('popup'));
			await settle(fixture);

			expect(host.changes).toEqual([]);
			expect(find('popup')).not.toBeNull();
		});

		it('closes on an outside press that a listener on its target stops [pc-152]', () => {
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
			'$name on a press on $on of a scrolling outside element [pc-154]',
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

		it('does not cancel the default action of an outside touchmove [pc-157]', () => {
			const outside = get('outside');
			touch(outside, 'touchstart', touchAt(outside, 0));

			const notCanceled = touch(outside, 'touchmove', touchAt(outside, 12));

			expect(notCanceled).toBe(true);
		});

		it('closes as soon as an outside touch moves more than 10px [pc-162]', () => {
			const outside = get('outside');

			touch(outside, 'touchstart', touchAt(outside, 0));
			touch(outside, 'touchmove', touchAt(outside, 6));
			expect(host.changes).toEqual([]);
			touch(outside, 'touchmove', touchAt(outside, 12));

			expect(reasons(host.changes)).toEqual([{ open: false, reason: 'outside-press' }]);
		});

		it.each([6, 12])(
			'ignores a touch that began before the popup reopened and moves %s px [pc-164]',
			async (distance) => {
				const outside = get('outside');
				touch(outside, 'touchstart', touchAt(outside, 0));
				host.open.set(false);
				await until(fixture, () => find('popup') === null);
				host.open.set(true);
				await until(fixture, () => find('popup') !== null);
				await settle(fixture);

				const moved = touchAt(outside, distance);
				touch(outside, 'touchmove', moved);
				touch(outside, 'touchend', moved, true);
				expect(host.changes).toEqual([]);

				touch(outside, 'touchstart', touchAt(outside, 0));
				touch(outside, 'touchmove', touchAt(outside, 12));
				expect(reasons(host.changes)).toEqual([{ open: false, reason: 'outside-press' }]);
			},
		);

		it('stays open when a touch that starts inside the popup moves away [pc-167]', () => {
			const popup = get('popup');

			touch(popup, 'touchstart', touchAt(popup, 0));
			touch(popup, 'touchmove', touchAt(popup, 12));

			expect(host.changes).toEqual([]);
		});
	});
});
