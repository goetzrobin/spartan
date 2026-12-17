import { Directive } from '@angular/core';
import { BrnProgressTrack } from '@spartan-ng/brain/progress-next';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: 'hlm-progress-track,[hlmProgressTrack]',
	exportAs: 'hlmProgressTrack',
	hostDirectives: [BrnProgressTrack],
	host: { 'data-slot': 'progress-track' },
})
export class HlmProgressTrack {
	constructor() {
		classes(() => 'spartan-progress-track relative flex w-full items-center overflow-x-hidden');
	}
}
