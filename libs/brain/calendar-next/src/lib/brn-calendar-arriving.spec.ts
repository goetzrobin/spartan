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
