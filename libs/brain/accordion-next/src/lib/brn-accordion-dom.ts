import { isDevMode } from '@angular/core';
import type { BrnTextDirection } from '@spartan-ng/brain/core';

interface Part {
	readonly element: HTMLElement;
}

export const BRN_ACCORDION_ROOT_KEPT_MOUNTED =
	'BrnAccordion: keepMounted="false" is ignored while hiddenUntilFound is enabled. ' +
	'Panels stay mounted while closed so the browser can find their text. ' +
	'Fix: remove `keepMounted="false"`, or turn `hiddenUntilFound` off.';
export const BRN_ACCORDION_PANEL_KEPT_MOUNTED =
	'BrnAccordionPresence: keepMounted="false" is ignored while hiddenUntilFound is enabled on the content or the accordion. ' +
	'The panel stays mounted while closed so the browser can find its text. ' +
	'Fix: remove `keepMounted="false"`, or turn `hiddenUntilFound` off.';
export const BRN_ACCORDION_SECOND_PANEL =
	'BrnAccordionItem: a second content was ignored. An item has one content, and the first element stays its panel. ' +
	'Fix: remove the second `brnAccordionContent` from the item.';
export const BRN_ACCORDION_OPEN_ALL_SINGLE =
	'BrnAccordion: openAll() is only available with type="multiple". ' +
	'An accordion of type "single" keeps at most one item open. ' +
	'Fix: set `type="multiple"` on the accordion.';

function follows(first: Part, second: Part): number {
	return first.element.compareDocumentPosition(second.element) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
}

export function brnAccordionInDocumentOrder<Item extends Part>(items: readonly Item[]): readonly Item[] {
	return [...items].sort(follows);
}

export function brnWarnAccordion(message: string, ...elements: readonly HTMLElement[]): void {
	if (isDevMode()) console.warn(message, ...elements);
}

export function brnReportAccordion(message: string, ...elements: readonly HTMLElement[]): void {
	if (isDevMode()) console.error(message, ...elements);
}

export function brnAccordionModified(event: KeyboardEvent): boolean {
	return event.altKey || event.ctrlKey || event.metaKey || event.shiftKey;
}

export function brnAccordionTextDirectionOf(element: HTMLElement): BrnTextDirection {
	const view = element.ownerDocument.defaultView;
	if (view === null || typeof view.getComputedStyle !== 'function') return 'ltr';
	return view.getComputedStyle(element).direction === 'rtl' ? 'rtl' : 'ltr';
}
