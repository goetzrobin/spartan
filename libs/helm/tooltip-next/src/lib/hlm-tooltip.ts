import { Directive, input } from '@angular/core';
import { injectBrnPopover } from '@spartan-ng/brain/popover-next';
import { BrnTooltip, brnRejectTooltipText } from '@spartan-ng/brain/tooltip-next';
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
	/** Exists only to reject the 1.x text. It takes no value. */
	public readonly hlmTooltip = input<'', ''>('', {
		transform: brnRejectTooltipText({ root: 'hlmTooltip', content: 'hlmTooltipContent' }),
	});
	public readonly tooltip = injectBrnPopover();
}
