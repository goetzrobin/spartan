import { Directive } from '@angular/core';
import { BrnHoverCard } from '@spartan-ng/brain/hover-card-next';
import { injectBrnPopover } from '@spartan-ng/brain/popover-next';
import { provideHlmHoverCardConfigLayer } from './hlm-hover-card.token';

@Directive({
	selector: '[hlmHoverCard]',
	exportAs: 'hlmHoverCard',
	providers: [provideHlmHoverCardConfigLayer()],
	hostDirectives: [BrnHoverCard],
})
export class HlmHoverCard {
	public readonly hoverCard = injectBrnPopover();
}
