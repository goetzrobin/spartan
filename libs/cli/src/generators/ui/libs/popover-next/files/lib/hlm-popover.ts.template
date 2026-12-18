import { Directive } from '@angular/core';
import { BrnPopover, injectBrnPopover, provideBrnPopoverInstantRule } from '@spartan-ng/brain/popover-next';
import { provideHlmPopoverConfigLayer } from './hlm-popover.token';

@Directive({
	selector: '[hlmPopover],hlm-popover',
	exportAs: 'hlmPopover',
	providers: [provideBrnPopoverInstantRule('press-popup'), provideHlmPopoverConfigLayer()],
	hostDirectives: [
		{
			directive: BrnPopover,
			inputs: [
				'open',
				'defaultOpen',
				'side',
				'align',
				'sideOffset',
				'alignOffset',
				'collisionPadding',
				'sideCollision',
				'alignCollision',
				'fallbackAxisSide',
				'arrowPadding',
				'trackPosition',
				'modal',
				'keepMounted',
				'scrollBehavior',
				'handle',
				'triggerId',
				'defaultTriggerId',
				'anchor',
				'disableAnchorTracking',
				'triggerRenamed',
				'triggerRemoved',
				'finalFocus',
			],
			outputs: ['openChange', 'openChangeDetails', 'openChangeComplete'],
		},
	],
})
export class HlmPopover {
	public readonly popover = injectBrnPopover();
}
