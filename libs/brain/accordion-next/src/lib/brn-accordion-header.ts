import { Directive } from '@angular/core';
import { injectBrnAccordionItem } from './brn-accordion-token';

@Directive({
	selector: '[brnAccordionHeader]',
	exportAs: 'brnAccordionHeader',
	host: {
		'[attr.data-state]': '_item.state()',
		'[attr.data-open]': '_item.isOpen() ? "" : null',
		'[attr.data-closed]': '_item.isOpen() ? null : ""',
		'[attr.data-disabled]': '_item.isDisabled() ? "" : null',
		'[attr.data-orientation]': '_item.accordion.orientation()',
		'[attr.data-index]': '_item.index()',
	},
})
export class BrnAccordionHeader {
	protected readonly _item = injectBrnAccordionItem();
}
