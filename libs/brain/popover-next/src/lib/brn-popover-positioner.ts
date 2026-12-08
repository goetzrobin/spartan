import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, inject } from '@angular/core';
import { injectBrnPopoverParent } from './brn-popover-parent';

@Component({
	selector: 'brn-popover-positioner',
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		role: 'presentation',
		'data-brn-popover-positioner': '',
		'[class]': '_popover.parts.positionerClass()',
		style: 'position: fixed; left: 0; top: 0',
		'[attr.data-open]': '_popover.isOpen() ? "" : null',
		'[attr.data-closed]': '_popover.isOpen() ? null : ""',
		'[attr.data-instant]': '_popover.parts.popupInstant()',
		'[style.pointer-events]': '_popover.isOpen() ? null : "none"',
		'[style.transition]': '_popover.startingStyle() ? "none" : null',
	},
	template: '',
})
export class BrnPopoverPositioner {
	protected readonly _popover = injectBrnPopoverParent('positioner');

	constructor() {
		const element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
		inject(DestroyRef).onDestroy(this._popover.parts.registerPositioner(element));
	}
}
