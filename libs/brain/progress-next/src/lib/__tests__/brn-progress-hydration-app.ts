import { ChangeDetectionStrategy, Component } from '@angular/core';
import { BrnProgressImports } from '../../index';

export const HYDRATION_FORMAT: Intl.NumberFormatOptions = { maximumFractionDigits: 1 };
export const HYDRATION_VALUE = 1234.5;

@Component({
	selector: 'brn-progress-hydration-app',
	imports: [BrnProgressImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-progress id="progress" [value]="_value" [max]="2000" [format]="_format">
			<brn-progress-label id="progress-label">Upload</brn-progress-label>
			<brn-progress-value id="progress-value" />
			<brn-progress-track><brn-progress-indicator id="progress-indicator" /></brn-progress-track>
		</brn-progress>
		@defer (hydrate on idle) {
			<brn-progress id="deferred" [value]="_value" [max]="2000" [format]="_format">
				<brn-progress-value id="deferred-value" />
			</brn-progress>
		}
		<brn-meter id="meter" [value]="_value" [max]="2000" [format]="_format">
			<brn-meter-label id="meter-label">Storage</brn-meter-label>
			<brn-meter-value id="meter-value" />
			<brn-meter-track><brn-meter-indicator id="meter-indicator" /></brn-meter-track>
		</brn-meter>
	`,
})
export class BrnProgressHydrationApp {
	protected readonly _value = HYDRATION_VALUE;
	protected readonly _format = HYDRATION_FORMAT;
}

export const HYDRATION_DOCUMENT =
	'<html><head></head><body><brn-progress-hydration-app></brn-progress-hydration-app></body></html>';
