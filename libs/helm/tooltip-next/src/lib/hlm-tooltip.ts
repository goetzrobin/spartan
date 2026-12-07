import { Directive } from '@angular/core';
import { injectBrnPopover } from '@spartan-ng/brain/popover-next';
import { BrnTooltip } from '@spartan-ng/brain/tooltip-next';

@Directive({
	selector: '[hlmTooltip]',
	exportAs: 'hlmTooltip',
	hostDirectives: [
		{
			directive: BrnTooltip,
			inputs: ['disabled', 'disableHoverablePopup'],
			outputs: ['openChange', 'openChangeDetails', 'openChangeComplete'],
		},
	],
})
export class HlmTooltip {
	public readonly tooltip = injectBrnPopover({ sideOffset: () => 4 }, { name: 'HlmTooltip' });
}
