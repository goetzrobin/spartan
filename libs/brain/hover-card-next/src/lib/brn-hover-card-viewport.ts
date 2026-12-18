import { Directive } from '@angular/core';
import { BrnPopoverViewport, BrnPopoverViewportContent } from '@spartan-ng/brain/popover-next';

@Directive({
	selector: '[brnHoverCardViewport]',
	exportAs: 'brnHoverCardViewport',
	hostDirectives: [BrnPopoverViewport],
})
export class BrnHoverCardViewport {}

@Directive({ selector: '[brnHoverCardViewportContent]', hostDirectives: [BrnPopoverViewportContent] })
export class BrnHoverCardViewportContent {}
