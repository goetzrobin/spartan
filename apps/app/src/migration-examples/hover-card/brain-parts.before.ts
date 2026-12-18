import { ChangeDetectionStrategy, Component } from '@angular/core';
import { BrnHoverCard, BrnHoverCardContent, BrnHoverCardTrigger } from '@spartan-ng/brain/hover-card';

@Component({
	selector: 'spartan-hover-card-parts',
	imports: [BrnHoverCard, BrnHoverCardContent, BrnHoverCardTrigger],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnHoverCard>
			<button brnHoverCardTrigger align="right" sideOffset="8" showDelay="100" hideDelay="50">Profile</button>
			<div *brnHoverCardContent class="p-4">Details</div>
		</div>
	`,
})
export class HoverCardParts {}
