import type { Provider } from '@angular/core';
import { brnConfig } from '@spartan-ng/brain/core';
import { type BrnSliderConfig, provideBrnSliderConfigLayer } from '@spartan-ng/brain/slider-next';

export type HlmSliderConfig = Partial<BrnSliderConfig>;

const HLM_SLIDER_DEFAULTS: HlmSliderConfig = { thumbAlignment: 'edge' };

const sliderConfig = brnConfig<HlmSliderConfig>('HlmSliderConfig', HLM_SLIDER_DEFAULTS);

export function provideHlmSliderConfig(config: HlmSliderConfig): Provider {
	return sliderConfig.provide(config);
}

export function provideHlmSliderConfigLayer(): Provider {
	return provideBrnSliderConfigLayer(sliderConfig.injectLayer);
}
