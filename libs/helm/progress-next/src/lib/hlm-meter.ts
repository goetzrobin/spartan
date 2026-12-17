import { Directive } from '@angular/core';
import { BrnMeter } from '@spartan-ng/brain/progress-next';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: 'hlm-meter,[hlmMeter]',
	exportAs: 'hlmMeter',
	hostDirectives: [
		{
			directive: BrnMeter,
			inputs: [
				'id',
				'value',
				'min',
				'max',
				'format',
				'locale',
				'getAriaValueText',
				'getValueLabel',
				'aria-labelledby',
				'aria-valuetext',
			],
		},
	],
	host: { 'data-slot': 'meter' },
})
export class HlmMeter {
	constructor() {
		classes(() => 'spartan-progress-root flex flex-wrap gap-3');
	}
}
