import { isDevMode } from '@angular/core';
import type { BrnCalendarSettings } from './brn-calendar-config';
import { BRN_CALENDAR_NEVER, type BrnCalendarDateDisabled, type BrnCalendarDateHidden } from './brn-calendar-control';
import type { BrnCalendarOwner } from './brn-calendar-token';
import { brnCalendarReachOf } from './model/brn-calendar-availability';
import type { BrnCalendarDates } from './model/brn-calendar-dates';
import type { BrnCalendarContext, BrnCalendarModifiers } from './model/brn-calendar-model';
import { brnCalendarSelectionOf, type BrnCalendarValue } from './model/brn-calendar-selection';
import {
	brnCalendarValidDate,
	brnCalendarValidMatchers,
	brnCalendarValidModifiers,
	brnCalendarValidValue,
	brnRequireCalendarDate,
} from './model/brn-calendar-valid';

export interface BrnCalendarContextSource<D> {
	readonly settings: BrnCalendarSettings;
	readonly today: () => D | undefined;
	readonly defaultFocusedDate: () => D | undefined;
	readonly month: () => D | undefined;
	readonly timeZone: () => string | undefined;
	readonly min: () => D | undefined;
	readonly max: () => D | undefined;
	readonly startMonth: () => D | undefined;
	readonly endMonth: () => D | undefined;
	readonly dateDisabled: () => BrnCalendarDateDisabled<D> | undefined;
	readonly dateHidden: () => BrnCalendarDateHidden<D> | undefined;
	readonly showOutsideDays: () => boolean | undefined;
	readonly modifiers: () => BrnCalendarModifiers<D> | undefined;
	readonly pagedNavigation: () => boolean | undefined;
	readonly fixedWeeks: () => boolean | undefined;
	readonly disableNavigation: () => boolean | undefined;
	readonly disabled: () => boolean;
	readonly readOnly: () => boolean;
	readonly minSelected: () => number | undefined;
	readonly maxSelected: () => number | undefined;
	readonly excludeDisabled: () => boolean | undefined;
	readonly value: () => BrnCalendarValue<D>;
}

const NO_MODIFIERS = Object.freeze({});

const LIMITS = [
	'min',
	'max',
	'startMonth',
	'endMonth',
	'dateDisabled',
	'dateHidden',
	'minSelected',
	'maxSelected',
	'excludeDisabled',
] as const;

export type BrnCalendarLimitSource<D> = Pick<BrnCalendarContextSource<D>, (typeof LIMITS)[number]>;

function givenLimits<D>(
	source: BrnCalendarLimitSource<D>,
	owner: BrnCalendarOwner<D> | null,
): BrnCalendarLimitSource<D> {
	if (owner === null) return source;
	const own = isDevMode() ? LIMITS.find((name) => source[name]() !== undefined) : undefined;
	if (own === undefined) return owner;
	throw new Error(
		`The calendar of a date picker has its own ${own}. The date picker could take a typed date that its calendar refuses. ` +
			`Fix: set \`${own}\` on the date picker, not on its calendar.`,
	);
}

export function brnCalendarValidLimits<D>(
	dates: BrnCalendarDates<D>,
	given: BrnCalendarLimitSource<D>,
): BrnCalendarLimitSource<D> {
	return {
		min: () => brnCalendarValidDate(dates, given.min()),
		max: () => brnCalendarValidDate(dates, given.max()),
		startMonth: () => brnCalendarValidDate(dates, given.startMonth()),
		endMonth: () => brnCalendarValidDate(dates, given.endMonth()),
		dateDisabled: () => brnCalendarValidMatchers(dates, given.dateDisabled() ?? BRN_CALENDAR_NEVER),
		dateHidden: () => brnCalendarValidMatchers(dates, given.dateHidden() ?? BRN_CALENDAR_NEVER),
		minSelected: () => given.minSelected(),
		maxSelected: () => given.maxSelected(),
		excludeDisabled: () => given.excludeDisabled(),
	};
}

export function brnCalendarLimitsOf<D>(
	dates: BrnCalendarDates<D>,
	source: BrnCalendarLimitSource<D>,
	owner: BrnCalendarOwner<D> | null,
): BrnCalendarLimitSource<D> {
	return brnCalendarValidLimits(dates, givenLimits(source, owner));
}

export function brnCalendarContextOf<D>(
	dates: BrnCalendarDates<D>,
	now: D,
	required: boolean,
	source: BrnCalendarContextSource<D>,
	owner: BrnCalendarOwner<D> | null = null,
): BrnCalendarContext<D> {
	const limits = brnCalendarLimitsOf(dates, source, owner);
	return {
		dates,
		today: brnCalendarValidDate(dates, source.today()) ?? now,
		defaultFocused: brnRequireCalendarDate(dates, 'defaultFocusedDate', source.defaultFocusedDate()) ?? null,
		month: brnRequireCalendarDate(dates, 'month', source.month()) ?? null,
		min: limits.min() ?? null,
		max: limits.max() ?? null,
		...brnCalendarReachOf(dates, limits.startMonth() ?? null, limits.endMonth() ?? null),
		dateDisabled: limits.dateDisabled() ?? BRN_CALENDAR_NEVER,
		dateHidden: limits.dateHidden() ?? BRN_CALENDAR_NEVER,
		showOutsideDays: source.showOutsideDays() ?? true,
		modifiers: brnCalendarValidModifiers(dates, source.modifiers() ?? NO_MODIFIERS),
		timeZone: source.timeZone() ?? owner?.timeZone() ?? null,
		weekStartsOn: source.settings.weekStartsOn(),
		homeEndScope: source.settings.homeEndScope(),
		tabStop: source.settings.tabStop(),
		monthPickFocus: source.settings.monthPickFocus(),
		numberOfMonths: source.settings.numberOfMonths(),
		pagedNavigation: source.pagedNavigation() ?? false,
		fixedWeeks: source.fixedWeeks() ?? false,
		disableNavigation: source.disableNavigation() ?? false,
		disabled: source.disabled(),
		readOnly: source.readOnly(),
		preserveTime: source.settings.preserveTime(),
		selection: brnCalendarSelectionOf(
			{
				mode: source.settings.mode(),
				required: required || (owner?.required() ?? false),
				min: limits.minSelected() ?? 0,
				max: limits.maxSelected() ?? null,
				excludeDisabled: limits.excludeDisabled() ?? false,
				resetOnSelect: source.settings.resetOnSelect(),
			},
			brnCalendarValidValue(dates, source.value()),
		),
	};
}
