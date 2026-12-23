import { computed, type Signal } from '@angular/core';
import type { BrnCalendarDayMarks } from '@spartan-ng/brain/calendar-next';
import type { BrnDateAdapter } from '@spartan-ng/brain/date-time';
import {
	hlmCalendarDigits,
	hlmCalendarFormatWeekNumber,
	hlmCalendarLabelWeekNumber,
	hlmCalendarLabelWeekNumberHeader,
	hlmCalendarWithDigits,
	type HlmCalendarNumerals,
} from './hlm-calendar.numerals';
import { hlmCalendarSystemNames, hlmCalendarYearFirst } from './hlm-calendar.system';
import type { HlmCalendarLabels, HlmCalendarTextSettings } from './hlm-calendar.token';

const UTC = 'UTC';
const REFERENCE_YEAR = 2024;
const REFERENCE_SUNDAY = 7;
const TWO_LETTERS = 2;

export interface HlmCalendarFormats {
	readonly caption: Intl.DateTimeFormat;
	readonly month: Intl.DateTimeFormat;
	readonly long: Intl.DateTimeFormat;
	readonly header: Intl.DateTimeFormat;
	readonly day: Intl.DateTimeFormat;
}

/** What every formatter and label function is told besides the date. */
export interface HlmCalendarFormatOptions {
	readonly locale: string;
	/** The numbering system of the numbers. Not set: Latin digits, and the digits of the locale in its texts. */
	readonly numerals: HlmCalendarNumerals | undefined;
}

export interface HlmCalendarFormatters<D> {
	/** The caption of a shown month. */
	readonly formatCaption: (month: D, options: HlmCalendarFormatOptions, dates: BrnDateAdapter<D>) => string;
	/** The text of a day button. */
	readonly formatDay: (date: D, options: HlmCalendarFormatOptions, dates: BrnDateAdapter<D>) => string;
	/** The text of the week number of a row. */
	readonly formatWeekNumber: (weekNumber: number, options: HlmCalendarFormatOptions) => string;
	/** The text of the header of the week number column. */
	readonly formatWeekNumberHeader: (options: HlmCalendarFormatOptions) => string;
}

export interface HlmCalendarLabelFunctions<D> {
	/** The accessible name of the grid of a month. Not set: the caption. */
	readonly labelGrid: (month: D, options: HlmCalendarFormatOptions, dates: BrnDateAdapter<D>) => string;
	/** The accessible name of a day button. */
	readonly labelDayButton: (
		date: D,
		modifiers: BrnCalendarDayMarks,
		options: HlmCalendarFormatOptions,
		dates: BrnDateAdapter<D>,
	) => string;
	/** The accessible name of the week number of a row. */
	readonly labelWeekNumber: (weekNumber: number, options: HlmCalendarFormatOptions) => string;
	/** The accessible name of the column of the week numbers. */
	readonly labelWeekNumberHeader: (options: HlmCalendarFormatOptions) => string;
}

/** The labels input: label texts, and functions that name a grid or a day. */
export type HlmCalendarLabelsInput<D> = Partial<HlmCalendarLabels> & Partial<HlmCalendarLabelFunctions<D>>;

export interface HlmCalendarTextSources<D> {
	readonly settings: HlmCalendarTextSettings;
	readonly dates: () => BrnDateAdapter<D>;
	readonly formatters: () => Partial<HlmCalendarFormatters<D>> | undefined;
	readonly labels: () => Partial<HlmCalendarLabelFunctions<D>> | undefined;
	readonly marks: (month: D, date: D) => BrnCalendarDayMarks;
}

export interface HlmCalendarTexts<D> {
	readonly caption: (month: D) => string;
	readonly gridLabel: (month: D) => string | null;
	readonly yearFirst: Signal<boolean>;
	readonly monthName: (month: D) => string;
	readonly weekdayName: (weekday: D, width: 'long' | 'header') => string;
	readonly day: (date: D) => string | number;
	readonly dayLabel: (month: D, date: D) => string;
	readonly number: (value: number) => string | number;
	readonly weekNumber: (weekNumber: number | null) => string;
	readonly weekNumberLabel: (weekNumber: number | null) => string | null;
	readonly weekNumberHeader: () => string;
	readonly weekNumberHeaderLabel: () => string;
}

export function hlmCalendarFormats(settings: HlmCalendarTextSettings): Signal<HlmCalendarFormats> {
	return computed(() => {
		const locale = settings.locale();
		const shared = { timeZone: UTC, numberingSystem: settings.numerals() };
		return {
			caption: new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric', ...shared }),
			month: new Intl.DateTimeFormat(locale, { month: 'short', ...shared }),
			long: new Intl.DateTimeFormat(locale, { weekday: 'long', ...shared }),
			header: new Intl.DateTimeFormat(locale, {
				weekday: settings.weekdayFormat() === 'narrow' ? 'narrow' : 'short',
				...shared,
			}),
			day: new Intl.DateTimeFormat(locale, { dateStyle: 'full', ...shared }),
		};
	});
}

function markedDay(settings: HlmCalendarTextSettings, marks: BrnCalendarDayMarks, day: string): string {
	return [
		marks.today ? settings.todayLabel() : '',
		day,
		marks.selected || marks.rangeMiddle ? settings.selectedLabel() : '',
	]
		.filter((part) => part !== '')
		.join(', ');
}

export function hlmCalendarTexts<D>(sources: HlmCalendarTextSources<D>): HlmCalendarTexts<D> {
	const { settings, dates } = sources;
	const formats = hlmCalendarFormats(settings);
	const options = computed<HlmCalendarFormatOptions>(() => ({
		locale: settings.locale(),
		numerals: settings.numerals(),
	}));
	const system = computed(() => (settings.calendar() === 'gregory' ? null : hlmCalendarSystemNames(settings, dates())));
	const digits = computed(() => hlmCalendarDigits(settings.numerals()));
	const number = (value: number): string | number =>
		system()?.number(value) ?? (settings.numerals() === undefined ? value : hlmCalendarWithDigits(value, digits()));
	return {
		caption: (month) =>
			sources.formatters()?.formatCaption?.(month, options(), dates()) ??
			system()?.caption(month) ??
			formats().caption.format(Date.UTC(dates().getYear(month), dates().getMonth(month), 1)),
		gridLabel: (month) => sources.labels()?.labelGrid?.(month, options(), dates()) ?? null,
		yearFirst: computed(
			() => system()?.yearFirst ?? hlmCalendarYearFirst(formats().caption, Date.UTC(REFERENCE_YEAR, 0, 1)),
		),
		monthName: (month) =>
			system()?.monthName(month) ?? formats().month.format(Date.UTC(REFERENCE_YEAR, dates().getMonth(month), 1)),
		weekdayName: (weekday, width) => {
			const name = formats()[width].format(Date.UTC(REFERENCE_YEAR, 0, REFERENCE_SUNDAY + dates().getDay(weekday)));
			return width === 'header' && settings.weekdayFormat() === 'two-letters' ? name.slice(0, TWO_LETTERS) : name;
		},
		day: (date) => sources.formatters()?.formatDay?.(date, options(), dates()) ?? number(dates().getDate(date)),
		dayLabel: (month, date) =>
			sources.labels()?.labelDayButton?.(date, sources.marks(month, date), options(), dates()) ??
			markedDay(
				settings,
				sources.marks(month, date),
				system()?.dayLabel(date) ??
					formats().day.format(Date.UTC(dates().getYear(date), dates().getMonth(date), dates().getDate(date))),
			),
		number,
		weekNumber: (weekNumber) => {
			if (weekNumber === null) return '';
			return (
				sources.formatters()?.formatWeekNumber?.(weekNumber, options()) ??
				system()?.number(weekNumber) ??
				hlmCalendarFormatWeekNumber(weekNumber, options(), digits())
			);
		},
		weekNumberLabel: (weekNumber) => {
			if (weekNumber === null) return null;
			return sources.labels()?.labelWeekNumber?.(weekNumber, options()) ?? hlmCalendarLabelWeekNumber(weekNumber);
		},
		weekNumberHeader: () => sources.formatters()?.formatWeekNumberHeader?.(options()) ?? '',
		weekNumberHeaderLabel: () =>
			sources.labels()?.labelWeekNumberHeader?.(options()) ?? hlmCalendarLabelWeekNumberHeader(),
	};
}
