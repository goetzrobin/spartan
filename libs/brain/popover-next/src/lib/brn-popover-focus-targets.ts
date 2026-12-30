import type { BrnInitialFocus } from './brn-popover-api';
import { brnTabbables } from './brn-popover-tabbables';
import type { BrnFocusable, BrnFocusRing, BrnPopupFocus } from './model/brn-popover-focus-model';
import type { BrnInputSource, BrnPopoverInput, BrnTriggerGesture } from './model/brn-popover-model';
import { brnByTouch } from './model/brn-popover-owner';

export interface BrnReturnFocusOptions extends FocusOptions {
	readonly focusVisible?: boolean;
}

export function returnFocusOptions(ring: BrnFocusRing): BrnReturnFocusOptions {
	switch (ring) {
		case 'shown': {
			return { preventScroll: true, focusVisible: true };
		}
		case 'browser': {
			return { preventScroll: true };
		}
	}
}

export function firstTabbable(target: HTMLElement): HTMLElement {
	if (target === target.ownerDocument.body) return target;
	const parent = target.parentElement;
	if (parent !== null && brnTabbables(parent).includes(target)) return target;
	return brnTabbables(target)[0] ?? target;
}

function gestureInput(gesture: BrnTriggerGesture): BrnPopoverInput {
	switch (gesture.kind) {
		case 'press': {
			return gesture.input;
		}
		case 'hover': {
			return gesture.via;
		}
	}
}

export function sourceInput(source: BrnInputSource | null): BrnPopoverInput | null {
	if (source === null) return null;
	switch (source.kind) {
		case 'trigger': {
			return gestureInput(source.gesture);
		}
		case 'area': {
			return source.input;
		}
		case 'tab': {
			return 'keyboard';
		}
	}
}

export function recoveredElement(content: HTMLElement, lastTabbable: BrnFocusable | null): HTMLElement {
	const inside = brnTabbables(content).filter((element) => element.checkVisibility({ visibilityProperty: true }));
	return inside.find((element) => element === lastTabbable) ?? inside.at(-1) ?? content;
}

export function popupElement(content: HTMLElement, target: BrnPopupFocus, source: BrnInputSource | null): HTMLElement {
	const inside = brnTabbables(content);
	switch (target) {
		case 'popup': {
			return content;
		}
		case 'popup-first': {
			return inside[0] ?? content;
		}
		case 'popup-last': {
			return inside.at(-1) ?? content;
		}
		case 'popup-initial': {
			if (brnByTouch(source)) return content;
			return content.querySelector<HTMLElement>('[autofocus]') ?? inside[0] ?? content;
		}
	}
}

export function askedInitialFocus(
	value: NonNullable<BrnInitialFocus>,
	source: BrnInputSource | null,
): HTMLElement | boolean {
	if (typeof value !== 'function') return value;
	const picked = value(sourceInput(source));
	if (picked === undefined) return false;
	return picked ?? true;
}
