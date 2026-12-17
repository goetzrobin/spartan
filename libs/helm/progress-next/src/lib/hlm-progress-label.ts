import { Directive } from '@angular/core';
import { BrnProgressLabel } from '@spartan-ng/brain/progress-next';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: 'hlm-progress-label,[hlmProgressLabel]',
	exportAs: 'hlmProgressLabel',
	hostDirectives: [{ directive: BrnProgressLabel, inputs: ['id'] }],
	host: { 'data-slot': 'progress-label' },
})
export class HlmProgressLabel {
	constructor() {
		classes(() => 'spartan-progress-label');
	}
}
