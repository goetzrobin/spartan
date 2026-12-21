import { type DestroyRef, isDevMode } from '@angular/core';
import { brnPx } from '@spartan-ng/brain/core';
import type {
	BrnCollapsibleInlineStyle,
	BrnCollapsibleMeasurement,
	BrnCollapsibleMeasurePurpose,
	BrnCollapsibleMotion,
	BrnCollapsibleSize,
} from './model/brn-collapsible-model';

const ALIGNMENT_PROPERTIES = ['justify-content', 'align-items', 'align-content', 'justify-items'] as const;
const STARTING_STYLE = 'data-starting-style';
const INSTANT = '0s';
const MIXED_MOTION =
	'BrnCollapsiblePanel: CSS transitions and CSS animations both detected on a collapsible panel. ' +
	'The panel follows only its transitions, so the animation is cut off. ' +
	'Fix: keep either the `transition` or the `animation` of the panel, not both.';
export const BRN_COLLAPSIBLE_SECOND_PANEL =
	'BrnCollapsible: a second panel was ignored. A collapsible has one panel, and the first element stays. ' +
	'Fix: remove the second `brnCollapsiblePanel` from the collapsible.';
export const BRN_COLLAPSIBLE_KEPT_MOUNTED =
	'BrnCollapsiblePresence: unmounting the closed panel is ignored. ' +
	'Its panel sets hiddenUntilFound, which keeps it in the DOM so the browser can find its text. ' +
	'Fix: remove `hiddenUntilFound` from the panel to unmount it while closed.';

function lasts(durations: string): boolean {
	return durations.split(',').some((duration) => Number.parseFloat(duration) > 0);
}

function animates(names: string): boolean {
	return names.split(',').some((name) => name.trim() !== '' && name.trim() !== 'none');
}

export function brnCollapsibleMotionOf(element: HTMLElement): BrnCollapsibleMotion {
	const styles = getComputedStyle(element);
	const animated = animates(styles.animationName) && lasts(styles.animationDuration);
	if (!lasts(styles.transitionDuration)) return animated ? 'animation' : 'none';
	if (animated && isDevMode()) console.warn(MIXED_MOTION);
	return 'transition';
}

function replaced(element: HTMLElement, property: string, value: string, priority: string): BrnCollapsibleInlineStyle {
	const previous = {
		property,
		value: element.style.getPropertyValue(property),
		priority: element.style.getPropertyPriority(property),
	};
	element.style.setProperty(property, value, priority);
	return previous;
}

export function brnRestoreCollapsibleStyles(element: HTMLElement, styles: readonly BrnCollapsibleInlineStyle[]): void {
	for (const style of styles) element.style.setProperty(style.property, style.value, style.priority);
}

function sizeOf(element: HTMLElement): BrnCollapsibleSize {
	return { width: brnPx(element.scrollWidth), height: brnPx(element.scrollHeight) };
}

export function brnMeasureCollapsiblePanel(
	element: HTMLElement,
	purpose: BrnCollapsibleMeasurePurpose,
): BrnCollapsibleMeasurement {
	const motion = brnCollapsibleMotionOf(element);
	const opening = purpose !== 'closing';
	const held =
		opening && motion === 'transition'
			? ALIGNMENT_PROPERTIES.map((property) => replaced(element, property, 'initial', 'important'))
			: [];
	const size = sizeOf(element);
	if (purpose !== 'revealing' || motion === 'none') return { motion, size, held, override: null };
	const duration = motion === 'transition' ? 'transition-duration' : 'animation-duration';
	return { motion, size, held, override: replaced(element, duration, INSTANT, '') };
}

export function brnMeasureCollapsibleNatural(element: HTMLElement): BrnCollapsibleSize | null {
	if (element.getClientRects().length === 0) return null;
	const height = replaced(element, 'height', 'auto', '');
	const size = sizeOf(element);
	brnRestoreCollapsibleStyles(element, [height]);
	return size;
}

export function brnSuppressCollapsibleAnimation(element: HTMLElement): BrnCollapsibleInlineStyle {
	return replaced(element, 'animation-name', 'none', '');
}

export function brnFlushCollapsibleStyle(element: HTMLElement): void {
	getComputedStyle(element).getPropertyValue('height');
}

export function brnRevealCollapsiblePanel(element: HTMLElement): void {
	element.removeAttribute(STARTING_STYLE);
}

export function brnRehideCollapsiblePanel(element: HTMLElement, startingStyle: boolean): void {
	if (startingStyle) element.setAttribute(STARTING_STYLE, '');
	element.setAttribute('hidden', 'until-found');
}

export function brnObserveCollapsiblePanel(element: HTMLElement, destroyRef: DestroyRef, changed: () => void): void {
	if (typeof ResizeObserver === 'undefined' || typeof MutationObserver === 'undefined') return;
	const sizes = new ResizeObserver(changed);
	const watch = (): void => {
		sizes.observe(element);
		for (const child of Array.from(element.children)) sizes.observe(child);
	};
	const nodes = new MutationObserver(() => {
		watch();
		changed();
	});
	watch();
	nodes.observe(element, { childList: true, subtree: true, characterData: true });
	destroyRef.onDestroy(() => {
		sizes.disconnect();
		nodes.disconnect();
	});
}
