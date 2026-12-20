import { ChangeDetectionStrategy, Component } from '@angular/core';
import { BrnSliderImports } from '../../index';

export const HYDRATION_FORMAT: Intl.NumberFormatOptions = { maximumFractionDigits: 1 };
export const HYDRATION_VALUE = 1000;

const CONTROL = 'position: relative; display: block; width: 100px; height: 20px';
const THUMB = 'display: block; width: 10px; height: 10px';

@Component({
	selector: 'brn-slider-hydration-app',
	imports: [BrnSliderImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSliderRoot id="single" [defaultValue]="30">
			<output brnSliderValue></output>
			<div brnSliderControl [style]="_control">
				<div brnSliderTrack><div brnSliderIndicator></div></div>
				<div brnSliderThumb id="single-thumb" [style]="_thumb"></div>
			</div>
		</div>
		<div brnSliderRoot id="range" [defaultValue]="[30, 40]">
			<output brnSliderValue></output>
			<div brnSliderControl [style]="_control">
				<div brnSliderThumb id="low" [style]="_thumb"></div>
				<div brnSliderThumb id="high" [style]="_thumb"></div>
			</div>
		</div>
		<div brnSliderRoot id="formatted" [defaultValue]="_value" [max]="2000" [format]="_format">
			<output brnSliderValue id="formatted-value"></output>
			<div brnSliderControl [style]="_control"><div brnSliderThumb id="formatted-thumb" [style]="_thumb"></div></div>
		</div>
		<div brnSliderRoot id="edge" thumbAlignment="edge" [defaultValue]="30">
			<div brnSliderControl [style]="_control">
				<div brnSliderTrack><div brnSliderIndicator id="edge-indicator"></div></div>
				<div brnSliderThumb id="edge-thumb" [style]="_thumb"></div>
			</div>
		</div>
		<div brnSliderRoot id="edge-range" thumbAlignment="edge" [defaultValue]="[30, 40]">
			<div brnSliderControl [style]="_control">
				<div brnSliderTrack><div brnSliderIndicator id="edge-range-indicator"></div></div>
				<div brnSliderThumb id="edge-low" [style]="_thumb"></div>
				<div brnSliderThumb id="edge-high" [style]="_thumb"></div>
			</div>
		</div>
	`,
})
export class BrnSliderHydrationApp {
	protected readonly _value = HYDRATION_VALUE;
	protected readonly _format = HYDRATION_FORMAT;
	protected readonly _control = CONTROL;
	protected readonly _thumb = THUMB;
}

export const HYDRATION_DOCUMENT =
	'<html><head></head><body><brn-slider-hydration-app></brn-slider-hydration-app></body></html>';
