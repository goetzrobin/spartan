/* eslint-disable @angular-eslint/directive-selector */
import { Directive, computed } from '@angular/core';
import { injectBrnProgress } from './brn-progress.token';

@Directive({
	selector: 'brn-progress-indicator',
	exportAs: 'brnProgressIndicator',
	host: {
		'[attr.data-state]': '_progress.state()',
		'[attr.data-value]': '_progress.value()',
		'[attr.data-max]': '_progress.max()',
		'[style.width]': '_width()',
	},
})
export class BrnProgressIndicator {
	protected readonly _progress = injectBrnProgress();
	protected readonly _width = computed(() => {
		const percentage = this._progress.percentage();
		return percentage === null ? '100%' : `${percentage}%`;
	});
}
