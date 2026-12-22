import { computed, type Provider, type Signal } from '@angular/core';
import { type BrnConfigLayer, brnLayeredConfig, type BrnOrientation } from '@spartan-ng/brain/core';
import type { BrnSliderThumbCollision } from './model/brn-slider-collision';
import type { BrnSliderRangeDrag, BrnSliderThumbAlignment } from './model/brn-slider-model';

export type BrnSliderFocusRegion = 'thumbs' | 'root';

export interface BrnSliderConfig {
	readonly min: number;
	readonly max: number;
	readonly step: number;
	readonly largeStep: number;
	readonly minStepsBetweenValues: number;
	readonly orientation: BrnOrientation;
	readonly thumbAlignment: BrnSliderThumbAlignment;
	readonly thumbCollisionBehavior: BrnSliderThumbCollision;
	readonly rangeDrag: BrnSliderRangeDrag;
	readonly inverted: boolean;
	readonly focusRegion: BrnSliderFocusRegion;
}

export const BRN_SLIDER_DEFAULTS: BrnSliderConfig = {
	min: 0,
	max: 100,
	step: 1,
	largeStep: 10,
	minStepsBetweenValues: 0,
	orientation: 'horizontal',
	thumbAlignment: 'center',
	thumbCollisionBehavior: 'push',
	rangeDrag: 'none',
	inverted: false,
	focusRegion: 'thumbs',
};

const sliderConfig = brnLayeredConfig<BrnSliderConfig>('BrnSliderConfig', BRN_SLIDER_DEFAULTS);

export function provideBrnSliderConfig(config: Partial<BrnSliderConfig>): Provider {
	return sliderConfig.provide(config);
}

export function provideBrnSliderConfigLayer(layer: () => BrnConfigLayer<BrnSliderConfig>): Provider {
	return sliderConfig.provideLayer(layer);
}

export function injectBrnSliderConfig(): BrnSliderConfig {
	return sliderConfig.inject();
}

type BrnSliderInputKey = Exclude<keyof BrnSliderConfig, 'focusRegion'>;

export type BrnSliderConfigInputs = { readonly [Key in BrnSliderInputKey]: () => BrnSliderConfig[Key] | undefined };

export type BrnSliderSettings = { readonly [Key in BrnSliderInputKey]: Signal<BrnSliderConfig[Key]> };

export function injectBrnSliderSettings(inputs: BrnSliderConfigInputs): BrnSliderSettings {
	const config = injectBrnSliderConfig();
	return {
		min: computed(() => inputs.min() ?? config.min),
		max: computed(() => inputs.max() ?? config.max),
		step: computed(() => inputs.step() ?? config.step),
		largeStep: computed(() => inputs.largeStep() ?? config.largeStep),
		minStepsBetweenValues: computed(() => inputs.minStepsBetweenValues() ?? config.minStepsBetweenValues),
		orientation: computed(() => inputs.orientation() ?? config.orientation),
		thumbAlignment: computed(() => inputs.thumbAlignment() ?? config.thumbAlignment),
		thumbCollisionBehavior: computed(() => inputs.thumbCollisionBehavior() ?? config.thumbCollisionBehavior),
		rangeDrag: computed(() => inputs.rangeDrag() ?? config.rangeDrag),
		inverted: computed(() => inputs.inverted() ?? config.inverted),
	};
}
