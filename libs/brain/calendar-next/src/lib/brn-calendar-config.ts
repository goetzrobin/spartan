import { computed, numberAttribute, type Provider, type Signal } from '@angular/core';
import { type BrnConfigLayer, brnLayeredConfig } from '@spartan-ng/brain/core';
import type { BrnCalendarMode } from './model/brn-calendar-selection';

export interface BrnCalendarConfig {
	readonly mode: BrnCalendarMode;
	readonly weekStartsOn: number;
	readonly numberOfMonths: number;
	readonly preserveTime: boolean;
	readonly yearsBefore: number;
	readonly yearsAfter: number;
}

export const BRN_CALENDAR_DEFAULTS: BrnCalendarConfig = {
	mode: 'single',
	weekStartsOn: 0,
	numberOfMonths: 1,
	preserveTime: false,
	yearsBefore: 100,
	yearsAfter: 10,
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

type BrnCalendarRootKey = 'mode' | 'weekStartsOn' | 'numberOfMonths' | 'preserveTime';
type BrnCalendarYearKey = 'yearsBefore' | 'yearsAfter';

export type BrnCalendarConfigInputs = {
	readonly [Key in BrnCalendarRootKey]: () => BrnCalendarConfig[Key] | undefined;
};

export type BrnCalendarSettings = { readonly [Key in BrnCalendarRootKey]: Signal<BrnCalendarConfig[Key]> };

export type BrnCalendarYearConfigInputs = {
	readonly [Key in BrnCalendarYearKey]: () => BrnCalendarConfig[Key] | undefined;
};

export type BrnCalendarYearSettings = { readonly [Key in BrnCalendarYearKey]: Signal<BrnCalendarConfig[Key]> };

export function brnCalendarOptionalNumber(raw: unknown): number | undefined {
	return raw === null || raw === undefined || raw === '' ? undefined : numberAttribute(raw);
}

export function injectBrnCalendarSettings(inputs: BrnCalendarConfigInputs): BrnCalendarSettings {
	const config = injectBrnCalendarConfig();
	return {
		mode: computed(() => inputs.mode() ?? config.mode),
		weekStartsOn: computed(() => inputs.weekStartsOn() ?? config.weekStartsOn),
		numberOfMonths: computed(() => inputs.numberOfMonths() ?? config.numberOfMonths),
		preserveTime: computed(() => inputs.preserveTime() ?? config.preserveTime),
	};
}

export function injectBrnCalendarYearSettings(inputs: BrnCalendarYearConfigInputs): BrnCalendarYearSettings {
	const config = injectBrnCalendarConfig();
	return {
		yearsBefore: computed(() => inputs.yearsBefore() ?? config.yearsBefore),
		yearsAfter: computed(() => inputs.yearsAfter() ?? config.yearsAfter),
	};
}
