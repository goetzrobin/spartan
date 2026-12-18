import { Directive } from '@angular/core';
import { injectBrnPopover } from '@spartan-ng/brain/popover-next';
import { BrnTooltip } from '@spartan-ng/brain/tooltip-next';
import { provideHlmTooltipConfigLayer } from './hlm-tooltip.token';

@Directive({
	selector: '[hlmTooltip]',
	exportAs: 'hlmTooltip',
	providers: [provideHlmTooltipConfigLayer()],
	hostDirectives: [
		{
			directive: BrnTooltip,
			inputs: ['disabled', 'disableHoverablePopup', 'trackCursorAxis'],
		},
	],
})
export class HlmTooltip {
	public readonly tooltip = injectBrnPopover();
}
