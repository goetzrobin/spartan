import { brnComposedContains, brnPx } from '@spartan-ng/brain/core';
import type { BrnPxPoint } from '@spartan-ng/brain/core/pure';
import {
	brnDrawerActiveElement,
	brnDrawerClosest,
	brnDrawerEventTarget,
	brnDrawerIsHTMLElement,
	brnDrawerKeyboardField,
	brnDrawerKeyboardViewport,
} from './brn-drawer-keyboard-dom';
import type { BrnDrawerKeyboardTap } from './model/brn-drawer-keyboard-model';

const TAP_HIT_SLOP = 16;
const TAP_PROBES: readonly (readonly [number, number])[] = [
	[0, TAP_HIT_SLOP],
	[0, -TAP_HIT_SLOP],
	[TAP_HIT_SLOP, 0],
	[-TAP_HIT_SLOP, 0],
];
const INTERACTIVE =
	'button,a[href],[role="button"],select,[tabindex]:not([tabindex="-1"]),' +
	"input:not([type='hidden']):not([disabled]),[contenteditable]:not([contenteditable='false']),textarea:not([disabled])";

interface BrnDrawerTapTarget {
	readonly focus: HTMLElement;
	readonly click: HTMLElement;
}

type BrnDrawerPointLookup = BrnDrawerTapTarget | 'blocked' | null;

function brnDrawerElementAt(root: Node, x: number, y: number): Element | null {
	const lookup = root as Partial<Pick<Document, 'elementFromPoint'>>;
	return typeof lookup.elementFromPoint === 'function' ? lookup.elementFromPoint(x, y) : null;
}

function brnDrawerTapTarget(target: EventTarget | null): BrnDrawerTapTarget | null {
	if (!brnDrawerIsHTMLElement(target)) return null;
	const focus = brnDrawerKeyboardField(target);
	return focus === null ? null : { focus, click: target };
}

function brnDrawerTapTargetAt(root: Node, x: number, y: number): BrnDrawerPointLookup {
	const exact = brnDrawerElementAt(root, x, y);
	const exactTarget = brnDrawerTapTarget(exact);
	if (exactTarget !== null) return exactTarget;
	if (brnDrawerClosest(exact, INTERACTIVE) !== null || brnDrawerClosest(exact, 'label') !== null) return 'blocked';
	for (const [offsetX, offsetY] of TAP_PROBES) {
		const field = brnDrawerKeyboardField(brnDrawerElementAt(root, x + offsetX, y + offsetY));
		if (field !== null) return { focus: field, click: field };
	}
	return null;
}

export function brnDrawerKeyboardTap(event: TouchEvent, root: HTMLElement): BrnDrawerKeyboardTap<HTMLElement> {
	const touch = event.changedTouches.item(0) ?? event.touches.item(0);
	if (touch === null) return { kind: 'none' };
	const lookup = brnDrawerTapTargetAt(root.getRootNode(), touch.clientX, touch.clientY);
	if (lookup === 'blocked') return { kind: 'blocked' };
	const target = lookup ?? brnDrawerTapTarget(brnDrawerEventTarget(event));
	if (target === null) return { kind: 'none' };
	const view = target.focus.ownerDocument.defaultView;
	if (view === null) return { kind: 'none' };
	const point: BrnPxPoint = { x: brnPx(touch.clientX), y: brnPx(touch.clientY) };
	const visual = view.visualViewport;
	return {
		kind: 'field',
		focus: target.focus,
		click: target.click,
		contained: brnComposedContains(root, target.focus) && brnComposedContains(root, target.click),
		point,
		pinched: visual ? visual.scale !== 1 : false,
		focused: brnDrawerActiveElement(target.focus.ownerDocument) === target.focus,
		visualViewport: Boolean(visual),
		viewport: brnDrawerKeyboardViewport(view),
	};
}
