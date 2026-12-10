import { Directive, input } from '@angular/core';
import { BrnFieldsetLegend } from '@spartan-ng/brain/field-next';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: 'legend[hlmFieldLegend]',
	exportAs: 'hlmFieldLegend',
	hostDirectives: [{ directive: BrnFieldsetLegend, inputs: ['id'] }],
	host: {
		'data-slot': 'field-legend',
		'[attr.data-variant]': 'variant()',
	},
})
export class HlmFieldLegend {
	public readonly variant = input<'label' | 'legend'>('legend');

	constructor() {
		classes(() => 'spartan-field-legend');
	}
}
