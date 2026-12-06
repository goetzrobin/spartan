import { Directive, ElementRef, type OnDestroy, inject } from '@angular/core';
import { injectBrnPopoverParent } from './brn-popover-parent';

@Directive({
	selector: '[brnPopoverArrow]',
	exportAs: 'brnPopoverArrow',
	host: { 'aria-hidden': 'true' },
})
export class BrnPopoverArrow implements OnDestroy {
	private readonly _unregister = injectBrnPopoverParent('brnPopoverArrow').parts.registerArrow(
		inject<ElementRef<HTMLElement>>(ElementRef).nativeElement,
	);

	ngOnDestroy(): void {
		this._unregister();
	}
}
