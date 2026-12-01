import { Directive, ElementRef, type OnDestroy, inject } from '@angular/core';
import { BrnPopover } from './brn-popover';

@Directive({
	selector: '[brnPopoverArrow]',
	exportAs: 'brnPopoverArrow',
	host: { 'aria-hidden': 'true' },
})
export class BrnPopoverArrow implements OnDestroy {
	private readonly _unregister = inject(BrnPopover).parts.registerArrow(
		inject<ElementRef<HTMLElement>>(ElementRef).nativeElement,
	);

	ngOnDestroy(): void {
		this._unregister();
	}
}
