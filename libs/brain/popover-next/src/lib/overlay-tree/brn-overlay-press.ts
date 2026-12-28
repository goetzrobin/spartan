import { type BrnPx, brnPx } from '@spartan-ng/brain/core';
import type { BrnOverlayPressEvent } from '../model/brn-overlay-press';
import {
	type BrnOverlayPressInput,
	type BrnOverlayPressMoment,
	brnPressCloses,
} from '../model/brn-overlay-press-policy';
import type { BrnOverlayTouchStart } from '../model/brn-overlay-touch';
import type { BrnPressedControl } from '../model/brn-popover-focus-model';
import type { BrnOutsideTarget } from '../model/brn-popover-outside-press';
import type { BrnOutsidePress, BrnOverlayRegistration } from './brn-overlay-registration';
import { brnPressSpot } from './brn-overlay-scrollbar';

const FOCUSABLE =
	'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"]), [contenteditable="true"]';

export function brnPathElements(event: Event): Element[] {
	return event.composedPath().filter((node): node is Element => node instanceof Element);
}

function pressedControl(path: readonly Element[]): HTMLElement | null {
	const control = path.find((node) => node.matches(FOCUSABLE));
	return control instanceof HTMLElement ? control : null;
}

export function brnPressedControlOn(path: readonly Element[]): BrnPressedControl {
	const control = pressedControl(path);
	return control === null ? { kind: 'none' } : { kind: 'control', element: control };
}

export function brnOutsidePressed(press: BrnOutsidePress): BrnPressedControl {
	return press.control === null ? { kind: 'none' } : { kind: 'control', element: press.control };
}

function pressReachesDialog(overlay: BrnOverlayRegistration, target: EventTarget | null): boolean {
	const backdrop = overlay.backdrop?.() ?? null;
	if (overlay.kind() !== 'dialog' || backdrop === null || target === backdrop) return true;
	const popup = overlay.popup?.() ?? null;
	return target instanceof Node && popup !== null && target.contains(popup);
}

export function brnOverlayContains(overlay: BrnOverlayRegistration, path: readonly Element[]): boolean {
	const elements = overlay.elements();
	return path.some((node) => elements.includes(node));
}

function takesPressAsInside(overlay: BrnOverlayRegistration, path: readonly Element[]): boolean {
	const pressOnly = overlay.pressOnly();
	return brnOverlayContains(overlay, path) || path.some((node) => pressOnly.includes(node));
}

export function brnClickPress(path: readonly Element[]): BrnOutsidePress {
	return { target: path[0] ?? null, control: pressedControl(path), place: 'page' };
}

function topNode(target: Node, body: HTMLElement): Node | null {
	for (let node: Node | null = target; node !== null;) {
		const parent: Node | null = node instanceof ShadowRoot ? node.host : node.parentNode;
		if (parent === body) return node;
		node = parent;
	}
	return null;
}

export function brnOutsidePlace(
	target: EventTarget | null,
	present: readonly Node[] | null,
	backdrops: readonly (Element | null)[],
): BrnOutsideTarget {
	const body = target instanceof Node ? target.ownerDocument?.body : undefined;
	if (!(target instanceof Node) || present === null || body === undefined) return 'page';
	const top = topNode(target, body);
	if (top === null || present.includes(top)) return 'page';
	return backdrops.some((backdrop) => backdrop !== null && top.contains(backdrop)) ? 'page' : 'added';
}

export interface BrnClickedPlace {
	readonly press: BrnOutsidePress;
	readonly hit: EventTarget | null;
	readonly path: readonly Element[];
	readonly start: readonly Element[] | null;
}

export function brnClickedOutside(
	overlays: readonly BrnOverlayRegistration[],
	{ press, hit, path, start }: BrnClickedPlace,
	sawPress: (overlay: BrnOverlayRegistration) => boolean,
): BrnOverlayRegistration[] {
	const owner = overlays.findIndex((overlay) => press.target !== null && overlay.backdrop?.() === press.target);
	return overlays.filter((overlay, index) => {
		if (index < owner || !sawPress(overlay)) return false;
		if (!pressReachesDialog(overlay, hit)) return false;
		const family = overlays.slice(index);
		const inFamily = (nodes: readonly Element[]) => family.some((member) => takesPressAsInside(member, nodes));
		return !inFamily(path) && !(start && inFamily(start));
	});
}

export function brnTakesPress(
	overlay: BrnOverlayRegistration,
	input: BrnOverlayPressInput,
	moment: BrnOverlayPressMoment,
): boolean {
	if (!overlay.takesOutsidePress()) return false;
	const policy = overlay.pressPolicy();
	return policy !== null && brnPressCloses(policy, input, moment);
}

export function brnReachedBy(
	overlays: readonly BrnOverlayRegistration[],
	event: MouseEvent,
	input: BrnOverlayPressInput,
	moment: BrnOverlayPressMoment,
): readonly BrnOverlayRegistration[] {
	const path = brnPathElements(event);
	const place = { press: brnClickPress(path), hit: event.composedPath()[0] ?? null, path, start: null };
	return brnClickedOutside(overlays, place, () => true).filter((overlay) => brnTakesPress(overlay, input, moment));
}

export function brnTouchStart(event: TouchEvent): { fingers: number; x: BrnPx; y: BrnPx; path: Element[] } {
	const [touch] = Array.from(event.touches);
	return {
		fingers: event.touches.length,
		x: brnPx(touch?.clientX ?? 0),
		y: brnPx(touch?.clientY ?? 0),
		path: brnPathElements(event),
	};
}

export function brnDraggedOutside(
	overlays: readonly BrnOverlayRegistration[],
	{ path, open }: BrnOverlayTouchStart<Element, BrnOverlayRegistration>,
): BrnOverlayRegistration[] {
	const place = { press: brnClickPress(path), hit: path[0] ?? null, path, start: null };
	return brnClickedOutside(overlays, place, (overlay) => open.includes(overlay));
}

export function brnPressedInside(
	overlays: readonly BrnOverlayRegistration[],
	path: readonly Element[],
): BrnOverlayRegistration[] {
	const [target] = path;
	return overlays.filter((overlay) => target !== undefined && overlay.popup?.()?.contains(target) === true);
}

export function brnReleasedWithin(
	overlays: readonly BrnOverlayRegistration[],
	path: readonly Element[],
): BrnOverlayRegistration[] {
	return overlays.filter((_overlay, index) => overlays.slice(index).some((member) => takesPressAsInside(member, path)));
}

export function brnPointerDown(
	overlays: readonly BrnOverlayRegistration[],
	event: PointerEvent,
): BrnOverlayPressEvent<Element, BrnOverlayRegistration, Event> {
	const path = brnPathElements(event);
	const input = event.pointerType === 'touch' ? 'touch' : 'mouse';
	return {
		type: 'pointer-down',
		path,
		button: event.button === 0 ? 'primary' : 'other',
		open: overlays,
		inside: brnPressedInside(overlays, path),
		press: event,
		input,
		sloppy: brnReachedBy(overlays, event, input, 'press'),
		on: brnPressSpot(event),
	};
}
