import type { BrnOrientation } from './model/brn-resizable-model';
import {
	BRN_GROUP_STYLE_ADVICE,
	BRN_GROUP_STYLE_PROPERTIES,
	BRN_PANEL_STYLE_ADVICE,
	BRN_PANEL_STYLE_PROPERTIES,
	type BrnComputedStyle,
	brnGroupStyleViolations,
	brnPanelStyleViolations,
	type BrnStyleViolation,
	brnStyleWarning,
} from './model/brn-resizable-style-check';

function computedStyleOf(document: Document, element: HTMLElement, properties: readonly string[]): BrnComputedStyle {
	const style = document.defaultView?.getComputedStyle(element);
	return Object.fromEntries(properties.map((property) => [property, style?.getPropertyValue(property) ?? '']));
}

function labelOf(element: HTMLElement): string {
	const tag = element.tagName.toLowerCase();
	return element.id === '' ? `<${tag}>` : `<${tag} id="${element.id}">`;
}

function warn(owner: string, element: HTMLElement, violations: readonly BrnStyleViolation[], advice: string): void {
	if (violations.length > 0) console.warn(brnStyleWarning(owner, labelOf(element), violations, advice));
}

export function brnWarnGroupStyle(document: Document, element: HTMLElement, orientation: BrnOrientation): void {
	const style = computedStyleOf(document, element, BRN_GROUP_STYLE_PROPERTIES);
	warn('BrnResizableGroup', element, brnGroupStyleViolations(style, orientation), BRN_GROUP_STYLE_ADVICE);
}

export function brnWarnPanelStyle(
	document: Document,
	element: HTMLElement,
	orientation: BrnOrientation,
	size: number,
): void {
	const style = computedStyleOf(document, element, BRN_PANEL_STYLE_PROPERTIES);
	warn('BrnResizablePanel', element, brnPanelStyleViolations(style, orientation, size), BRN_PANEL_STYLE_ADVICE);
}
