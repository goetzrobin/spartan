import { Directive } from '@angular/core';
import { injectBrnProgress } from './brn-progress-token';

@Directive({
	selector: 'brn-progress-indicator, [brnProgressIndicator]',
	exportAs: 'brnProgressIndicator',
	host: {
		'[attr.data-indeterminate]': '_progress.attributes().indeterminate',
		'[attr.data-progressing]': '_progress.attributes().progressing',
		'[attr.data-complete]': '_progress.attributes().complete',
		'[attr.data-state]': '_progress.state()',
		'[attr.data-value]': '_progress.valueNow()',
		'[attr.data-max]': '_progress.max()',
		'[style.inset-inline-start]': '_progress.indicatorStyle().insetInlineStart',
		'[style.height]': '_progress.indicatorStyle().height',
		'[style.width.%]': '_progress.indicatorStyle().widthPercent',
	},
})
export class BrnProgressIndicator {
	protected readonly _progress = injectBrnProgress();
}
