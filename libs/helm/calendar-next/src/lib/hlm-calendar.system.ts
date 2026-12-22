import { type BrnDateAdapter, brnEthiopicNumerals } from '@spartan-ng/brain/date-time';
import type { HlmCalendarNumerals } from './hlm-calendar.numerals';
import type { HlmCalendarSystem, HlmCalendarTextSettings } from './hlm-calendar.token';

const DAY_MS = 86_400_000;
const EPOCH_WEEKDAY = 4;
const DAYS_PER_WEEK = 7;

/** The texts of a calendar that is not the Gregorian one. */
export interface HlmCalendarSystemNames<D> {
	readonly caption: (month: D) => string;
	readonly yearFirst: boolean;
	readonly monthName: (month: D) => string;
	readonly dayLabel: (date: D) => string;
	/** Null: print the number as in the Gregorian calendar. */
	readonly number: (value: number) => string | null;
}

/**
 * The day of a date as midnight UTC, whatever zone the adapter works in. A day starts on the UTC day of the same
 * date, or on the one before it in a zone ahead of UTC: the weekday tells which.
 */
function utcDayOf<D>(dates: BrnDateAdapter<D>, date: D): number {
	const nearest = Math.floor(dates.getTime(dates.startOfDay(date)) / DAY_MS);
	const weekday = (((nearest + EPOCH_WEEKDAY) % DAYS_PER_WEEK) + DAYS_PER_WEEK) % DAYS_PER_WEEK;
	return (nearest + ((dates.getDay(date) - weekday + DAYS_PER_WEEK) % DAYS_PER_WEEK)) * DAY_MS;
}

/** A day in the middle of the month. */
function middleOf<D>(dates: BrnDateAdapter<D>, date: D): number {
	const start = dates.startOfMonth(date);
	const days = dates.getDate(dates.endOfMonth(start));
	return utcDayOf(dates, start) + Math.floor(days / 2) * DAY_MS;
}

/** The parts without the era, and without the space, the comma or the brackets that set it apart. */
export function hlmCalendarWithoutEra(parts: readonly Intl.DateTimeFormatPart[]): readonly Intl.DateTimeFormatPart[] {
	return parts.flatMap((part, index) => {
		if (part.type === 'era') return [];
		if (parts[index + 1]?.type === 'era') return [{ ...part, value: part.value.replace(/[\s,،(]+$/, '') }];
		if (parts[index - 1]?.type !== 'era') return [part];
		const value = part.value.replace(/^\)/, '');
		return [{ ...part, value: index === 1 ? value.trimStart() : value }];
	});
}

/** Throws when the adapter counts in another calendar: its days would get the month names of the wrong year. */
function checkAdapter<D>(calendar: HlmCalendarSystem, dates: BrnDateAdapter<D>): void {
	const now = dates.now();
	const format = new Intl.DateTimeFormat('en-US', {
		calendar,
		year: 'numeric',
		numberingSystem: 'latn',
		timeZone: 'UTC',
	});
	const year = Number(format.formatToParts(middleOf(dates, now)).find((part) => part.type === 'year')?.value);
	if (year === dates.getYear(now)) return;
	throw new Error(
		`The date adapter does not count in the calendar "${calendar}". It says this is the year ${dates.getYear(now)}, and the calendar says ${year}. Fix: provide the date adapter of the calendar, or set \`calendar\` to the one of your adapter.`,
	);
}

/**
 * Telugu asks for the era, which is dropped afterwards. Without it Intl uses a broken pattern for a month and a year:
 * Chromium prints the Gregorian year, and Node 22 aborts in `formatToParts`, which ends a server that renders the page.
 */
function captionEra(locale: string): Intl.DateTimeFormatOptions {
	return new Intl.Locale(locale).language === 'te' ? { era: 'short' } : {};
}

function textOf(parts: readonly Intl.DateTimeFormatPart[]): string {
	return parts.map((part) => part.value).join('');
}

/** Whether the format writes the year before the month. */
export function hlmCalendarYearFirst(format: Intl.DateTimeFormat, date: number): boolean {
	const parts = format.formatToParts(date).map((part) => part.type);
	return parts.includes('year') && parts.indexOf('year') < parts.indexOf('month');
}

function printsEthiopicNumbers(calendar: HlmCalendarSystem, numerals: HlmCalendarNumerals | undefined): boolean {
	return calendar === 'ethiopic' && numerals === 'geez';
}

export function hlmCalendarSystemNames<D>(
	settings: HlmCalendarTextSettings,
	dates: BrnDateAdapter<D>,
): HlmCalendarSystemNames<D> {
	const calendar = settings.calendar();
	checkAdapter(calendar, dates);
	const ethiopicNumbers = printsEthiopicNumbers(calendar, settings.numerals());
	const shared = { calendar, timeZone: 'UTC', numberingSystem: ethiopicNumbers ? 'latn' : settings.numerals() };
	const caption = new Intl.DateTimeFormat(settings.locale(), {
		month: 'long',
		year: 'numeric',
		...captionEra(settings.locale()),
		...shared,
	});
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
		yearFirst: hlmCalendarYearFirst(caption, middleOf(dates, dates.now())),
		caption: (date) => printed(textOf(hlmCalendarWithoutEra(caption.formatToParts(middleOf(dates, date))))),
		monthName: (date) => month.format(middleOf(dates, date)),
		dayLabel: (date) => {
			const ofMonth = day.formatToParts(middleOf(dates, date));
			const parts = day.formatToParts(utcDayOf(dates, date)).map((part) => {
				if (part.type === 'day') return { ...part, value: dayNumber.format(dates.getDate(date)) };
				if (part.type !== 'month' && part.type !== 'year') return part;
				return ofMonth.find((each) => each.type === part.type) ?? part;
			});
			return printed(textOf(hlmCalendarWithoutEra(parts)));
		},
		number: (value) => (ethiopicNumbers ? brnEthiopicNumerals(value) : null),
	};
}
