import { Directive } from '@angular/core';
import { provideBrnPopoverInstantRule } from './brn-popover-instant-rule';

@Directive({
	selector: '[brnPopover],brn-popover',
	providers: [provideBrnPopoverInstantRule('press-popup')],
})
export class BrnPopoverRoot {}
