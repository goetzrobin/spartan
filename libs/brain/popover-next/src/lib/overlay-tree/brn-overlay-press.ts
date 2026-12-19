import type { BrnPressedControl } from '../model/brn-popover-focus-model';
import type { BrnOutsidePlace, BrnOutsidePress, BrnOverlayRegistration } from './brn-overlay-registration';

const FOCUSABLE =
	'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"]), [contenteditable="true"]';
const TOUCH_DRAG_DISMISS_PX = 10;

export interface BrnTouchStart {
	readonly x: number;
	readonly y: number;
	readonly path: readonly Element[];
	readonly open: readonly BrnOverlayRegistration[];
}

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
): BrnOutsidePlace {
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
		const inFamily = (nodes: readonly Element[]) => family.some((member) => brnOverlayContains(member, nodes));
		return !inFamily(path) && !(start && inFamily(start));
	});
}

export function brnTouchStart(event: TouchEvent, open: readonly BrnOverlayRegistration[]): BrnTouchStart | null {
	const [touch] = Array.from(event.touches);
	return event.touches.length === 1 && touch !== undefined
		? { x: touch.clientX, y: touch.clientY, path: brnPathElements(event), open }
		: null;
}

export function brnTouchDragged(start: BrnTouchStart, touch: Touch): boolean {
	return Math.hypot(touch.clientX - start.x, touch.clientY - start.y) > TOUCH_DRAG_DISMISS_PX;
}

export function brnDraggedOutside(
	overlays: readonly BrnOverlayRegistration[],
	start: BrnTouchStart,
): BrnOverlayRegistration[] {
	return overlays.filter((overlay, index) => {
		if (!start.open.includes(overlay) || (overlay.backdrop?.() ?? null) !== null) return false;
		const family = overlays.slice(index);
		return !family.some((member) => brnOverlayContains(member, start.path));
	});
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
	return overlays.filter((_overlay, index) => overlays.slice(index).some((member) => brnOverlayContains(member, path)));
}
