import { DestroyRef, Directive, ElementRef, inject } from '@angular/core';
import { BrnComboboxAnchorRegistry } from './brn-combobox-anchor-registry';
import { BRN_COMBOBOX_IN_POPUP } from './brn-combobox-input';

@Directive({
	selector: '[brnComboboxAnchor]',
	exportAs: 'brnComboboxAnchor',
})
export class BrnComboboxAnchor {
	public readonly element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

	constructor() {
		if (inject(BRN_COMBOBOX_IN_POPUP, { optional: true }) !== null) return;
		inject(DestroyRef).onDestroy(inject(BrnComboboxAnchorRegistry).register(this.element, 'anchor'));
	}
}
