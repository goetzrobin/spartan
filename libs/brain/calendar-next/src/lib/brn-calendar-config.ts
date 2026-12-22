import { computed, numberAttribute, type Provider, type Signal } from '@angular/core';
import { type BrnConfigLayer, brnLayeredConfig } from '@spartan-ng/brain/core';
import type {
	BrnCalendarHomeEndScope,
	BrnCalendarMonthPickFocus,
	BrnCalendarTabStop,
} from './model/brn-calendar-model';
import type { BrnCalendarMode } from './model/brn-calendar-selection';
import { type BrnCalendarFirstWeekContainsDate, brnCalendarWeekRulesOf } from './model/brn-calendar-week-number';

export interface BrnCalendarConfig {
	readonly mode: BrnCalendarMode;
	readonly weekStartsOn: number;
	readonly firstWeekContainsDate: BrnCalendarFirstWeekContainsDate;
	readonly ISOWeek: boolean;
	readonly numberOfMonths: number;
	readonly preserveTime: boolean;
	readonly homeEndScope: BrnCalendarHomeEndScope;
	readonly tabStop: BrnCalendarTabStop;
	readonly monthPickFocus: BrnCalendarMonthPickFocus;
	readonly resetOnSelect: boolean;
	readonly yearsBefore: number;
	readonly yearsAfter: number;
}

export const BRN_CALENDAR_DEFAULTS: BrnCalendarConfig = {
	mode: 'single',
	weekStartsOn: 0,
	firstWeekContainsDate: 1,
	ISOWeek: false,
	numberOfMonths: 1,
	preserveTime: false,
	homeEndScope: 'week',
	tabStop: 'first-day',
	monthPickFocus: 'stay',
	resetOnSelect: false,
	yearsBefore: 100,
	yearsAfter: 0,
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

type BrnCalendarRootKey =
	| 'mode'
	| 'weekStartsOn'
	| 'firstWeekContainsDate'
	| 'ISOWeek'
	| 'numberOfMonths'
	| 'preserveTime'
	| 'homeEndScope'
	| 'tabStop'
	| 'monthPickFocus'
	| 'resetOnSelect';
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

const FIRST_WEEK_OF_THE_ISO_YEAR = 4;

export function brnCalendarOptionalFirstWeek(raw: unknown): BrnCalendarFirstWeekContainsDate | undefined {
	const day = brnCalendarOptionalNumber(raw);
	if (day === undefined) return undefined;
	return day === FIRST_WEEK_OF_THE_ISO_YEAR ? FIRST_WEEK_OF_THE_ISO_YEAR : 1;
}

export function injectBrnCalendarSettings(inputs: BrnCalendarConfigInputs): BrnCalendarSettings {
	const config = injectBrnCalendarConfig();
	const ISOWeek = computed(() => inputs.ISOWeek() ?? config.ISOWeek);
	const week = computed(() =>
		brnCalendarWeekRulesOf({
			ISOWeek: ISOWeek(),
			weekStartsOn: inputs.weekStartsOn() ?? config.weekStartsOn,
			firstWeekContainsDate: inputs.firstWeekContainsDate() ?? config.firstWeekContainsDate,
		}),
	);
	return {
		mode: computed(() => inputs.mode() ?? config.mode),
		weekStartsOn: computed(() => week().weekStartsOn),
		firstWeekContainsDate: computed(() => week().firstWeekContainsDate),
		ISOWeek,
		numberOfMonths: computed(() => inputs.numberOfMonths() ?? config.numberOfMonths),
		preserveTime: computed(() => inputs.preserveTime() ?? config.preserveTime),
		homeEndScope: computed(() => inputs.homeEndScope() ?? config.homeEndScope),
		tabStop: computed(() => inputs.tabStop() ?? config.tabStop),
		monthPickFocus: computed(() => inputs.monthPickFocus() ?? config.monthPickFocus),
		resetOnSelect: computed(() => inputs.resetOnSelect() ?? config.resetOnSelect),
	};
}

const YEAR_SIDES: Record<BrnCalendarYearKey, { readonly side: string; readonly month: string }> = {
	yearsBefore: { side: 'before', month: 'startMonth' },
	yearsAfter: { side: 'after', month: 'endMonth' },
};

function wholeYears(name: BrnCalendarYearKey, years: number): number {
	if (Number.isInteger(years)) return years;
	const { side, month } = YEAR_SIDES[name];
	throw new Error(
		`BrnCalendar: ${name} must be a whole number, got ${years}. ` +
			`The year select counts that many years ${side} the year of today. ` +
			`Fix: set \`${name}\` to a whole number such as 10, or set \`${month}\`, whose year then ends the list on that side.`,
	);
}

export function injectBrnCalendarYearSettings(inputs: BrnCalendarYearConfigInputs): BrnCalendarYearSettings {
	const config = injectBrnCalendarConfig();
	return {
		yearsBefore: computed(() => wholeYears('yearsBefore', inputs.yearsBefore() ?? config.yearsBefore)),
		yearsAfter: computed(() => wholeYears('yearsAfter', inputs.yearsAfter() ?? config.yearsAfter)),
	};
}
