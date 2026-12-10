import { Directive } from '@angular/core';
import { BrnMeterTrack } from '@spartan-ng/brain/progress-next';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: 'hlm-meter-track,[hlmMeterTrack]',
	exportAs: 'hlmMeterTrack',
	hostDirectives: [BrnMeterTrack],
	host: { 'data-slot': 'meter-track' },
})
export class HlmMeterTrack {
	constructor() {
		classes(() => 'spartan-progress-track relative flex w-full items-center overflow-x-hidden');
	}
}
