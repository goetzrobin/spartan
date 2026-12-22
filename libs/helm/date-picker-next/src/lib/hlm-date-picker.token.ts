import type { Provider } from '@angular/core';
import { brnConfig } from '@spartan-ng/brain/core';
import { type BrnDatePickerConfig, provideBrnDatePickerConfigLayer } from '@spartan-ng/brain/date-picker-next';

export type HlmDatePickerConfig<D = unknown> = Partial<BrnDatePickerConfig<D>>;

const datePickerConfig = brnConfig<HlmDatePickerConfig>('HlmDatePickerConfig', {});

export function provideHlmDatePickerConfig<D>(config: HlmDatePickerConfig<D>): Provider {
	return datePickerConfig.provide(config);
}

export function provideHlmDatePickerConfigLayer(): Provider {
	return provideBrnDatePickerConfigLayer(datePickerConfig.injectLayer);
}
