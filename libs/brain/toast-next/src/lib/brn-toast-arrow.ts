import { DestroyRef, Directive, ElementRef, inject } from '@angular/core';
import { BrnToastPositioner } from './brn-toast-positioner';

const OUTSIDE_POSITIONER =
	'BrnToastArrow: it is not inside a toast positioner. ' +
	'The arrow reads its side and align from the nearest BrnToastPositioner. ' +
	'Fix: put the arrow inside an element with `brnToastPositioner`.';

@Directive({
	selector: '[brnToastArrow],brn-toast-arrow',
	exportAs: 'brnToastArrow',
	host: {
		'aria-hidden': 'true',
		'[attr.data-side]': '_positioner.resolvedSide()',
		'[attr.data-align]': '_positioner.resolvedAlign()',
	},
})
export class BrnToastArrow {
	protected readonly _positioner: BrnToastPositioner;

	constructor() {
		const positioner = inject(BrnToastPositioner, { optional: true });
		if (positioner === null) throw new Error(OUTSIDE_POSITIONER);
		this._positioner = positioner;
		const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
		positioner.arrowAttached(element);
		inject(DestroyRef).onDestroy(() => {
			positioner.arrowDetached(element);
		});
	}
}
