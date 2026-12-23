import { TestBed } from '@angular/core/testing';
import {
	BrnDateAdapterToken,
	BrnNativeDateAdapter,
	BrnUtcDateAdapter,
	brnHijriDateAdapter,
	provideHijriDateAdapter,
	type BrnDateAdapter,
	type BrnDateUnits,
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
import { brnCalendarNavMonths, brnCalendarReachOf, brnCalendarResolve } from './model/brn-calendar-availability';
import { brnCalendarKeyMove } from './model/brn-calendar-keys';
import type { BrnCalendarMatchers } from './model/brn-calendar-matchers';
import type { BrnCalendarContext } from './model/brn-calendar-model';
import { BRN_CALENDAR_UTC_DATES, calendarContext } from './model/brn-calendar-table-fixture.test';
import { brnCalendarMonthCells, brnCalendarYearCells } from './model/brn-calendar-view-cells';
import { brnCalendarViewKeyTarget, brnCalendarViewStepTarget } from './model/brn-calendar-view-keys';
import { brnCalendarMonthOptions, brnCalendarWeeks, brnCalendarYearOptions } from './model/brn-calendar-views';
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
	calendarContext({
		dates: hijri,
		today: LAST,
		...brnCalendarReachOf(hijri, null, null),
	});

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

	it('cut the years around today in the year select, and end it only where the calendar sets a month', () => {
		const years = (today: Date, before: number | null, after: number | null) => {
			const options = brnCalendarYearOptions({ ...context(), today }, today, { before, after });
			expect(options.some(({ disabled }) => disabled)).toBe(false);
			return [options[0]?.value, options.at(-1)?.value];
		};
		expect(years(LAST, 1, 1)).toEqual([1499, 1500]);
		expect(years(FIRST, 1, 1)).toEqual([1343, 1344]);
		expect(years(LAST, null, 1)).toEqual([1343, 1500]);
		expect(years(FIRST, 1, null)).toEqual([1343, 1500]);
	});

	it('count the years of the year select from the nearest supported year when today lies outside', () => {
		const dates = {
			...BRN_CALENDAR_UTC_DATES,
			supportedDates: () => ({ first: utc(1900, 1, 1), last: utc(2000, 12, 31) }),
		};
		const years = (today: Date, shown: Date, before: number, after: number) => {
			const limited = calendarContext({ dates, today, ...brnCalendarReachOf(dates, null, null) });
			return brnCalendarYearOptions(limited, shown, { before, after }).map(({ value }) => value);
		};
		expect(years(utc(2026, 5, 15), utc(2000, 1, 1), 2, 3)).toEqual([1998, 1999, 2000]);
		expect(years(utc(1850, 5, 15), utc(1900, 1, 1), 2, 3)).toEqual([1900, 1901, 1902, 1903]);
	});

	it('leave the years before the first and after the last closed in the year view', () => {
		const open = (cursor: Date): readonly number[] =>
			brnCalendarYearCells(context(), cursor, cursor)
				.filter(({ disabled }) => !disabled)
				.map(({ value }) => value);
		expect(open(FIRST)).toEqual([1343]);
		expect(open(LAST)).toEqual([1500]);
	});

	it('keep the cell of a key that would go past them', () => {
		const target = (kind: 'months' | 'years', cursor: Date, key: string): string =>
			iso(brnCalendarViewKeyTarget({ kind, focused: cursor, month: cursor, cursor }, context(), key, 'ltr'));
		const june = hijri.add(FIRST, { months: 5 });
		const next = hijri.add(FIRST, { years: 1 });
		expect([target('months', june, 'PageUp'), target('months', FIRST, 'ArrowLeft')]).toEqual([iso(june), iso(FIRST)]);
		expect([target('years', next, 'ArrowUp'), target('years', next, 'PageUp')]).toEqual([iso(next), iso(next)]);
		expect(target('years', next, 'ArrowLeft')).toBe(iso(FIRST));
		const last = hijri.startOfMonth(hijri.subtract(LAST, { months: 5 }));
		expect(target('months', last, 'PageDown')).toBe(iso(last));
	});

	it('keep the month of the cursor when End or a page button reaches the last year', () => {
		const spring = hijri.set(LAST, { month: 2, day: 1 });
		const at1490 = hijri.subtract(spring, { years: 10 });
		const years = (cursor: Date) => ({ kind: 'years', focused: cursor, month: cursor, cursor }) as const;
		expect(iso(brnCalendarViewKeyTarget(years(spring), context(), 'End', 'ltr'))).toBe(iso(spring));
		expect(iso(brnCalendarViewStepTarget(years(at1490), context(), 1))).toBe(iso(spring));
	});

	it('do not mark a cell as today when today lies outside them', () => {
		const later = { ...context(), today: utc(2200, 1, 1) };
		expect(brnCalendarYearCells(later, LAST, LAST).some(({ today }) => today)).toBe(false);
		expect(brnCalendarMonthCells(later, LAST, LAST).some(({ today }) => today)).toBe(false);
		expect(brnCalendarYearCells(context(), LAST, LAST).filter(({ today }) => today)).toHaveLength(1);
	});

	it('are where the page keys end on a day, as at a min and a max', () => {
		const reached = (
			date: Date,
			key: string,
			shift: readonly 'Shift'[] = [],
			closed: BrnCalendarMatchers<Date> = false,
		) => {
			const limited = { ...context(), dateDisabled: closed };
			const move = brnCalendarKeyMove(limited, key, shift, date, 'ltr');
			return iso(move === null ? null : brnCalendarResolve(move.limits, move.target, move.step));
		};
		const middle = hijri.add(FIRST, { days: 14 });
		const inFirstYear = hijri.add(middle, { months: 5 });
		expect([reached(middle, 'PageUp'), reached(inFirstYear, 'PageUp', ['Shift'])]).toEqual([iso(FIRST), iso(FIRST)]);
		const late = hijri.subtract(LAST, { days: 14 });
		const inLastYear = hijri.subtract(late, { months: 5 });
		expect([reached(late, 'PageDown'), reached(inLastYear, 'PageDown', ['Shift'])]).toEqual([iso(LAST), iso(LAST)]);
		const weekend = { dayOfWeek: [5, 6] };
		expect([reached(middle, 'PageUp', [], weekend), reached(late, 'PageDown', [], { dayOfWeek: [2] })]).toEqual([
			'1924-08-03',
			'2077-11-15',
		]);
		const nextMonth = hijri.add(FIRST, { months: 1 });
		const nextYear = hijri.add(FIRST, { years: 1 });
		expect([reached(nextMonth, 'PageUp'), reached(nextYear, 'PageUp', ['Shift'])]).toEqual([iso(FIRST), iso(FIRST)]);
		expect([reached(nextMonth, 'PageUp', [], weekend), reached(nextYear, 'PageUp', ['Shift'], weekend)]).toEqual([
			'1924-08-03',
			'1924-08-03',
		]);
	});

	it('are searched inward when every day from the target to the end is closed', () => {
		const reached = (date: Date, key: string, closed: BrnCalendarMatchers<Date>, min: Date | null = null) => {
			const limited = { ...context(), dateDisabled: closed, min };
			const move = brnCalendarKeyMove(limited, key, [], date, 'ltr');
			return iso(move === null ? null : brnCalendarResolve(move.limits, move.target, move.step));
		};
		const secondOfNext = hijri.add(FIRST, { months: 1, days: 1 });
		expect(reached(secondOfNext, 'PageUp', { dayOfWeek: [5, 6] })).toBe('1924-08-03');
		expect(reached(secondOfNext, 'PageUp', { before: secondOfNext })).toBe(iso(secondOfNext));
		expect(reached(utc(2026, 12, 10), 'PageDown', { after: utc(2026, 12, 22) })).toBe('2026-12-22');
		expect(reached(utc(2026, 12, 25), 'PageUp', { before: utc(2026, 12, 22) })).toBe('2026-12-22');
		const longClosed = { from: utc(1927, 1, 1), to: utc(1950, 12, 31) };
		expect(reached(utc(1951, 1, 10), 'PageUp', longClosed)).toBe('1951-01-01');
		const inside = hijri.add(FIRST, { days: 14 });
		expect(reached(inside, 'PageUp', { before: hijri.add(inside, { days: 3 }) })).toBe('none');
		expect(reached(secondOfNext, 'PageUp', { dayOfWeek: [5, 6] }, hijri.add(FIRST, { days: 1 }))).toBe('none');
	});

	it('are where the page keys end from the month or year before a closed last date', () => {
		const last = utc(2077, 11, 1);
		const dates: BrnDateAdapter<Date> = Object.assign(Object.create(hijri), {
			supportedDates: () => ({ first: FIRST, last }),
		});
		const limited = calendarContext({
			dates,
			today: last,
			dateDisabled: { dayOfWeek: [last.getUTCDay()] },
			...brnCalendarReachOf(dates, null, null),
		});
		const reached = (from: Date, shift: readonly 'Shift'[]): string => {
			const move = brnCalendarKeyMove(limited, 'PageDown', shift, from, 'ltr');
			return iso(move === null ? null : brnCalendarResolve(move.limits, move.target, move.step));
		};
		expect([
			reached(hijri.subtract(last, { months: 1 }), []),
			reached(hijri.subtract(last, { years: 1 }), ['Shift']),
		]).toEqual(['2077-10-31', '2077-10-31']);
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
		expect(number(utc(2077, 11, 14), SUNDAY_WEEKS)).toBe(1);
	});

	it('leaves the last week in the last year when the next one has too few days in it', () => {
		const rules: BrnCalendarWeekRules = { weekStartsOn: 6, firstWeekContainsDate: 4 };
		expect(number(utc(2077, 11, 6), rules)).toBe(50);
		expect(number(utc(2077, 11, 13), rules)).toBe(51);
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

	it.each([
		['before the first', at(1900, 1, 1), '1343-0-1'],
		['after the last', at(2200, 1, 1), '1500-11-30'],
	])('can be entered with the keyboard when its value is long %s date', async (_name, value, key) => {
		await shown(value, (host) => {
			host.tabStop.set('next-enabled-day');
			host.value.set(value);
		});
		expect(tabbable()).toHaveAttribute('data-brn-calendar-day', key);
	});

	it('does not pick again while Enter is held down with Shift or while a month is asked for', async () => {
		const { host, update } = await shown(at(2025, 6, 15), (calendar) => {
			calendar.month.set(at(2025, 6, 15));
			calendar.roundTrip.set(false);
		});
		tabbable()?.focus();
		await update();
		expect(press(tabbable(), 'Enter', { repeat: true, shiftKey: true }).defaultPrevented).toBe(true);
		next().click();
		await update();
		expect(host.monthChanges).toHaveLength(1);
		expect(press(tabbable(), 'Enter', { repeat: true }).defaultPrevented).toBe(true);
		await update();
		expect(host.changes).toEqual([]);
	});

	it('does not pick again while Enter or Space is held down, and still moves with a held arrow', async () => {
		const { host, update } = await shown(at(2025, 6, 15));
		tabbable()?.focus();
		await update();
		for (const key of ['Enter', ' ']) expect(press(tabbable(), key, { repeat: true }).defaultPrevented).toBe(true);
		await update();
		expect(host.changes).toEqual([]);
		press(tabbable(), 'ArrowRight', { repeat: true });
		await update();
		expect(ymd(host.focusChanges.at(-1))).toBe('2025-6-16');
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

describe('a calendar whose date adapter begins and ends inside a month', () => {
	const native = new BrnNativeDateAdapter();
	const between = (first: Date, last: Date): BrnDateAdapter<Date> => {
		const held = (date: Date): Date => (date < first ? first : date > last ? last : date);
		return Object.assign(Object.create(native), {
			supportedDates: () => ({ first, last }),
			set: (date: Date, values: BrnDateUnits) => held(native.set(date, values)),
		});
	};
	const limited = between(at(2025, 8, 15), at(2025, 8, 20));
	const rows = (): number | undefined => grids()[0]?.querySelectorAll('tbody tr').length;

	beforeEach(() => {
		TestBed.configureTestingModule({ providers: [{ provide: BrnDateAdapterToken, useValue: limited }] });
	});

	it('closes the days of these months that are not supported', async () => {
		await renderCalendar((host) => host.defaultFocusedDate.set(at(2025, 8, 17)));
		const open = days().filter((day) => !day.disabled);
		expect(open.map(text)).toEqual(['15', '16', '17', '18', '19', '20']);
		expect(text(tabbable())).toBe('17');
		expect(rows()).toBe(2);
	});

	it('offers only the months it has in the month view and in the month select', () => {
		const reach = calendarContext({
			dates: limited,
			today: at(2025, 8, 17),
			...brnCalendarReachOf(limited, null, null),
		});
		const cells = brnCalendarMonthCells(reach, at(2025, 8, 17), at(2025, 8, 17));
		expect(cells.map(({ value, disabled, tabStop }) => [value, disabled, tabStop])).toEqual([[7, false, true]]);
		expect(cells.filter(({ selected, today }) => selected || today).map(({ value }) => value)).toEqual([7]);
		const options = brnCalendarMonthOptions(reach, at(2025, 8, 17));
		expect(options.map(({ value, disabled }) => [value, disabled])).toEqual([[7, false]]);
	});

	it('keeps the tab stop on the month of the cursor when the months before the first are missing', () => {
		const dates = between(at(2025, 6, 15), at(2025, 10, 20));
		const reach = calendarContext({ dates, today: at(2025, 8, 17), ...brnCalendarReachOf(dates, null, null) });
		const cells = brnCalendarMonthCells(reach, at(2025, 6, 17), at(2025, 8, 17));
		expect(cells.map(({ value }) => value)).toEqual([5, 6, 7, 8, 9]);
		expect(cells.filter(({ tabStop }) => tabStop).map(({ value }) => value)).toEqual([7]);
	});

	it('still fills six rows with fixed weeks, from the row of the first date', () => {
		const reach = calendarContext({
			dates: limited,
			today: at(2025, 8, 17),
			fixedWeeks: true,
			...brnCalendarReachOf(limited, null, null),
		});
		const weeks = brnCalendarWeeks(reach, at(2025, 8, 17));
		expect([weeks.length, ymd(weeks[0]?.[0])]).toEqual([6, '2025-8-10']);
	});
});
