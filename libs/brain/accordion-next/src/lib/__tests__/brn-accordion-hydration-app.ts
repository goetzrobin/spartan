import { ChangeDetectionStrategy, Component } from '@angular/core';
import { BrnAccordionImports } from '../../index';

@Component({
	selector: 'brn-accordion-hydration-app',
	imports: [BrnAccordionImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnAccordion [defaultValue]="[0]" id="accordion">
			<div brnAccordionItem [value]="0">
				<h3 brnAccordionHeader><button brnAccordionTrigger data-testid="trigger-1">Trigger 1</button></h3>
				<div brnAccordionContent data-testid="panel-1">Panel contents 1</div>
			</div>
			<div brnAccordionItem [value]="1">
				<h3 brnAccordionHeader><button brnAccordionTrigger data-testid="trigger-2">Trigger 2</button></h3>
				<div *brnAccordionPresence brnAccordionContent data-testid="panel-2">Panel contents 2</div>
			</div>
		</div>
	`,
})
export class BrnAccordionHydrationApp {}

export const HYDRATION_DOCUMENT =
	'<html><head></head><body><brn-accordion-hydration-app></brn-accordion-hydration-app></body></html>';
