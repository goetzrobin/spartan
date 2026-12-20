import { computed, type Signal } from '@angular/core';
import type { BrnCalendarDayMarks } from '@spartan-ng/brain/calendar-next';
import type { BrnDateAdapter } from '@spartan-ng/brain/date-time';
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
}

export interface HlmCalendarFormatters<D> {
	/** The caption of a shown month. */
	readonly formatCaption: (month: D, options: HlmCalendarFormatOptions, dates: BrnDateAdapter<D>) => string;
	/** The text of a day button. */
	readonly formatDay: (date: D, options: HlmCalendarFormatOptions, dates: BrnDateAdapter<D>) => string;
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
}

/** The labels input: label texts, and functions that name a grid or a day. */
export type HlmCalendarLabelsInput<D> = Partial<HlmCalendarLabels> & Partial<HlmCalendarLabelFunctions<D>>;

export interface HlmCalendarTextSources<D> {
	readonly settings: HlmCalendarTextSettings;
	readonly dates: BrnDateAdapter<D>;
	readonly formatters: () => Partial<HlmCalendarFormatters<D>> | undefined;
	readonly labels: () => Partial<HlmCalendarLabelFunctions<D>> | undefined;
	readonly marks: (month: D, date: D) => BrnCalendarDayMarks;
}

export interface HlmCalendarTexts<D> {
	readonly caption: (month: D) => string;
	readonly gridLabel: (month: D) => string | null;
	readonly yearFirst: Signal<boolean>;
	readonly monthName: (month: number) => string;
	readonly weekdayName: (weekday: D, width: 'long' | 'header') => string;
	readonly day: (date: D) => string | number;
	readonly dayLabel: (month: D, date: D) => string;
}

export function hlmCalendarFormats(settings: HlmCalendarTextSettings): Signal<HlmCalendarFormats> {
	return computed(() => {
		const locale = settings.locale();
		return {
			caption: new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric', timeZone: UTC }),
			month: new Intl.DateTimeFormat(locale, { month: 'short', timeZone: UTC }),
			long: new Intl.DateTimeFormat(locale, { weekday: 'long', timeZone: UTC }),
			header: new Intl.DateTimeFormat(locale, {
				weekday: settings.weekdayFormat() === 'narrow' ? 'narrow' : 'short',
				timeZone: UTC,
			}),
			day: new Intl.DateTimeFormat(locale, { dateStyle: 'full', timeZone: UTC }),
		};
	});
}

export function hlmCalendarTexts<D>(sources: HlmCalendarTextSources<D>): HlmCalendarTexts<D> {
	const { settings, dates } = sources;
	const formats = hlmCalendarFormats(settings);
	const options = computed<HlmCalendarFormatOptions>(() => ({ locale: settings.locale() }));
	return {
		caption: (month) =>
			sources.formatters()?.formatCaption?.(month, options(), dates) ??
			formats().caption.format(Date.UTC(dates.getYear(month), dates.getMonth(month), 1)),
		gridLabel: (month) => sources.labels()?.labelGrid?.(month, options(), dates) ?? null,
		yearFirst: computed(() => {
			const parts = formats()
				.caption.formatToParts(Date.UTC(REFERENCE_YEAR, 0, 1))
				.map((part) => part.type);
			return parts.includes('year') && parts.indexOf('year') < parts.indexOf('month');
		}),
		monthName: (month) => formats().month.format(Date.UTC(REFERENCE_YEAR, month, 1)),
		weekdayName: (weekday, width) => {
			const name = formats()[width].format(Date.UTC(REFERENCE_YEAR, 0, REFERENCE_SUNDAY + dates.getDay(weekday)));
			return width === 'header' && settings.weekdayFormat() === 'two-letters' ? name.slice(0, TWO_LETTERS) : name;
		},
		day: (date) => sources.formatters()?.formatDay?.(date, options(), dates) ?? dates.getDate(date),
		dayLabel: (month, date) =>
			sources.labels()?.labelDayButton?.(date, sources.marks(month, date), options(), dates) ??
			formats().day.format(Date.UTC(dates.getYear(date), dates.getMonth(date), dates.getDate(date))),
	};
}
