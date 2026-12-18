import { ChangeDetectionStrategy, Component } from '@angular/core';
import { BrnPopover, BrnPopoverPopup, BrnPopoverPortal, BrnPopoverTrigger } from '@spartan-ng/brain/popover-next';

@Component({
	selector: 'spartan-popover-parts',
	imports: [BrnPopover, BrnPopoverPopup, BrnPopoverPortal, BrnPopoverTrigger],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover>
			<button brnPopoverTrigger>Open</button>
			<div brnPopoverPopup *brnPopoverPortal="let ctx" class="p-4">Details</div>
		</div>
	`,
})
export class PopoverParts {}
