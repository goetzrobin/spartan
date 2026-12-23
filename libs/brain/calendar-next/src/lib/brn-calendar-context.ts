import type { BrnCalendarSettings } from './brn-calendar-config';
import { BRN_CALENDAR_NEVER, type BrnCalendarDateDisabled, type BrnCalendarDateHidden } from './brn-calendar-control';
import type { BrnCalendarOwner } from './brn-calendar-token';
import { brnCalendarReachOf } from './model/brn-calendar-availability';
import type { BrnCalendarDates } from './model/brn-calendar-dates';
import type { BrnCalendarContext, BrnCalendarModifiers } from './model/brn-calendar-model';
import { brnCalendarSelectionOf, type BrnCalendarValue } from './model/brn-calendar-selection';

export interface BrnCalendarContextSource<D> {
	readonly settings: BrnCalendarSettings;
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

export function brnCalendarContextOf<D>(
	dates: BrnCalendarDates<D>,
	today: D,
	required: boolean,
	source: BrnCalendarContextSource<D>,
	owner: BrnCalendarOwner<D> | null = null,
): BrnCalendarContext<D> {
	return {
		dates,
		today,
		defaultFocused: source.defaultFocusedDate() ?? null,
		month: source.month() ?? null,
		min: source.min() ?? owner?.min() ?? null,
		max: source.max() ?? owner?.max() ?? null,
		...brnCalendarReachOf(dates, source.startMonth() ?? null, source.endMonth() ?? null),
		dateDisabled: source.dateDisabled() ?? owner?.dateDisabled() ?? BRN_CALENDAR_NEVER,
		dateHidden: source.dateHidden() ?? BRN_CALENDAR_NEVER,
		showOutsideDays: source.showOutsideDays() ?? true,
		modifiers: source.modifiers() ?? NO_MODIFIERS,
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
				min: source.minSelected() ?? owner?.minSelected() ?? 0,
				max: source.maxSelected() ?? owner?.maxSelected() ?? null,
				excludeDisabled: source.excludeDisabled() ?? owner?.excludeDisabled() ?? false,
				resetOnSelect: source.settings.resetOnSelect(),
			},
			source.value(),
		),
	};
}
