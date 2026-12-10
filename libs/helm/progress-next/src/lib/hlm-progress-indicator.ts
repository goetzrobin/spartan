import { computed, Directive } from '@angular/core';
import { BrnProgressIndicator, injectBrnProgress } from '@spartan-ng/brain/progress-next';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: '[hlmProgressIndicator],hlm-progress-indicator',
	exportAs: 'hlmProgressIndicator',
	hostDirectives: [BrnProgressIndicator],
	host: {
		'data-slot': 'progress-indicator',
		'[class.animate-indeterminate]': '_indeterminate()',
		'[class.w-full]': '_indeterminate()',
	},
})
export class HlmProgressIndicator {
	private readonly _progress = injectBrnProgress();
	protected readonly _indeterminate = computed(() => this._progress.status() === 'indeterminate');

	constructor() {
		classes(() => 'spartan-progress-indicator h-full transition-all');
	}
}
