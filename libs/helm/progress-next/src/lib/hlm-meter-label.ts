import { Directive } from '@angular/core';
import { BrnMeterLabel } from '@spartan-ng/brain/progress-next';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: 'hlm-meter-label,[hlmMeterLabel]',
	exportAs: 'hlmMeterLabel',
	hostDirectives: [{ directive: BrnMeterLabel, inputs: ['id'] }],
	host: { 'data-slot': 'meter-label' },
})
export class HlmMeterLabel {
	constructor() {
		classes(() => 'spartan-progress-label');
	}
}
