import { Directive } from '@angular/core';
import { BrnMeterIndicator } from '@spartan-ng/brain/progress-next';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: '[hlmMeterIndicator],hlm-meter-indicator',
	exportAs: 'hlmMeterIndicator',
	hostDirectives: [BrnMeterIndicator],
	host: { 'data-slot': 'meter-indicator' },
})
export class HlmMeterIndicator {
	constructor() {
		classes(() => 'spartan-progress-indicator h-full transition-all');
	}
}
