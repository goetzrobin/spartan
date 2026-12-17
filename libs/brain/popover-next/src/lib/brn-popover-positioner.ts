import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, computed, inject } from '@angular/core';
import { injectBrnPopoverParent } from './brn-popover-parent';
import { brnPopoverPositionerInstant } from './model/brn-popover-derived';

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
		'[attr.data-instant]': '_instant()',
		'[style.display]': '_shown() ? "grid" : null',
		'[style.pointer-events]': '_popover.isOpen() ? null : "none"',
		'[style.transition]': '_popover.startingStyle() ? "none" : null',
	},
	template: '',
})
export class BrnPopoverPositioner {
	protected readonly _popover = injectBrnPopoverParent('positioner');
	protected readonly _instant = computed(() =>
		brnPopoverPositionerInstant(this._popover.behavior.positionerInstant(), this._popover.parts.popupInstant()),
	);
	protected readonly _shown = computed(() => this._popover.isOpen() || this._popover.endingStyle());

	constructor() {
		const element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
		inject(DestroyRef).onDestroy(this._popover.parts.registerPositioner(element));
	}
}
