import { computed, type Provider, type Signal } from '@angular/core';
import {
	type BrnCalendarConfig,
	type BrnCalendarView,
	provideBrnCalendarConfigLayer,
} from '@spartan-ng/brain/calendar-next';
import { brnConfig } from '@spartan-ng/brain/core';
import type { HlmCalendarNumerals } from './hlm-calendar.numerals';

export type HlmCalendarCaptionLayout = 'label' | 'dropdown' | 'dropdown-months' | 'dropdown-years' | 'views';

export type HlmCalendarNavLayout = 'around' | 'after';

export type HlmCalendarWeekdayFormat = 'two-letters' | 'narrow' | 'short';

/**
 * The calendar the texts are named in. It goes with the date adapter that counts in the same calendar: any other pair
 * throws, except `gregory`, which any adapter can have and which always prints Gregorian month names.
 */
export type HlmCalendarSystem = 'gregory' | 'buddhist' | 'ethiopic' | 'hebrew' | 'islamic-umalqura';

export interface HlmCalendarText {
	/** A label, native selects for the month, the year or both, or a button that opens the year and month views. */
	readonly captionLayout: HlmCalendarCaptionLayout;
	/** The locale of the month, weekday and day names. The labels are texts of their own: set them too. */
	readonly locale: string;
	/** The calendar the months and years are named in. Provide the date adapter of the same calendar. */
	readonly calendar: HlmCalendarSystem;
	/** How a weekday is named in the header: its first two letters, or the narrow or short name of the locale. */
	readonly weekdayFormat: HlmCalendarWeekdayFormat;
	/** The numbering system of the numbers. Not set: Latin digits, and the digits of the locale in its texts. */
	readonly numerals: HlmCalendarNumerals | undefined;
	/** The name of the landmark around the previous and next buttons. */
	readonly navLabel: string;
	readonly previousMonthLabel: string;
	readonly nextMonthLabel: string;
	/** The previous and next button in the month view, where they step a year. */
	readonly previousYearLabel: string;
	readonly nextYearLabel: string;
	/** The previous and next button in the year view, where they step a page of years. */
	readonly previousYearsLabel: string;
	readonly nextYearsLabel: string;
	readonly monthSelectLabel: string;
	readonly yearSelectLabel: string;
	/** What the name of today's button begins with, before the date. Empty: nothing. */
	readonly todayLabel: string;
	/** What the name of the button of a selected day ends with, after the date. Empty: nothing. */
	readonly selectedLabel: string;
}

export type HlmCalendarLabels = Pick<
	HlmCalendarText,
	| 'navLabel'
	| 'previousMonthLabel'
	| 'nextMonthLabel'
	| 'previousYearLabel'
	| 'nextYearLabel'
	| 'previousYearsLabel'
	| 'nextYearsLabel'
	| 'monthSelectLabel'
	| 'yearSelectLabel'
	| 'todayLabel'
	| 'selectedLabel'
>;

export type HlmCalendarConfig = Partial<BrnCalendarConfig> & Partial<HlmCalendarText>;

const HLM_CALENDAR_DEFAULTS: HlmCalendarConfig = {};

const HLM_CALENDAR_TEXT_DEFAULTS: HlmCalendarText = {
	captionLayout: 'label',
	locale: 'en-US',
	calendar: 'gregory',
	weekdayFormat: 'two-letters',
	numerals: undefined,
	navLabel: 'Navigation bar',
	previousMonthLabel: 'Go to the previous month',
	nextMonthLabel: 'Go to the next month',
	previousYearLabel: 'Go to the previous year',
	nextYearLabel: 'Go to the next year',
	previousYearsLabel: 'Go to the previous years',
	nextYearsLabel: 'Go to the next years',
	monthSelectLabel: 'Choose the Month',
	yearSelectLabel: 'Choose the Year',
	todayLabel: 'Today',
	selectedLabel: 'selected',
};

const calendarConfig = brnConfig<HlmCalendarConfig>('HlmCalendarNextConfig', HLM_CALENDAR_DEFAULTS);

export function provideHlmCalendarConfig(config: HlmCalendarConfig): Provider {
	return calendarConfig.provide(config);
}

export function provideHlmCalendarConfigLayer(): Provider {
	return provideBrnCalendarConfigLayer(calendarConfig.injectLayer);
}

export interface HlmCalendarTextInputs {
	readonly captionLayout: () => HlmCalendarCaptionLayout | undefined;
	readonly locale: () => string | undefined;
	readonly calendar: () => HlmCalendarSystem | undefined;
	readonly weekdayFormat: () => HlmCalendarWeekdayFormat | undefined;
	readonly numerals: () => HlmCalendarNumerals | undefined;
	readonly labels: () => Partial<HlmCalendarLabels> | undefined;
}

export type HlmCalendarTextSettings = {
	readonly [Key in keyof HlmCalendarText]: Signal<HlmCalendarText[Key]>;
};

export function injectHlmCalendarSettings(inputs: HlmCalendarTextInputs): HlmCalendarTextSettings {
	const config = calendarConfig.inject();
	const text: HlmCalendarText = {
		captionLayout: config.captionLayout ?? HLM_CALENDAR_TEXT_DEFAULTS.captionLayout,
		locale: config.locale ?? HLM_CALENDAR_TEXT_DEFAULTS.locale,
		calendar: config.calendar ?? HLM_CALENDAR_TEXT_DEFAULTS.calendar,
		weekdayFormat: config.weekdayFormat ?? HLM_CALENDAR_TEXT_DEFAULTS.weekdayFormat,
		numerals: config.numerals ?? HLM_CALENDAR_TEXT_DEFAULTS.numerals,
		navLabel: config.navLabel ?? HLM_CALENDAR_TEXT_DEFAULTS.navLabel,
		previousMonthLabel: config.previousMonthLabel ?? HLM_CALENDAR_TEXT_DEFAULTS.previousMonthLabel,
		nextMonthLabel: config.nextMonthLabel ?? HLM_CALENDAR_TEXT_DEFAULTS.nextMonthLabel,
		previousYearLabel: config.previousYearLabel ?? HLM_CALENDAR_TEXT_DEFAULTS.previousYearLabel,
		nextYearLabel: config.nextYearLabel ?? HLM_CALENDAR_TEXT_DEFAULTS.nextYearLabel,
		previousYearsLabel: config.previousYearsLabel ?? HLM_CALENDAR_TEXT_DEFAULTS.previousYearsLabel,
		nextYearsLabel: config.nextYearsLabel ?? HLM_CALENDAR_TEXT_DEFAULTS.nextYearsLabel,
		monthSelectLabel: config.monthSelectLabel ?? HLM_CALENDAR_TEXT_DEFAULTS.monthSelectLabel,
		yearSelectLabel: config.yearSelectLabel ?? HLM_CALENDAR_TEXT_DEFAULTS.yearSelectLabel,
		todayLabel: config.todayLabel ?? HLM_CALENDAR_TEXT_DEFAULTS.todayLabel,
		selectedLabel: config.selectedLabel ?? HLM_CALENDAR_TEXT_DEFAULTS.selectedLabel,
	};
	return {
		captionLayout: computed(() => inputs.captionLayout() ?? text.captionLayout),
		locale: computed(() => inputs.locale() ?? text.locale),
		calendar: computed(() => inputs.calendar() ?? text.calendar),
		weekdayFormat: computed(() => inputs.weekdayFormat() ?? text.weekdayFormat),
		numerals: computed(() => inputs.numerals() ?? text.numerals),
		navLabel: computed(() => inputs.labels()?.navLabel ?? text.navLabel),
		previousMonthLabel: computed(() => inputs.labels()?.previousMonthLabel ?? text.previousMonthLabel),
		nextMonthLabel: computed(() => inputs.labels()?.nextMonthLabel ?? text.nextMonthLabel),
		previousYearLabel: computed(() => inputs.labels()?.previousYearLabel ?? text.previousYearLabel),
		nextYearLabel: computed(() => inputs.labels()?.nextYearLabel ?? text.nextYearLabel),
		previousYearsLabel: computed(() => inputs.labels()?.previousYearsLabel ?? text.previousYearsLabel),
		nextYearsLabel: computed(() => inputs.labels()?.nextYearsLabel ?? text.nextYearsLabel),
		monthSelectLabel: computed(() => inputs.labels()?.monthSelectLabel ?? text.monthSelectLabel),
		yearSelectLabel: computed(() => inputs.labels()?.yearSelectLabel ?? text.yearSelectLabel),
		todayLabel: computed(() => inputs.labels()?.todayLabel ?? text.todayLabel),
		selectedLabel: computed(() => inputs.labels()?.selectedLabel ?? text.selectedLabel),
	};
}

export function hlmCalendarNavigationLabel(
	settings: HlmCalendarTextSettings,
	view: BrnCalendarView,
	side: 'previous' | 'next',
): string {
	switch (view) {
		case 'days': {
			return side === 'previous' ? settings.previousMonthLabel() : settings.nextMonthLabel();
		}
		case 'months': {
			return side === 'previous' ? settings.previousYearLabel() : settings.nextYearLabel();
		}
		case 'years': {
			return side === 'previous' ? settings.previousYearsLabel() : settings.nextYearsLabel();
		}
	}
}
