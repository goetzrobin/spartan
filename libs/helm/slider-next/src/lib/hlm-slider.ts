import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import {
	BrnSliderControl,
	BrnSliderIndicator,
	BrnSliderRoot,
	BrnSliderThumb,
	type BrnSliderThumbLabelFn,
	type BrnSliderThumbValueTextFn,
	BrnSliderTrack,
} from '@spartan-ng/brain/slider-next';
import { classes, hlm } from '@spartan-ng/helm/utils';
import type { ClassValue } from 'cn';
import { provideHlmSliderConfigLayer } from './hlm-slider.token';

@Component({
	selector: 'hlm-slider',
	exportAs: 'hlmSlider',
	imports: [BrnSliderControl, BrnSliderTrack, BrnSliderIndicator, BrnSliderThumb],
	providers: [provideHlmSliderConfigLayer()],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [
		{
			directive: BrnSliderRoot,
			inputs: [
				'id',
				'min',
				'max',
				'step',
				'largeStep',
				'minStepsBetweenValues',
				'orientation',
				'thumbAlignment',
				'thumbCollisionBehavior',
				'rangeDrag',
				'inverted',
				'format',
				'locale',
				'dir',
				'aria-labelledby',
				'aria-describedby',
			],
			outputs: ['valueChangeDetails', 'valueCommitted', 'valueCommittedDetails'],
		},
	],
	host: {
		'data-slot': 'slider',
	},
	template: `
		<div brnSliderControl [class]="_controlClass()">
			<div
				brnSliderTrack
				data-slot="slider-track"
				class="spartan-slider-track relative grow overflow-hidden select-none"
			>
				<div
					brnSliderIndicator
					data-slot="slider-range"
					class="spartan-slider-range select-none data-horizontal:h-full data-range-drag:cursor-move data-vertical:w-full"
				></div>
			</div>
			@for (value of _root.values(); track $index) {
				<div
					brnSliderThumb
					data-slot="slider-thumb"
					class="spartan-slider-thumb block shrink-0 select-none disabled:pointer-events-none disabled:opacity-50"
					[getAriaLabel]="getAriaLabel()"
					[getAriaValueText]="getAriaValueText()"
				></div>
			}
		</div>
	`,
})
export class HlmSlider {
	protected readonly _root = inject(BrnSliderRoot, { self: true });

	public readonly controlClass = input<ClassValue>('');
	public readonly getAriaLabel = input<BrnSliderThumbLabelFn | undefined>(undefined);
	public readonly getAriaValueText = input<BrnSliderThumbValueTextFn | undefined>(undefined);

	protected readonly _controlClass = computed(() =>
		hlm(
			'spartan-slider relative flex w-full touch-none items-center select-none data-disabled:opacity-50 data-vertical:h-full data-vertical:w-auto data-vertical:flex-col',
			this.controlClass(),
		),
	);

	constructor() {
		classes(() => 'block data-horizontal:w-full data-vertical:h-full');
	}
}
