import { type BrnDateAdapter, brnEthiopicNumerals } from '@spartan-ng/brain/date-time';
import type { HlmCalendarNumerals } from './hlm-calendar.numerals';
import type { HlmCalendarSystem, HlmCalendarTextSettings } from './hlm-calendar.token';

const DAY_MS = 86_400_000;
const EPOCH_WEEKDAY = 4;
const DAYS_PER_WEEK = 7;

/** The texts of a calendar that is not the Gregorian one. */
export interface HlmCalendarSystemNames<D> {
	readonly caption: (month: D) => string;
	readonly monthName: (month: D) => string;
	readonly dayLabel: (date: D) => string;
	/** Null: print the number as in the Gregorian calendar. */
	readonly number: (value: number) => string | null;
}

/**
 * The day of a date as midnight UTC, whatever zone the adapter works in. The start of a day lies less than a day
 * away from it, so of the UTC days around it the one with the same weekday is the day.
 */
function utcDayOf<D>(dates: BrnDateAdapter<D>, date: D): number {
	const nearest = Math.floor(dates.getTime(dates.startOfDay(date)) / DAY_MS);
	const weekday = (((nearest + EPOCH_WEEKDAY) % DAYS_PER_WEEK) + DAYS_PER_WEEK) % DAYS_PER_WEEK;
	const ahead = (dates.getDay(date) - weekday + DAYS_PER_WEEK) % DAYS_PER_WEEK;
	return (nearest + (ahead > 1 ? ahead - DAYS_PER_WEEK : ahead)) * DAY_MS;
}

/** A day in the middle of the month: Intl and the adapter can differ by a day or two on where a Hijri month starts. */
function middleOf<D>(dates: BrnDateAdapter<D>, date: D): number {
	const start = dates.startOfMonth(date);
	const days = dates.getDate(dates.endOfMonth(start));
	return utcDayOf(dates, start) + Math.floor(days / 2) * DAY_MS;
}

/** The parts without the era and the space or comma before it. */
function withoutEra(parts: readonly Intl.DateTimeFormatPart[]): readonly Intl.DateTimeFormatPart[] {
	return parts.filter(
		(part, index) => part.type !== 'era' && !(part.type === 'literal' && parts[index + 1]?.type === 'era'),
	);
}

function textOf(parts: readonly Intl.DateTimeFormatPart[]): string {
	return parts.map((part) => part.value).join('');
}

function printsEthiopicNumbers(calendar: HlmCalendarSystem, numerals: HlmCalendarNumerals | undefined): boolean {
	return calendar === 'ethiopic' && numerals === 'geez';
}

export function hlmCalendarSystemNames<D>(
	settings: HlmCalendarTextSettings,
	dates: BrnDateAdapter<D>,
): HlmCalendarSystemNames<D> {
	const calendar = settings.calendar();
	const ethiopicNumbers = printsEthiopicNumbers(calendar, settings.numerals());
	const shared = { calendar, timeZone: 'UTC', numberingSystem: settings.numerals() };
	const caption = new Intl.DateTimeFormat(settings.locale(), { month: 'long', year: 'numeric', ...shared });
	const month = new Intl.DateTimeFormat(settings.locale(), { month: 'short', ...shared });
	const day = new Intl.DateTimeFormat(settings.locale(), {
		weekday: 'long',
		day: 'numeric',
		month: 'long',
		year: 'numeric',
		...shared,
	});
	const dayNumber = new Intl.NumberFormat(settings.locale(), {
		numberingSystem: day.resolvedOptions().numberingSystem,
		useGrouping: false,
	});
	const printed = (text: string): string =>
		ethiopicNumbers ? text.replace(/\d+/g, (digits) => brnEthiopicNumerals(Number(digits))) : text;
	return {
		caption: (date) => printed(textOf(withoutEra(caption.formatToParts(middleOf(dates, date))))),
		monthName: (date) => month.format(middleOf(dates, date)),
		dayLabel: (date) => {
			const ofMonth = day.formatToParts(middleOf(dates, date));
			const parts = day.formatToParts(utcDayOf(dates, date)).map((part) => {
				if (part.type === 'day') return { ...part, value: dayNumber.format(dates.getDate(date)) };
				if (part.type !== 'month' && part.type !== 'year') return part;
				return ofMonth.find((each) => each.type === part.type) ?? part;
			});
			return printed(textOf(calendar === 'islamic-umalqura' ? parts : withoutEra(parts)));
		},
		number: (value) => (ethiopicNumbers ? brnEthiopicNumerals(value) : null),
	};
}
