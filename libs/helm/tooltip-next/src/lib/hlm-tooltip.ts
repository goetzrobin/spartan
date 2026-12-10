import { Directive } from '@angular/core';
import { injectBrnPopover } from '@spartan-ng/brain/popover-next';
import { BrnTooltip } from '@spartan-ng/brain/tooltip-next';

@Directive({
	selector: '[hlmTooltip]',
	exportAs: 'hlmTooltip',
	hostDirectives: [
		{
			directive: BrnTooltip,
			inputs: ['disabled', 'disableHoverablePopup', 'trackCursorAxis'],
		},
	],
})
export class HlmTooltip {
	public readonly tooltip = injectBrnPopover({ sideOffset: () => 4 }, { name: 'HlmTooltip' });
}
