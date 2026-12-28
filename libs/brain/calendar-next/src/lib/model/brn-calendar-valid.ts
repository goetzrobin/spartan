import type { BrnCalendarDates } from './brn-calendar-dates';
import {
	brnCalendarMatcherList,
	brnCalendarSortedMatcher,
	type BrnCalendarMatcher,
	type BrnCalendarMatchers,
} from './brn-calendar-matchers';
import type { BrnCalendarModifiers } from './brn-calendar-model';
import {
	brnCalendarIsList,
	brnCalendarIsRange,
	type BrnCalendarSameDates,
	type BrnCalendarValue,
} from './brn-calendar-selection';

type Clock<D> = Pick<BrnCalendarDates<D>, 'getTime'>;

export function brnCalendarIsValid<D>(dates: Clock<D>, date: D): boolean {
	return !Number.isNaN(dates.getTime(date));
}

export function brnCalendarValidDate<D>(dates: Clock<D>, date: D | null | undefined): D | undefined {
	return date !== null && date !== undefined && brnCalendarIsValid(dates, date) ? date : undefined;
}

export function brnCalendarSameOrInvalid<D>(dates: Clock<D>, same: BrnCalendarSameDates<D>): BrnCalendarSameDates<D> {
	return (one, other) => {
		const valid = brnCalendarIsValid(dates, one);
		return valid === brnCalendarIsValid(dates, other) && (!valid || same(one, other));
	};
}

export function brnRequireCalendarDate<D>(dates: Clock<D>, name: string, date: D | undefined): D | undefined {
	if (date === undefined || brnCalendarIsValid(dates, date)) return date;
	throw new Error(
		`The calendar input \`${name}\` is an invalid date. The calendar cannot find a month for it. ` +
			`Fix: pass a valid date to \`${name}\`, or \`null\` to leave it out.`,
	);
}

export function brnCalendarValidValue<D>(dates: Clock<D>, value: BrnCalendarValue<D>): BrnCalendarValue<D> {
	if (value === null) return null;
	if (brnCalendarIsList(value)) {
		return value.every((date) => brnCalendarIsValid(dates, date))
			? value
			: value.filter((date) => brnCalendarIsValid(dates, date));
	}
	if (brnCalendarIsRange(value)) {
		const start = brnCalendarValidDate(dates, value.start) ?? null;
		const end = brnCalendarValidDate(dates, value.end) ?? null;
		return start === value.start && end === value.end ? value : { start, end };
	}
	return brnCalendarIsValid(dates, value) ? value : null;
}

function validMatcher<D>(dates: Clock<D>, matcher: BrnCalendarMatcher<D>): BrnCalendarMatcher<D> {
	const kind = brnCalendarSortedMatcher(matcher);
	const valid = (date: D | null | undefined): boolean =>
		date === null || date === undefined || brnCalendarIsValid(dates, date);
	switch (kind.kind) {
		case 'boolean':
		case 'function':
		case 'day-of-week': {
			return matcher;
		}
		case 'date': {
			return valid(kind.date) ? matcher : false;
		}
		case 'range': {
			return valid(kind.range.from) && valid(kind.range.to) ? matcher : false;
		}
		case 'interval': {
			if (valid(kind.before) && valid(kind.after)) return matcher;
			if (valid(kind.before)) return { before: kind.before };
			return valid(kind.after) ? { after: kind.after } : false;
		}
		case 'after': {
			return valid(kind.after) ? matcher : false;
		}
		case 'before': {
			return valid(kind.before) ? matcher : false;
		}
	}
}

export function brnCalendarValidMatchers<D>(
	dates: Clock<D>,
	matchers: BrnCalendarMatchers<D>,
): readonly BrnCalendarMatcher<D>[] {
	return brnCalendarMatcherList(matchers).flatMap((matcher) =>
		Array.isArray(matcher)
			? brnCalendarValidMatchers(dates, matcher as readonly BrnCalendarMatcher<D>[])
			: [validMatcher(dates, matcher)],
	);
}

export function brnCalendarValidModifiers<D>(
	dates: Clock<D>,
	modifiers: BrnCalendarModifiers<D>,
): BrnCalendarModifiers<D> {
	return Object.fromEntries(
		Object.entries(modifiers).map(([name, matchers]) => [name, brnCalendarValidMatchers(dates, matchers ?? false)]),
	);
}
