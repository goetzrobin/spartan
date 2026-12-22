import { ChangeDetectionStrategy, Component } from '@angular/core';
import { BrnFieldImports } from '@spartan-ng/brain/field-next';
import { BrnSliderImports } from '../../index';

@Component({
	selector: 'brn-slider-replay-app',
	imports: [BrnFieldImports, BrnSliderImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField id="replay-field">
			<div brnSliderRoot [defaultValue]="30">
				<div brnSliderControl><div brnSliderThumb id="replay-thumb"></div></div>
			</div>
		</div>
	`,
})
export class BrnSliderReplayApp {}

export const REPLAY_DOCUMENT = '<html><head></head><body><brn-slider-replay-app></brn-slider-replay-app></body></html>';
