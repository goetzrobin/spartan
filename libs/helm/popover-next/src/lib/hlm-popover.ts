import { Directive } from '@angular/core';
import { BrnPopover, injectBrnPopover, provideBrnPopoverInstantRule } from '@spartan-ng/brain/popover-next';
import { injectHlmPopoverConfig } from './hlm-popover.token';

@Directive({
	selector: '[hlmPopover]',
	exportAs: 'hlmPopover',
	providers: [provideBrnPopoverInstantRule('press-popup')],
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
	private readonly _config = injectHlmPopoverConfig();
	public readonly popover = injectBrnPopover({ sideOffset: () => this._config.sideOffset }, { name: 'HlmPopover' });
}
