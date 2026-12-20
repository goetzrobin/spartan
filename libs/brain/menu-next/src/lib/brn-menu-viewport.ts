import { Directive } from '@angular/core';
import { BrnPopoverViewport, BrnPopoverViewportContent } from '@spartan-ng/brain/popover-next';

@Directive({
	selector: '[brnMenuViewport]',
	exportAs: 'brnMenuViewport',
	hostDirectives: [BrnPopoverViewport],
})
export class BrnMenuViewport {}

@Directive({
	selector: '[brnMenuViewportContent]',
	hostDirectives: [BrnPopoverViewportContent],
})
export class BrnMenuViewportContent {}
