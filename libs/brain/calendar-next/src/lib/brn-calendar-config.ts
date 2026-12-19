import { computed, type Provider, type Signal } from '@angular/core';
import { type BrnConfigLayer, brnLayeredConfig } from '@spartan-ng/brain/core';
import type { BrnCalendarMode } from './model/brn-calendar-selection';

export interface BrnCalendarConfig {
	readonly mode: BrnCalendarMode;
	readonly weekStartsOn: number;
	readonly numberOfMonths: number;
}

export const BRN_CALENDAR_DEFAULTS: BrnCalendarConfig = {
	mode: 'single',
	weekStartsOn: 0,
	numberOfMonths: 1,
};

const calendarConfig = brnLayeredConfig<BrnCalendarConfig>('BrnCalendarConfig', BRN_CALENDAR_DEFAULTS);

export function provideBrnCalendarConfig(config: Partial<BrnCalendarConfig>): Provider {
	return calendarConfig.provide(config);
}

export function provideBrnCalendarConfigLayer(layer: () => BrnConfigLayer<BrnCalendarConfig>): Provider {
	return calendarConfig.provideLayer(layer);
}

export function injectBrnCalendarConfig(): BrnCalendarConfig {
	return calendarConfig.inject();
}

export type BrnCalendarConfigInputs = {
	readonly [Key in keyof BrnCalendarConfig]: () => BrnCalendarConfig[Key] | undefined;
};

export type BrnCalendarSettings = { readonly [Key in keyof BrnCalendarConfig]: Signal<BrnCalendarConfig[Key]> };

export function injectBrnCalendarSettings(inputs: BrnCalendarConfigInputs): BrnCalendarSettings {
	const config = injectBrnCalendarConfig();
	return {
		mode: computed(() => inputs.mode() ?? config.mode),
		weekStartsOn: computed(() => inputs.weekStartsOn() ?? config.weekStartsOn),
		numberOfMonths: computed(() => inputs.numberOfMonths() ?? config.numberOfMonths),
	};
}
