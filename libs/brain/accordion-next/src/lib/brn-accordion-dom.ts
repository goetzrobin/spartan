import { isDevMode } from '@angular/core';

interface Part {
	readonly element: HTMLElement;
}

export const BRN_ACCORDION_ROOT_KEPT_MOUNTED =
	'BrnAccordion: keepMounted="false" is ignored while hiddenUntilFound is enabled, since panels must remain mounted while closed.';
export const BRN_ACCORDION_PANEL_KEPT_MOUNTED =
	'BrnAccordionPresence: keepMounted="false" is ignored while hiddenUntilFound is enabled on the content or the accordion, since the panel must remain mounted while closed.';
export const BRN_ACCORDION_SECOND_PANEL =
	'BrnAccordionItem: an item has one content. The first element stays its panel and the second is ignored:';
export const BRN_ACCORDION_OPEN_ALL_SINGLE = 'BrnAccordion: openAll() is only available with type="multiple".';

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
