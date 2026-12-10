import { Directive } from '@angular/core';
import { BrnProgress } from '@spartan-ng/brain/progress-next';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: 'hlm-progress,[hlmProgress]',
	exportAs: 'hlmProgress',
	hostDirectives: [
		{
			directive: BrnProgress,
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
	host: { 'data-slot': 'progress' },
})
export class HlmProgress {
	constructor() {
		classes(() => 'spartan-progress-root flex flex-wrap gap-3');
	}
}
