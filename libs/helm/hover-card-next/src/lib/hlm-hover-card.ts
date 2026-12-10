import { Directive } from '@angular/core';
import { BrnHoverCard } from '@spartan-ng/brain/hover-card-next';
import { injectBrnPopover } from '@spartan-ng/brain/popover-next';

@Directive({
	selector: '[hlmHoverCard]',
	exportAs: 'hlmHoverCard',
	hostDirectives: [BrnHoverCard],
})
export class HlmHoverCard {
	public readonly hoverCard = injectBrnPopover({ sideOffset: () => 4, alignOffset: () => 4 }, { name: 'HlmHoverCard' });
}
