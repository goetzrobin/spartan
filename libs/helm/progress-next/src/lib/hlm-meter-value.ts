import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { BrnMeterValueHost } from '@spartan-ng/brain/progress-next';
import { classes } from '@spartan-ng/helm/utils';

@Component({
	selector: 'hlm-meter-value,[hlmMeterValue]',
	exportAs: 'hlmMeterValue',
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [BrnMeterValueHost],
	host: { 'data-slot': 'meter-value' },
	template: '<ng-content>{{ text() }}</ng-content>',
})
export class HlmMeterValue {
	public readonly text = inject(BrnMeterValueHost).text;

	constructor() {
		classes(() => 'spartan-progress-value');
	}
}
