import { ChangeDetectionStrategy, Component } from '@angular/core';
import { BrnPopover, BrnPopoverContent, BrnPopoverTrigger } from '@spartan-ng/brain/popover';

@Component({
	selector: 'spartan-popover-parts',
	imports: [BrnPopover, BrnPopoverContent, BrnPopoverTrigger],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover>
			<button brnPopoverTrigger>Open</button>
			<div *brnPopoverContent="let ctx" class="p-4">Details</div>
		</div>
	`,
})
export class PopoverParts {}
