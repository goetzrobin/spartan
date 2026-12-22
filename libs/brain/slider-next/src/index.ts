export * from './lib/brn-slider-config';
export * from './lib/brn-slider-control';
export type { BrnSliderThumbFocus } from './lib/brn-slider-focus';
export * from './lib/brn-slider-indicator';
export * from './lib/brn-slider-label';
export * from './lib/brn-slider-root';
export * from './lib/brn-slider-root-options';
export * from './lib/brn-slider-runner';
export * from './lib/brn-slider-thumb';
export * from './lib/brn-slider-token';
export * from './lib/brn-slider-track';
export * from './lib/brn-slider-value';
export * from './lib/model/brn-slider-collision';
export * from './lib/model/brn-slider-model';
export * from './lib/model/brn-slider-numbers';
export * from './lib/model/brn-slider-steps';
export * from './lib/model/brn-slider-views';

import { BrnSliderControl } from './lib/brn-slider-control';
import { BrnSliderIndicator } from './lib/brn-slider-indicator';
import { BrnSliderLabel } from './lib/brn-slider-label';
import { BrnSliderRoot } from './lib/brn-slider-root';
import { BrnSliderThumb } from './lib/brn-slider-thumb';
import { BrnSliderTrack } from './lib/brn-slider-track';
import { BrnSliderValue } from './lib/brn-slider-value';

export const BrnSliderImports = [
	BrnSliderRoot,
	BrnSliderLabel,
	BrnSliderControl,
	BrnSliderTrack,
	BrnSliderIndicator,
	BrnSliderThumb,
	BrnSliderValue,
] as const;
