import { ChangeDetectionStrategy, Component } from '@angular/core';
import { BrnCollapsible, BrnCollapsiblePanel, BrnCollapsibleTrigger } from '@spartan-ng/brain/collapsible-next';

@Component({
	selector: 'spartan-collapsible-parts',
	imports: [BrnCollapsible, BrnCollapsiblePanel, BrnCollapsibleTrigger],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCollapsible>
			<button brnCollapsibleTrigger>Toggle</button>
			<div brnCollapsiblePanel>Details</div>
		</div>
	`,
})
export class CollapsibleParts {}
