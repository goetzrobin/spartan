import { ChangeDetectionStrategy, Component } from '@angular/core';
import {
	BrnAccordion,
	BrnAccordionContent,
	BrnAccordionContentLazy,
	BrnAccordionItem,
	BrnAccordionTrigger,
} from '@spartan-ng/brain/accordion';

@Component({
	selector: 'spartan-accordion-parts',
	imports: [BrnAccordion, BrnAccordionContent, BrnAccordionContentLazy, BrnAccordionItem, BrnAccordionTrigger],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnAccordion>
			<div brnAccordionItem>
				<h3><button brnAccordionTrigger>One</button></h3>
				<brn-accordion-content>
					<ng-template brnAccordionContentLazy>Details</ng-template>
				</brn-accordion-content>
			</div>
		</div>
	`,
})
export class AccordionParts {}
