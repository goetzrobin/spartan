import { TestBed } from '@angular/core/testing';
import { brnChangeDetectionModes } from '../brn-popover-test-modes';
import { brnDragPressPolicy } from '../model/brn-overlay-press-policy';
import type { BrnEscapeOutcome, BrnOutsidePress, BrnOverlayKind, BrnOverlayOrigin } from './brn-overlay-registration';
import { BrnOverlayTree } from './brn-overlay-tree';

const KEPT: BrnEscapeOutcome = { dismissed: false, propagation: 'allowed' };
const DISMISSED: BrnEscapeOutcome = { dismissed: true, propagation: 'allowed' };

interface TestOverlay {
	popup: HTMLElement;
	trigger: HTMLElement;
	outside: BrnOutsidePress[];
	escapes: number;
	escapeOutcome: BrnEscapeOutcome;
	focusOuts: number;
	origin: BrnOverlayOrigin | null;
	unregister: () => void;
}

function element(tag = 'div', parent: Element = document.body): HTMLElement {
	const node = document.createElement(tag);
	parent.append(node);
	return node;
}

function overlay(
	tree: BrnOverlayTree,
	log: string[] = [],
	name = 'overlay',
	openedIn: Element = document.body,
	kind: BrnOverlayKind = 'popup',
	backdrop: Element | null = null,
	takesEscape = true,
): TestOverlay {
	const popup = element();
	const trigger = element('button', openedIn);
	const result: TestOverlay = {
		popup,
		trigger,
		outside: [],
		escapes: 0,
		escapeOutcome: KEPT,
		focusOuts: 0,
		origin: null,
		unregister: () => undefined,
	};
	const membership = tree.register({
		elements: () => [popup, trigger],
		popup: () => popup,
		backdrop: () => backdrop,
		opener: () => trigger,
		roots: () => [],
		origin: () => result.origin,
		holdsFocus: () => false,
		kind: () => kind,
		takesOutsidePress: () => true,
		takesEscape: () => takesEscape,
		pressPolicy: () => brnDragPressPolicy('none'),
		watchesCloseRequests: () => false,
		onOutsidePress: (press) => {
			result.outside.push(press);
			log.push(`${name} outside`);
		},
		onEscape: () => {
			result.escapes++;
			log.push(`${name} escape`);
			return result.escapeOutcome;
		},
		onFocusOut: () => {
			result.focusOuts++;
			log.push(`${name} focus-out`);
		},
	});
	result.origin = membership.origin;
	result.unregister = membership.leave;
	return result;
}

function press(target: Element, end: Element = target): void {
	target.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, composed: true }));
	end.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true, detail: 1 }));
}

function touches(target: Element, points: readonly (readonly [number])[]): Touch[] {
	return points.map(([y], identifier) => new Touch({ identifier, target, clientX: 50, clientY: y }));
}

function drag(target: Element, from: readonly (readonly [number])[], to: readonly (readonly [number])[]): void {
	const init = { bubbles: true, composed: true };
	target.dispatchEvent(new TouchEvent('touchstart', { ...init, touches: touches(target, from) }));
	target.dispatchEvent(new TouchEvent('touchmove', { ...init, touches: touches(target, to) }));
}

function pressFocusing(target: HTMLElement): void {
	target.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, composed: true }));
	target.focus();
	target.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true, detail: 1 }));
}

function escape(target: Element = document.body, init: KeyboardEventInit = {}): KeyboardEvent {
	const event = new KeyboardEvent('keydown', {
		key: 'Escape',
		bubbles: true,
		composed: true,
		cancelable: true,
		...init,
	});
	target.dispatchEvent(event);
	return event;
}

describe.each(brnChangeDetectionModes)('BrnOverlayTree (%s)', (_mode, providers) => {
	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
	});

	let tree: BrnOverlayTree;

	beforeEach(() => {
		document.body.innerHTML = '';
		tree = TestBed.inject(BrnOverlayTree);
	});

	describe('focus leaving', () => {
		it('tells only the overlays that held the element focus came from and not the new one, the top one first', () => {
			const log: string[] = [];
			const parent = overlay(tree, log, 'parent');
			const child = overlay(tree, log, 'child');
			element('button', child.popup).focus();
			element('button', parent.popup).focus();
			expect(log).toEqual(['child focus-out']);
			element('button').focus();
			expect(log).toEqual(['child focus-out', 'parent focus-out']);
			child.unregister();
			const nested = overlay(tree, log, 'nested', parent.popup);
			element('button', nested.popup).focus();
			element('button').focus();
			expect(log).toEqual(['child focus-out', 'parent focus-out', 'nested focus-out', 'parent focus-out']);
		});

		it('reports focus that leaves the popup on a pointer press outside, as soon as it moves [root-41]', () => {
			const a = overlay(tree);
			const outside = element('button');
			outside.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
			outside.focus();
			expect(a.focusOuts).toBe(0);
			element('button', a.popup).focus();
			outside.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
			outside.focus();
			expect(a.focusOuts).toBe(1);
		});

		it('does not report focus that a press on a click trigger moves there, as Base UI', () => {
			const a = overlay(tree);
			const other = element('button');
			other.setAttribute('data-brn-click-trigger', '');
			other.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
			other.focus();
			expect(a.focusOuts).toBe(0);
		});

		it('reports focus that a press moves to any other element that opens a dialog', () => {
			const a = overlay(tree);
			element('button', a.popup).focus();
			const other = element('button');
			other.setAttribute('aria-haspopup', 'dialog');
			other.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
			other.focus();
			expect(a.focusOuts).toBe(1);
		});

		it('does not report focus that a pointer press moves to its trigger or into its popup', () => {
			const a = overlay(tree);
			const inside = element('button', a.popup);
			a.trigger.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
			a.trigger.focus();
			inside.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
			inside.focus();
			expect(a.focusOuts).toBe(0);
		});
	});

	describe('outside presses', () => {
		it('skips an overlay that opened after the press started, and reports the next press', () => {
			const outside = element('button');
			outside.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, composed: true }));
			const a = overlay(tree);
			outside.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true, detail: 1 }));
			expect(a.outside).toHaveLength(0);
			press(outside);
			expect(a.outside).toHaveLength(1);
		});

		it('forgets a press that was cancelled: focus moving away counts, and so does a keyboard click', async () => {
			const a = overlay(tree);
			const inside = element('button', a.popup);
			const outside = element('button');
			inside.focus();
			inside.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, composed: true }));
			inside.dispatchEvent(new PointerEvent('pointercancel', { bubbles: true, composed: true }));
			outside.focus();
			expect(a.focusOuts).toBe(1);

			inside.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, composed: true }));
			inside.dispatchEvent(new PointerEvent('pointercancel', { bubbles: true, composed: true }));
			outside.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true, detail: 0 }));
			expect(a.outside).toHaveLength(1);
		});

		it('forgets a press that ended without a click', async () => {
			const a = overlay(tree);
			const inside = element('button', a.popup);
			const outside = element('button');
			inside.focus();
			inside.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, composed: true }));
			inside.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, composed: true }));
			await new Promise((resolve) => setTimeout(resolve, 10));
			outside.focus();
			expect(a.focusOuts).toBe(1);
		});

		it('does not record a press of another mouse button', () => {
			const a = overlay(tree);
			element('button', a.popup).focus();
			const outside = element('button');
			outside.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, composed: true, button: 2 }));
			outside.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, composed: true, button: 2 }));
			outside.dispatchEvent(new MouseEvent('auxclick', { bubbles: true, composed: true, button: 2 }));
			expect(a.outside).toHaveLength(0);
			outside.focus();
			expect(a.focusOuts).toBe(1);
		});

		it('reports a press outside, and not a press on the popup or its trigger', () => {
			const a = overlay(tree);
			press(a.popup);
			press(a.trigger);
			expect(a.outside).toEqual([]);
			press(element());
			expect(a.outside).toHaveLength(1);
		});

		it('reads the inside elements on every press, so a newly bound anchor counts as inside [ngp-39]', () => {
			const popup = element();
			const anchor = element();
			let elements = [popup];
			const outside: BrnOutsidePress[] = [];
			const { leave } = tree.register({
				elements: () => elements,
				opener: () => null,
				roots: () => [],
				origin: () => null,
				holdsFocus: () => false,
				kind: () => 'popup',
				takesOutsidePress: () => true,
				takesEscape: () => true,
				pressPolicy: () => brnDragPressPolicy('none'),
				watchesCloseRequests: () => false,
				onOutsidePress: (pressed) => outside.push(pressed),
				onEscape: () => KEPT,
				onFocusOut: () => undefined,
			});
			press(anchor);
			expect(outside).toHaveLength(1);
			elements = [popup, anchor];
			press(anchor);
			expect(outside).toHaveLength(1);
			leave();
		});

		it('takes a press on a dialog with a backdrop only from that backdrop or an element that holds it', () => {
			const popup = element();
			const backdrop = element();
			const pressed: (EventTarget | null)[] = [];
			const { leave } = tree.register({
				elements: () => [popup],
				backdrop: () => backdrop,
				popup: () => popup,
				opener: () => null,
				origin: () => null,
				holdsFocus: () => true,
				kind: () => 'dialog',
				roots: () => [],
				takesOutsidePress: () => true,
				takesEscape: () => true,
				pressPolicy: () => brnDragPressPolicy('backdrop'),
				watchesCloseRequests: () => false,
				onOutsidePress: (outside) => pressed.push(outside.target),
				onEscape: () => KEPT,
				onFocusOut: () => undefined,
			});
			press(element());
			expect(pressed).toEqual([]);
			press(backdrop);
			press(document.body);
			expect(pressed).toEqual([backdrop, document.body]);
			leave();
		});

		it('takes one finger dragging from outside past the dismissal distance as an outside press', () => {
			const a = overlay(tree);
			const target = element();
			drag(target, [[50]], [[58]]);
			expect(a.outside).toEqual([]);
			drag(target, [[50]], [[70]]);
			expect(a.outside).toEqual([{ target, control: null, place: 'added' }]);
		});

		it('takes no drag of two fingers, and no drag that starts in the popup, as an outside press', () => {
			const a = overlay(tree);
			drag(element(), [[50], [70]], [[70], [90]]);
			drag(a.popup, [[50]], [[90]]);
			expect(a.outside).toEqual([]);
		});

		it('closes on the click, not on pointer down [root-37, root-38]', () => {
			const a = overlay(tree);
			element().dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
			expect(a.outside).toEqual([]);
		});

		it('a press that starts inside and ends outside is not outside [root-70]', () => {
			const a = overlay(tree);
			press(a.popup, element());
			expect(a.outside).toEqual([]);
		});

		it('a press in an overlay opened later is inside; one opened earlier is outside [root-74-75, root-76]', () => {
			const log: string[] = [];
			const first = overlay(tree, log, 'first');
			const later = overlay(tree, log, 'later');
			press(later.popup);
			expect(log).toEqual([]);
			press(first.popup);
			expect(log).toEqual(['later outside']);
		});

		it('a press outside a nested pair closes the inner one first [ngp-15]', () => {
			const log: string[] = [];
			overlay(tree, log, 'parent');
			overlay(tree, log, 'child');
			press(element());
			expect(log).toEqual(['child outside', 'parent outside']);
		});

		it('a press on the backdrop of the inner overlay does not reach the outer one', () => {
			const log: string[] = [];
			const none = () => undefined;
			const backdrop = element();
			overlay(tree, log, 'parent');
			tree.register({
				elements: () => [],
				backdrop: () => backdrop,
				opener: () => null,
				roots: () => [],
				origin: () => null,
				holdsFocus: () => false,
				kind: () => 'popup',
				takesOutsidePress: () => true,
				takesEscape: () => true,
				pressPolicy: () => brnDragPressPolicy('backdrop'),
				watchesCloseRequests: () => false,
				onOutsidePress: () => log.push('child outside'),
				onEscape: () => KEPT,
				onFocusOut: none,
			});
			overlay(tree, log, 'grandchild');
			press(backdrop);
			expect(log).toEqual(['grandchild outside', 'child outside']);
		});

		it('a keyboard click outside, with no pointer down, is outside [detached-13]', () => {
			const a = overlay(tree);
			element('button').dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 0 }));
			expect(a.outside).toHaveLength(1);
		});

		it('reports whether the press landed on something focusable [ngp-13]', () => {
			const a = overlay(tree);
			const button = element('button');
			press(button.appendChild(document.createElement('span')));
			press(element());
			expect(a.outside.map((p) => p.control)).toEqual([button, null]);
		});

		it('presses inside shadow content count by their real target [root-39, root-40, ngp-20]', () => {
			const host = element();
			const shadow = host.attachShadow({ mode: 'open' });
			const popup = document.createElement('div');
			const outsideButton = document.createElement('button');
			shadow.append(popup, outsideButton);
			const outside: BrnOutsidePress[] = [];
			tree.register({
				elements: () => [popup],
				opener: () => null,
				roots: () => [],
				origin: () => null,
				holdsFocus: () => false,
				kind: () => 'popup',
				takesOutsidePress: () => true,
				takesEscape: () => true,
				pressPolicy: () => brnDragPressPolicy('none'),
				watchesCloseRequests: () => false,
				onOutsidePress: (p) => outside.push(p),
				onEscape: () => KEPT,
				onFocusOut: () => undefined,
			});
			press(popup);
			expect(outside).toEqual([]);
			press(outsideButton);
			expect(outside).toHaveLength(1);
			expect(outside[0]).toMatchObject({ target: outsideButton, control: outsideButton });
		});
	});

	describe('the control an outside press landed on', () => {
		it('is the shadow host a press in its shadow content landed on, and focus stays put [ngp-20]', () => {
			const a = overlay(tree);
			const host = element();
			host.tabIndex = 0;
			const label = host.attachShadow({ mode: 'open' }).appendChild(document.createElement('span'));
			press(label);
			expect(a.outside.map((p) => p.control)).toEqual([host]);
			expect(document.activeElement).toBe(document.body);
		});

		it('is the shadow button a slotted label belongs to, not the outer host [ngp-21]', () => {
			const a = overlay(tree);
			const outer = element();
			outer.tabIndex = 0;
			const host = element('div', outer);
			const shadow = host.attachShadow({ mode: 'open' });
			shadow.innerHTML = '<button><slot></slot></button>';
			press(element('span', host));
			expect(a.outside.map((p) => p.control)).toEqual([shadow.querySelector('button')]);
		});
	});

	describe('Escape', () => {
		it('goes only to the overlay on top, then to the one below once it is gone', () => {
			const log: string[] = [];
			overlay(tree, log, 'first');
			const later = overlay(tree, log, 'later');
			escape();
			later.unregister();
			escape();
			expect(log).toEqual(['later escape', 'first escape']);
		});

		it('passes an overlay that does not take it, and goes to the next one below', () => {
			const log: string[] = [];
			overlay(tree, log, 'first');
			const second = overlay(tree, log, 'second');
			overlay(tree, log, 'inline', document.body, 'popup', null, false);
			escape();
			second.unregister();
			escape();
			expect(log).toEqual(['second escape', 'first escape']);
		});

		it('stays with an overlay that takes it and does not close', () => {
			const log: string[] = [];
			overlay(tree, log, 'first');
			overlay(tree, log, 'second').escapeOutcome = KEPT;
			expect(escape().defaultPrevented).toBe(false);
			expect(log).toEqual(['second escape']);
		});

		it('an IME Escape is ignored [conformance-2-3]', () => {
			const a = overlay(tree);
			escape(document.body, { isComposing: true });
			escape(document.body, { keyCode: 229 });
			expect(a.escapes).toBe(0);
		});

		it('Escape still works after a composition that never ended [conformance-1]', () => {
			const a = overlay(tree);
			document.body.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
			escape();
			expect(a.escapes).toBe(1);
		});

		it('a control inside can claim Escape, or decline it [ngp-6, ngp-7, ngp-8]', () => {
			const a = overlay(tree);
			const input = element('input', a.popup);
			let claim = true;
			tree.claimEscape({ element: input, handles: () => claim });
			escape(input);
			expect(a.escapes).toBe(0);
			claim = false;
			escape(input);
			expect(a.escapes).toBe(1);
		});

		it('marks the Escape handled only when it dismisses the overlay on top', () => {
			const a = overlay(tree);
			const input = element('input', a.popup);
			tree.claimEscape({ element: input, handles: () => true });
			a.escapeOutcome = DISMISSED;
			expect(escape(input).defaultPrevented).toBe(false);
			a.escapeOutcome = KEPT;
			expect(escape().defaultPrevented).toBe(false);
			a.escapeOutcome = DISMISSED;
			expect(escape().defaultPrevented).toBe(true);
			expect(a.escapes).toBe(2);
			a.unregister();
		});

		it('stops the Escape at the document only when the overlay on top asks for it', () => {
			const a = overlay(tree);
			const seen: string[] = [];
			const listener = () => seen.push('window');
			window.addEventListener('keydown', listener);
			try {
				a.escapeOutcome = { dismissed: true, propagation: 'stopped' };
				escape();
				a.escapeOutcome = { dismissed: false, propagation: 'stopped' };
				escape();
				a.escapeOutcome = { dismissed: true, propagation: 'allowed' };
				escape();
			} finally {
				window.removeEventListener('keydown', listener);
			}
			expect([a.escapes, seen]).toEqual([3, ['window']]);
			a.unregister();
		});

		it('ignores other keys and does nothing with no overlay open', () => {
			const a = overlay(tree);
			document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
			a.unregister();
			escape();
			expect(a.escapes).toBe(0);
		});
	});

	describe('listeners', () => {
		it('after the last overlay leaves, presses and keys reach nobody [ng-26]', () => {
			const a = overlay(tree);
			a.unregister();
			const b = overlay(tree);
			b.unregister();
			press(element());
			escape();
			expect([a.outside, b.outside, a.escapes, b.escapes]).toEqual([[], [], 0, 0]);
		});
	});

	describe('nesting', () => {
		it('a press in the parent popup closes the child and keeps the parent [root-72]', () => {
			const log: string[] = [];
			const parent = overlay(tree, log, 'parent');
			const child = overlay(tree, log, 'child');
			parent.popup.append(child.trigger);
			element('button', child.popup).focus();
			pressFocusing(element('button', parent.popup));
			expect(log).toEqual(['child focus-out', 'child outside']);
		});

		it('pressing the trigger of another popover is outside for the open one [ngp-45]', () => {
			const log: string[] = [];
			overlay(tree, log, 'a');
			const otherTrigger = element('button');
			otherTrigger.setAttribute('data-brn-click-trigger', '');
			pressFocusing(otherTrigger);
			expect(log).toEqual(['a outside']);
		});

		it('opening a nested popover from inside keeps the outer one: its trigger and popup count as inside [ngp-48, old-pop-5]', () => {
			const log: string[] = [];
			const outer = overlay(tree, log, 'outer');
			const nestedTrigger = element('button', outer.popup);
			press(nestedTrigger);
			const nested = overlay(tree, log, 'nested');
			outer.popup.append(nested.trigger);
			press(element('button', nested.popup));
			press(nested.trigger);
			expect(log).toEqual([]);
		});

		it('after the nested one closes, the outer one gets Escape and outside presses again [ngp-49]', () => {
			const log: string[] = [];
			const outer = overlay(tree, log, 'outer');
			const nested = overlay(tree, log, 'nested');
			outer.popup.append(nested.trigger);
			escape();
			nested.unregister();
			escape();
			press(element());
			expect(log).toEqual(['nested escape', 'outer escape', 'outer outside']);
		});

		it('an overlay that leaves and registers again gets presses and Escape again [root-8]', () => {
			const log: string[] = [];
			const first = overlay(tree, log, 'first');
			escape();
			first.unregister();
			press(element());
			const again = overlay(tree, log, 'again');
			press(element());
			escape();
			again.unregister();
			expect(log).toEqual(['first escape', 'again outside', 'again escape']);
		});
	});

	describe('swapped content', () => {
		it('reads the current popup on every press, so an outside press still closes after a swap [ngp-43]', () => {
			const outside: string[] = [];
			const popups = [element()];
			const none = () => undefined;
			tree.register({
				elements: () => popups.slice(-1),
				popup: () => popups.at(-1) ?? null,
				opener: () => null,
				roots: () => [],
				origin: () => null,
				holdsFocus: () => false,
				kind: () => 'popup',
				takesOutsidePress: () => true,
				takesEscape: () => true,
				pressPolicy: () => brnDragPressPolicy('none'),
				watchesCloseRequests: () => false,
				onOutsidePress: () => outside.push('outside'),
				onEscape: () => KEPT,
				onFocusOut: none,
			});
			popups.push(element());
			press(element('button', popups[1]));
			expect(outside).toEqual([]);
			press(element());
			expect(outside).toEqual(['outside']);
		});
	});

	describe('the way back to an opener', () => {
		it('records each opener when it registers, and leads past removed ones to the outermost trigger [ngp-16]', () => {
			const outer = overlay(tree);
			const nested = overlay(tree, [], 'nested', outer.popup);
			expect(tree.returnTarget(nested.origin)).toBe(nested.trigger);
			nested.trigger.remove();
			expect(tree.returnTarget(nested.origin)).toBe(outer.trigger);
			outer.unregister();
			nested.unregister();
			expect(tree.returnTarget(nested.origin)).toBe(outer.trigger);
			outer.trigger.remove();
			expect(tree.returnTarget(nested.origin)).toBeNull();
		});

		it('links no parent when the opener sits outside every popup', () => {
			const first = overlay(tree);
			const second = overlay(tree);
			second.trigger.remove();
			expect(tree.returnTarget(first.origin)).toBe(first.trigger);
			expect(tree.returnTarget(second.origin)).toBeNull();
		});

		it('gives an element in an open popup that popup as the way back, past the element once it is gone', () => {
			const menu = overlay(tree);
			const item = element('button', menu.popup);
			const origin = tree.originOf(item);
			expect(tree.returnTarget(origin)).toBe(item);
			item.remove();
			expect(tree.returnTarget(origin)).toBe(menu.trigger);
		});

		it('still leads from an element in a popup that left the tree to that popup opener', () => {
			const menu = overlay(tree);
			const item = element('button', menu.popup);
			menu.unregister();
			const origin = tree.originOf(item);
			menu.popup.remove();
			expect(tree.returnTarget(origin)).toBe(menu.trigger);
		});

		it('leads the lifetime of an opener in a popup to the trigger outside every popup, also once they left', () => {
			const menu = overlay(tree);
			const submenu = overlay(tree, [], 'submenu', menu.popup);
			const item = element('button', submenu.popup);
			expect(tree.lifetimeAnchor(tree.originOf(item))).toBe(menu.trigger);
			submenu.unregister();
			menu.unregister();
			expect(tree.lifetimeAnchor(tree.originOf(item))).toBe(menu.trigger);
		});

		it('stops the lifetime of an opener at the dialog it sits in', () => {
			const menu = overlay(tree);
			const dialog = overlay(tree, [], 'dialog', menu.popup, 'dialog');
			const button = element('button', dialog.popup);
			expect(tree.lifetimeAnchor(tree.originOf(button))).toBe(button);
			expect(tree.lifetimeAnchor(dialog.origin)).toBe(menu.trigger);
			expect(tree.lifetimeAnchor(null)).toBeNull();
		});

		it('links no parent for an element outside every popup, open or gone', () => {
			const menu = overlay(tree);
			menu.unregister();
			const origin = tree.originOf(element());
			expect(origin.parent).toBeNull();
			expect(tree.originOf(null).parent).toBeNull();
		});

		it('keeps the parent it recorded, even if the opener is moved into a popup later', () => {
			const outer = overlay(tree);
			const nested = overlay(tree);
			outer.popup.append(nested.trigger);
			nested.trigger.remove();
			expect(tree.returnTarget(nested.origin)).toBeNull();
		});
	});

	describe('held focus', () => {
		function holding(holds: boolean): { popup: HTMLElement; leave: () => void } {
			const popup = element();
			const none = () => undefined;
			const { leave } = tree.register({
				elements: () => [popup],
				popup: () => popup,
				opener: () => null,
				roots: () => [],
				origin: () => null,
				holdsFocus: () => holds,
				kind: () => 'popup',
				takesOutsidePress: () => true,
				takesEscape: () => true,
				pressPolicy: () => brnDragPressPolicy('none'),
				watchesCloseRequests: () => false,
				onOutsidePress: none,
				onEscape: () => KEPT,
				onFocusOut: none,
			});
			return { popup, leave };
		}

		it('remembers the last element focused in an open overlay that holds focus, after focus leaves it', () => {
			const modal = holding(true);
			const field = element('input', modal.popup);
			field.focus();
			field.blur();
			expect(document.activeElement).toBe(document.body);
			expect(tree.heldFocus()).toBe(field);
			modal.leave();
			expect(tree.heldFocus()).toBeNull();
		});

		it('remembers nothing for an overlay that does not hold focus', () => {
			const nonModal = holding(false);
			element('input', nonModal.popup).focus();
			expect(tree.heldFocus()).toBeNull();
			nonModal.leave();
		});

		it('forgets an element that is no longer in the document', () => {
			const modal = holding(true);
			const field = element('input', modal.popup);
			field.focus();
			field.remove();
			expect(tree.heldFocus()).toBeNull();
			modal.leave();
		});
	});

	describe('branches', () => {
		it('a node inside an overlay opened from within a popup counts as within that popup, at any depth', () => {
			const menu = overlay(tree);
			const submenu = overlay(tree);
			menu.popup.append(submenu.trigger);
			const third = overlay(tree);
			submenu.popup.append(third.trigger);
			const leaf = element('span', third.popup);
			expect(tree.within(menu.popup, leaf)).toBe(true);
			expect(tree.within(submenu.popup, leaf)).toBe(true);
			expect(tree.within(third.popup, element('span', menu.popup))).toBe(false);
		});

		it('the backdrop of an overlay opened from within a popup counts as within that popup, and only while it is open', () => {
			const outer = overlay(tree);
			const backdrop = element();
			const nested = overlay(tree, [], 'nested', outer.popup, 'popup', backdrop);
			const unrelated = element();
			overlay(tree, [], 'unrelated', document.body, 'popup', unrelated);
			expect(tree.within(outer.popup, backdrop)).toBe(true);
			expect(tree.within(outer.popup, unrelated)).toBe(false);
			expect(tree.within(nested.popup, backdrop)).toBe(false);
			nested.unregister();
			expect(tree.within(outer.popup, backdrop)).toBe(false);
		});

		it('an overlay opened later from elsewhere on the page is not within the popup', () => {
			const first = overlay(tree);
			const unrelated = overlay(tree);
			expect(tree.within(first.popup, element('span', unrelated.popup))).toBe(false);
			expect(tree.within(first.popup, element('span', first.popup))).toBe(true);
		});

		it('a branch ends where an overlay has left the tree', () => {
			const menu = overlay(tree);
			const submenu = overlay(tree);
			menu.popup.append(submenu.trigger);
			const leaf = element('span', submenu.popup);
			submenu.unregister();
			expect(tree.within(menu.popup, leaf)).toBe(false);
		});
	});
});
