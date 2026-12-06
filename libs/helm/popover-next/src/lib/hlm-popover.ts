import { Directive } from '@angular/core';
import { BrnPopover, injectBrnPopover } from '@spartan-ng/brain/popover-next';
import { injectHlmPopoverConfig } from './hlm-popover.token';

@Directive({
	selector: '[hlmPopover],hlm-popover',
	exportAs: 'hlmPopover',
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
				'modal',
				'keepMounted',
				'scrollBehavior',
				'handle',
				'triggerId',
				'defaultTriggerId',
				'anchor',
				'triggerRenamed',
				'finalFocus',
			],
			outputs: ['openChange', 'openChangeDetails', 'openChangeComplete'],
		},
	],
	host: { 'data-slot': 'popover' },
})
export class HlmPopover {
	private readonly _config = injectHlmPopoverConfig();
	public readonly popover = injectBrnPopover({ sideOffset: () => this._config.sideOffset }, { name: 'HlmPopover' });
}
