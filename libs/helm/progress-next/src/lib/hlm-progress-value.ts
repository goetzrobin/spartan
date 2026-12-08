import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { BrnProgressValueHost } from '@spartan-ng/brain/progress-next';
import { classes } from '@spartan-ng/helm/utils';

@Component({
	selector: 'hlm-progress-value,[hlmProgressValue]',
	exportAs: 'hlmProgressValue',
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [BrnProgressValueHost],
	host: { 'data-slot': 'progress-value' },
	template: '<ng-content>{{ text() }}</ng-content>',
})
export class HlmProgressValue {
	public readonly text = inject(BrnProgressValueHost).text;

	constructor() {
		classes(() => 'spartan-progress-value');
	}
}
