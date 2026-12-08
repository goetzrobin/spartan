import { Directive } from '@angular/core';
import { injectBrnProgress } from './brn-progress-token';

@Directive({
	selector: 'brn-progress-track, [brnProgressTrack]',
	exportAs: 'brnProgressTrack',
	host: {
		'[attr.data-indeterminate]': '_progress.attributes().indeterminate',
		'[attr.data-progressing]': '_progress.attributes().progressing',
		'[attr.data-complete]': '_progress.attributes().complete',
	},
})
export class BrnProgressTrack {
	protected readonly _progress = injectBrnProgress();
}
