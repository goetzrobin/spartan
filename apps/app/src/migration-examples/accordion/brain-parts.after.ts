import { ChangeDetectionStrategy, Component } from '@angular/core';
import {
	BrnAccordion,
	BrnAccordionItem,
	BrnAccordionPanel,
	BrnAccordionPanelLazy,
	BrnAccordionTrigger,
} from '@spartan-ng/brain/accordion-next';

@Component({
	selector: 'spartan-accordion-parts',
	imports: [BrnAccordion, BrnAccordionPanel, BrnAccordionPanelLazy, BrnAccordionItem, BrnAccordionTrigger],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnAccordion arrowKeyNavigation>
			<div brnAccordionItem>
				<h3><button brnAccordionTrigger>One</button></h3>
				<brn-accordion-panel>
					<ng-template brnAccordionPanelLazy>Details</ng-template>
				</brn-accordion-panel>
			</div>
		</div>
	`,
})
export class AccordionParts {}
