import { ChangeDetectionStrategy, Component } from '@angular/core';
import { BrnAccordionContent } from '@spartan-ng/brain/accordion-next';
import { classes } from '@spartan-ng/helm/utils';

@Component({
	selector: 'hlm-accordion-content',
	exportAs: 'hlmAccordionContent',
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [{ directive: BrnAccordionContent, inputs: ['id', 'hiddenUntilFound'] }],
	host: {
		'data-slot': 'accordion-content',
		'[style.--radix-accordion-content-height]': '"var(--accordion-panel-height)"',
	},
	template: `
		<div
			class="spartan-accordion-content-inner [&_a]:hover:text-foreground h-(--accordion-panel-height) data-ending-style:h-0 data-starting-style:h-0 [&_a]:underline [&_a]:underline-offset-3 [&_p:not(:last-child)]:mb-4"
		>
			<ng-content />
		</div>
	`,
})
export class HlmAccordionContent {
	constructor() {
		classes(
			() =>
				'spartan-accordion-content data-open:animate-accordion-down data-closed:animate-accordion-up overflow-hidden',
		);
	}
}
