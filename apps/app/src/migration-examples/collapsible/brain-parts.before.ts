import { ChangeDetectionStrategy, Component } from '@angular/core';
import { BrnCollapsible, BrnCollapsibleContent, BrnCollapsibleTrigger } from '@spartan-ng/brain/collapsible';

@Component({
	selector: 'spartan-collapsible-parts',
	imports: [BrnCollapsible, BrnCollapsibleContent, BrnCollapsibleTrigger],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCollapsible>
			<button brnCollapsibleTrigger>Toggle</button>
			<div brnCollapsibleContent>Details</div>
		</div>
	`,
})
export class CollapsibleParts {}
