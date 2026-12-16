import { ChangeDetectionStrategy, Component } from '@angular/core';
import {
	BrnHoverCard,
	BrnHoverCardPopup,
	BrnHoverCardPortal,
	BrnHoverCardTrigger,
} from '@spartan-ng/brain/hover-card-next';

@Component({
	selector: 'spartan-hover-card-parts',
	imports: [BrnHoverCard, BrnHoverCardPopup, BrnHoverCardPortal, BrnHoverCardTrigger],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnHoverCard side="right" sideOffset="8">
			<button brnHoverCardTrigger delay="100" closeDelay="50">Profile</button>
			<div brnHoverCardPopup *brnHoverCardPortal class="p-4">Details</div>
		</div>
	`,
})
export class HoverCardParts {}
