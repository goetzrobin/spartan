import { TestBed } from '@angular/core/testing';
import {
	BrnNativeDateAdapter,
	BrnUtcDateAdapter,
	brnHijriDateAdapter,
	provideHijriDateAdapter,
} from '@spartan-ng/brain/date-time';
import { beforeEach, describe, expect, it } from 'vitest';
import {
	at,
	days,
	grids,
	next,
	press,
	previous,
	renderCalendar,
	tabbable,
	text,
	ymd,
	type BrnTestCalendar,
} from './brn-calendar-host.test';
import { brnCalendarNavMonths } from './model/brn-calendar-availability';
import type { BrnCalendarContext } from './model/brn-calendar-model';
import { calendarContext } from './model/brn-calendar-table-fixture.test';
import { brnCalendarYearCells } from './model/brn-calendar-view-cells';
import { brnCalendarViewStepTarget } from './model/brn-calendar-view-steps';
import { brnCalendarYearOptions } from './model/brn-calendar-views';
import {
	BRN_CALENDAR_ISO_WEEK_RULES,
	brnCalendarWeekNumber,
	type BrnCalendarWeekRules,
} from './model/brn-calendar-week-number';

const hijri = brnHijriDateAdapter(new BrnUtcDateAdapter());
const utc = (year: number, month: number, day: number): Date => new Date(Date.UTC(year, month - 1, day));
const iso = (date: Date | null): string => (date === null ? 'none' : date.toISOString().slice(0, 10));
const FIRST = utc(1924, 8, 1);
const LAST = utc(2077, 11, 16);
const SUNDAY_WEEKS: BrnCalendarWeekRules = { weekStartsOn: 0, firstWeekContainsDate: 1 };

const context = (): BrnCalendarContext<Date> =>
	calendarContext({ dates: hijri, today: LAST, ...brnCalendarNavMonths(hijri, null, null) });

describe('the months of a date adapter with a first and a last date', () => {
	const months = (start: Date | null, end: Date | null): readonly string[] => {
		const { navStart, navEnd } = brnCalendarNavMonths(hijri, start, end);
		return [iso(navStart), iso(navEnd)];
	};

	it('are the limits when the calendar has none of its own', () => {
		expect(months(null, null)).toEqual(['1924-08-01', '2077-11-16']);
	});

	it('take a limit of the calendar inside them and hold one outside them', () => {
		expect(months(utc(2024, 7, 20), utc(2024, 9, 20))).toEqual(['2024-07-07', '2024-10-03']);
		expect(months(utc(1900, 1, 1), utc(2100, 1, 1))).toEqual(['1924-08-01', '2077-11-16']);
		expect(months(utc(2100, 1, 1), utc(1900, 1, 1))).toEqual(['2077-10-18', '1924-08-30']);
	});

	it('are no limits when the adapter has none', () => {
		const native = new BrnNativeDateAdapter();
		expect(brnCalendarNavMonths(native, null, null)).toEqual({ navStart: null, navEnd: null });
	});

	it('list every supported year in the year select', () => {
		const options = brnCalendarYearOptions(context(), LAST, { before: 1, after: 1 });
		expect([options.length, options[0]?.value, options.at(-1)?.value]).toEqual([158, 1343, 1500]);
		expect(options.some(({ disabled }) => disabled)).toBe(false);
	});

	it('leave the years before the first and after the last closed in the year view', () => {
		const open = (cursor: Date): readonly number[] =>
			brnCalendarYearCells(context(), cursor, cursor)
				.filter(({ disabled }) => !disabled)
				.map(({ value }) => value);
		expect(open(FIRST)).toEqual([1343]);
		expect(open(LAST)).toEqual([1500]);
	});

	it('end the pages of the month view and of the year view', () => {
		for (const kind of ['months', 'years'] as const) {
			const target = (cursor: Date, step: 1 | -1): string =>
				iso(brnCalendarViewStepTarget({ kind, focused: cursor, month: cursor, cursor }, context(), step));
			expect([target(FIRST, -1), target(LAST, 1)]).toEqual(['none', 'none']);
			expect(target(FIRST, 1)).not.toBe('none');
			expect(target(LAST, -1)).not.toBe('none');
		}
	});
});

describe('the week numbers at the first and the last date', () => {
	const number = (date: Date, rules: BrnCalendarWeekRules): number | null => brnCalendarWeekNumber(hijri, date, rules);

	it('has no number for a week of the year before the first year', () => {
		expect(number(utc(1924, 7, 28), BRN_CALENDAR_ISO_WEEK_RULES)).toBeNull();
		expect(number(utc(1924, 8, 3), BRN_CALENDAR_ISO_WEEK_RULES)).toBeNull();
		expect(number(utc(1924, 8, 4), BRN_CALENDAR_ISO_WEEK_RULES)).toBe(1);
		expect(number(utc(1924, 7, 27), SUNDAY_WEEKS)).toBe(1);
	});

	it('counts the week that begins the year after the last year', () => {
		expect(number(utc(2077, 11, 8), BRN_CALENDAR_ISO_WEEK_RULES)).toBe(50);
		expect(number(utc(2077, 11, 15), BRN_CALENDAR_ISO_WEEK_RULES)).toBe(1);
	});
});

describe('a calendar at the first and the last date of its date adapter', () => {
	beforeEach(() => {
		TestBed.configureTestingModule({ providers: provideHijriDateAdapter() });
	});

	const shown = (date: Date, configure: (host: BrnTestCalendar) => void = () => undefined) =>
		renderCalendar((host) => {
			host.defaultFocusedDate.set(date);
			configure(host);
		});
	const open = (): HTMLButtonElement[] => days().filter((day) => !day.disabled);
	const beyond = (): HTMLButtonElement[] =>
		days().filter((day) => day.getAttribute('data-brn-calendar-day')?.startsWith('beyond-'));

	it('hides the days beyond them, marks them outside and does not let them be picked', async () => {
		for (const [date, count] of [
			[at(1924, 8, 1), 5],
			[at(2077, 11, 16), 4],
		] as const) {
			const { fixture, host } = await shown(date);
			expect(beyond()).toHaveLength(count);
			for (const day of beyond()) {
				expect(day).toHaveAttribute('data-hidden');
				expect(day).toHaveAttribute('data-outside');
				expect(day).toBeDisabled();
				day.click();
			}
			expect(host.changes).toEqual([]);
			const keys = days().map((day) => day.getAttribute('data-brn-calendar-day'));
			expect(new Set(keys).size).toBe(keys.length);
			fixture.destroy();
		}
	});

	it('has no month before the first and after the last', async () => {
		const { fixture } = await shown(at(1924, 8, 1));
		expect([previous(), next()].map((button) => button.hasAttribute('aria-disabled'))).toEqual([true, false]);
		fixture.destroy();
		await shown(at(2077, 11, 16));
		expect([previous(), next()].map((button) => button.hasAttribute('aria-disabled'))).toEqual([false, true]);
	});

	it.each([
		['first', at(1924, 8, 2), ['ArrowLeft', 'ArrowLeft', 'ArrowUp', 'PageUp'], '1924-8-1'],
		['last', at(2077, 11, 15), ['ArrowRight', 'ArrowRight', 'ArrowDown', 'PageDown'], '2077-11-16'],
	] as const)('stops the keyboard at the %s date and keeps its tab stop', async (_name, start, keys, end) => {
		const { host, update } = await shown(start);
		tabbable()?.focus();
		await update();
		for (const key of keys) {
			press(tabbable(), key);
			await update();
			expect(tabbable()).toHaveFocus();
		}
		expect(ymd(host.focusChanges.at(-1))).toBe(end);
	});

	it('shows the last three months once each when it is asked for three', async () => {
		await shown(at(2077, 11, 16), (host) => host.numberOfMonths.set(3));
		expect(grids()).toHaveLength(3);
		const first = grids().map((grid) =>
			days(grid)
				.find((day) => !day.hasAttribute('data-outside'))
				?.getAttribute('data-brn-calendar-day'),
		);
		expect(first).toEqual(['1500-9-1', '1500-10-1', '1500-11-1']);
	});

	it('shows a month once when fewer months are supported than it is asked for', async () => {
		await shown(at(2077, 11, 16), (host) => {
			host.numberOfMonths.set(3);
			host.startMonth.set(at(2077, 11, 16));
		});
		expect(open().filter((day) => text(day) === '16')).toHaveLength(1);
	});
});
