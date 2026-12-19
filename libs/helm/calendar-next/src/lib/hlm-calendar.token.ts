import { computed, type Provider, type Signal } from '@angular/core';
import { type BrnCalendarConfig, provideBrnCalendarConfigLayer } from '@spartan-ng/brain/calendar-next';
import { brnConfig } from '@spartan-ng/brain/core';

export type HlmCalendarCaptionLayout = 'label' | 'dropdown' | 'dropdown-months' | 'dropdown-years';

export type HlmCalendarWeekdayFormat = 'two-letters' | 'narrow' | 'short';

export interface HlmCalendarText {
	/** A label, or native selects for the month, the year or both. */
	readonly captionLayout: HlmCalendarCaptionLayout;
	/** The locale of the month, weekday and day names. */
	readonly locale: string;
	/** How a weekday is named in the header: its first two letters, or the narrow or short name of the locale. */
	readonly weekdayFormat: HlmCalendarWeekdayFormat;
	readonly previousMonthLabel: string;
	readonly nextMonthLabel: string;
	readonly monthSelectLabel: string;
	readonly yearSelectLabel: string;
}

export type HlmCalendarConfig = Partial<BrnCalendarConfig> & Partial<HlmCalendarText>;

const HLM_CALENDAR_DEFAULTS: HlmCalendarConfig = {};

const HLM_CALENDAR_TEXT_DEFAULTS: HlmCalendarText = {
	captionLayout: 'label',
	locale: 'en-US',
	weekdayFormat: 'two-letters',
	previousMonthLabel: 'Go to the previous month',
	nextMonthLabel: 'Go to the next month',
	monthSelectLabel: 'Choose the month',
	yearSelectLabel: 'Choose the year',
};

const calendarConfig = brnConfig<HlmCalendarConfig>('HlmCalendarNextConfig', HLM_CALENDAR_DEFAULTS);

export function provideHlmCalendarConfig(config: HlmCalendarConfig): Provider {
	return calendarConfig.provide(config);
}

export function provideHlmCalendarConfigLayer(): Provider {
	return provideBrnCalendarConfigLayer(calendarConfig.injectLayer);
}

export type HlmCalendarTextInputs = {
	readonly [Key in keyof HlmCalendarText]?: () => HlmCalendarText[Key] | undefined;
};

export type HlmCalendarTextSettings = {
	readonly [Key in keyof HlmCalendarText]: Signal<HlmCalendarText[Key]>;
};

export function injectHlmCalendarSettings(inputs: HlmCalendarTextInputs): HlmCalendarTextSettings {
	const config = calendarConfig.inject();
	const text: HlmCalendarText = {
		captionLayout: config.captionLayout ?? HLM_CALENDAR_TEXT_DEFAULTS.captionLayout,
		locale: config.locale ?? HLM_CALENDAR_TEXT_DEFAULTS.locale,
		weekdayFormat: config.weekdayFormat ?? HLM_CALENDAR_TEXT_DEFAULTS.weekdayFormat,
		previousMonthLabel: config.previousMonthLabel ?? HLM_CALENDAR_TEXT_DEFAULTS.previousMonthLabel,
		nextMonthLabel: config.nextMonthLabel ?? HLM_CALENDAR_TEXT_DEFAULTS.nextMonthLabel,
		monthSelectLabel: config.monthSelectLabel ?? HLM_CALENDAR_TEXT_DEFAULTS.monthSelectLabel,
		yearSelectLabel: config.yearSelectLabel ?? HLM_CALENDAR_TEXT_DEFAULTS.yearSelectLabel,
	};
	return {
		captionLayout: computed(() => inputs.captionLayout?.() ?? text.captionLayout),
		locale: computed(() => inputs.locale?.() ?? text.locale),
		weekdayFormat: computed(() => inputs.weekdayFormat?.() ?? text.weekdayFormat),
		previousMonthLabel: computed(() => inputs.previousMonthLabel?.() ?? text.previousMonthLabel),
		nextMonthLabel: computed(() => inputs.nextMonthLabel?.() ?? text.nextMonthLabel),
		monthSelectLabel: computed(() => inputs.monthSelectLabel?.() ?? text.monthSelectLabel),
		yearSelectLabel: computed(() => inputs.yearSelectLabel?.() ?? text.yearSelectLabel),
	};
}
