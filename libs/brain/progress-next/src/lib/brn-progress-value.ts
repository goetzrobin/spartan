import { ChangeDetectionStrategy, Component, Directive, inject } from '@angular/core';
import { injectBrnProgress } from './brn-progress-token';

@Directive({
	selector: '[brnProgressValueHost]',
	host: {
		'aria-hidden': 'true',
		'[attr.data-indeterminate]': '_progress.attributes().indeterminate',
		'[attr.data-progressing]': '_progress.attributes().progressing',
		'[attr.data-complete]': '_progress.attributes().complete',
	},
})
export class BrnProgressValueHost {
	protected readonly _progress = injectBrnProgress();
	public readonly text = this._progress.formattedValue;
}

@Component({
	selector: 'brn-progress-value, [brnProgressValue]',
	exportAs: 'brnProgressValue',
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [BrnProgressValueHost],
	template: '<ng-content>{{ text() }}</ng-content>',
})
export class BrnProgressValue {
	public readonly text = inject(BrnProgressValueHost).text;
}
