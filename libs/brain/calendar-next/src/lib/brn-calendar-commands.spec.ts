import type { BrnCalendarState } from './model/brn-calendar-model';
import { nextBrnCalendarState } from './model/brn-calendar-steps';
import { calendarContext, calendarRowOf, day } from './model/brn-calendar-table-fixture.test';
import { brnCalendarDayMarks } from './model/brn-calendar-views';

const free = calendarContext({});
const may = calendarContext({ month: day('2026-05-01') });
const august = calendarContext({ month: day('2026-08-01') });

const months: BrnCalendarState<Date> = {
	kind: 'months',
	focused: day('2026-05-15'),
	month: day('2026-05-01'),
	cursor: day('2026-05-01'),
};
const pressed = { type: 'month-cell-pressed', month: day('2026-08-01') } as const;

const focusShown = (state: BrnCalendarState<Date>, date: string, month: string): boolean =>
	brnCalendarDayMarks(state, free, { focused: day(date), month: day(month) }, day(month), day(date)).focused;

describe('a month cell press commands the day focus and waits for it', () => {
	it('does not claim the day focus before a day was focused', () => {
		const step = nextBrnCalendarState<Date, string>(months, pressed, free);
		expect(calendarRowOf(step.state)).toBe('arriving 2026-08-15 in 2026-08-01');
		expect(step.commands).toContainEqual({ type: 'focus-day', date: day('2026-08-15'), month: day('2026-08-01') });
		expect(focusShown(step.state, '2026-08-15', '2026-08-01')).toBe(false);
	});

	it('is settled by the day focus it commanded', () => {
		const step = nextBrnCalendarState<Date, string>(months, pressed, free);
		const arrived = nextBrnCalendarState<Date, string>(
			step.state,
			{ type: 'day-focused', date: day('2026-08-15') },
			free,
		);
		expect(arrived.result).toBe('accepted');
		expect(calendarRowOf(arrived.state)).toBe('active 2026-08-15 in 2026-08-01');
		expect(arrived.commands).toEqual([]);
		expect(focusShown(arrived.state, '2026-08-15', '2026-08-01')).toBe(true);
	});

	it('commands the focus again, still without claiming it, when the parent writes a month first', () => {
		const asked = nextBrnCalendarState<Date, string>(months, pressed, may);
		expect(calendarRowOf(asked.state)).toBe('arriving-asking 2026-05-15 in 2026-05-01 asked 2026-08-15');
		const landed = nextBrnCalendarState<Date, string>(asked.state, { type: 'month-input' }, august);
		expect(calendarRowOf(landed.state)).toBe('arriving 2026-08-15 in 2026-08-01');
		expect(landed.commands).toContainEqual({ type: 'focus-day', date: day('2026-08-15'), month: day('2026-08-01') });
		const arrived = nextBrnCalendarState<Date, string>(
			landed.state,
			{ type: 'day-focused', date: day('2026-08-15') },
			august,
		);
		expect(calendarRowOf(arrived.state)).toBe('active 2026-08-15 in 2026-08-01');
	});

	it('rests when the focus leaves the days without having arrived', () => {
		const step = nextBrnCalendarState<Date, string>(months, pressed, free);
		const blurred = nextBrnCalendarState<Date, string>(step.state, { type: 'days-blurred' }, free);
		expect(calendarRowOf(blurred.state)).toBe('resting 2026-08-15 in 2026-08-01');
	});
});

describe('the next and previous month buttons report their press', () => {
	const resting: BrnCalendarState<Date> = { kind: 'resting', focused: day('2026-05-15'), month: day('2026-05-01') };

	it('sends the first day of the month the button moves to', () => {
		const next = nextBrnCalendarState<Date, string>(resting, { type: 'next-month-pressed' }, free);
		expect(next.commands).toContainEqual({ type: 'emit-nav-click', step: 1, month: day('2026-06-01') });
		const previous = nextBrnCalendarState<Date, string>(resting, { type: 'previous-month-pressed' }, free);
		expect(previous.commands).toContainEqual({ type: 'emit-nav-click', step: -1, month: day('2026-04-01') });
	});

	it('sends the month it asks for while the parent holds the month', () => {
		const next = nextBrnCalendarState<Date, string>(resting, { type: 'next-month-pressed' }, may);
		expect(next.commands).toContainEqual({ type: 'emit-nav-click', step: 1, month: day('2026-06-01') });
	});

	it('sends nothing for a press the edge of the allowed months refuses, or in the months view', () => {
		const edge = calendarContext({ max: day('2026-05-31') });
		const refused = nextBrnCalendarState<Date, string>(resting, { type: 'next-month-pressed' }, edge);
		expect(refused.result).toBe('ignored');
		expect(refused.commands).toEqual([]);
		const paged = nextBrnCalendarState<Date, string>(months, { type: 'next-month-pressed' }, free);
		expect(paged.commands).toEqual([]);
	});
});

describe('a commanded day focus that finds no day', () => {
	const arriving: BrnCalendarState<Date> = { kind: 'arriving', focused: day('2026-08-15'), month: day('2026-08-01') };

	it('rests when the day it was sent to is missing or disabled', () => {
		const missed = nextBrnCalendarState<Date, string>(
			arriving,
			{ type: 'day-focus-missed', date: day('2026-08-15'), focus: { kind: 'elsewhere' } },
			free,
		);
		expect(missed.result).toBe('accepted');
		expect(calendarRowOf(missed.state)).toBe('resting 2026-08-15 in 2026-08-01');
		expect(missed.commands).toEqual([]);
	});

	it('ignores a miss for a day it is no longer sent to', () => {
		const stale = nextBrnCalendarState<Date, string>(
			arriving,
			{ type: 'day-focus-missed', date: day('2026-05-15'), focus: { kind: 'elsewhere' } },
			free,
		);
		expect(stale.result).toBe('ignored');
		expect(calendarRowOf(stale.state)).toBe('arriving 2026-08-15 in 2026-08-01');
	});

	it('keeps a pending month request when the focus is missed', () => {
		const asking: BrnCalendarState<Date> = {
			kind: 'arriving-asking',
			focused: day('2026-05-15'),
			month: day('2026-05-01'),
			asked: day('2026-08-15'),
		};
		const missed = nextBrnCalendarState<Date, string>(
			asking,
			{ type: 'day-focus-missed', date: day('2026-05-15'), focus: { kind: 'elsewhere' } },
			may,
		);
		expect(calendarRowOf(missed.state)).toBe('resting-asking 2026-05-15 in 2026-05-01 asked 2026-08-15');
	});
});
