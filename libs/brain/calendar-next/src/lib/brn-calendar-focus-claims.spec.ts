import { nextBrnCalendarState } from './model/brn-calendar-steps';
import { calendarContext, calendarRowOf, calendarTold, day } from './model/brn-calendar-table-fixture.test';

describe('the calendar model claims the day focus only where it was observed', () => {
	it('sends the focus back to the tab stop from a day outside the held month, and does not claim it', () => {
		const held = calendarContext({ month: day('2026-05-01') });
		const focused = nextBrnCalendarState<Date, string>(
			{ kind: 'active', focused: day('2026-05-15'), month: day('2026-05-01') },
			{ type: 'day-focused', date: day('2026-06-02') },
			held,
		);
		expect(calendarRowOf(focused.state)).toBe('beyond 2026-05-15 in 2026-05-01 on 2026-06-02');
		expect(calendarTold(focused.commands)).toEqual([]);
		const pressed = nextBrnCalendarState<Date, string>(
			focused.state,
			{ type: 'day-pressed', date: day('2026-06-02'), cause: 'c' },
			held,
		);
		expect(calendarRowOf(pressed.state)).toBe(
			'moving-asking 2026-05-15 in 2026-05-01 asked 2026-06-02 from 2026-06-02',
		);
		expect(calendarTold(pressed.commands)).toEqual(['focus 2026-05-15', 'carries month 2026-06-01']);
		const settled = nextBrnCalendarState<Date, string>(
			pressed.state,
			{
				type: 'change-settled',
				outcome: 'emitted',
				moved: { focused: null, month: day('2026-06-01') },
				previous: held.dates,
			},
			held,
		);
		expect(calendarTold(settled.commands)).toEqual(['month 2026-06-01']);
		const arrived = nextBrnCalendarState<Date, string>(
			pressed.state,
			{ type: 'day-focused', date: day('2026-05-15') },
			held,
		);
		expect(calendarRowOf(arrived.state)).toBe('active-asking 2026-05-15 in 2026-05-01 asked 2026-06-02');
	});

	it('claims no day focus for a press that has to move the focus', () => {
		const from = { kind: 'active', focused: day('2026-05-15'), month: day('2026-05-01') } as const;
		const pressed = nextBrnCalendarState<Date, string>(
			from,
			{ type: 'day-pressed', date: day('2026-05-20'), cause: 'c' },
			calendarContext({}),
		);
		expect(calendarRowOf(pressed.state)).toBe('moving 2026-05-20 in 2026-05-01 from 2026-05-15');
		const resting = nextBrnCalendarState<Date, string>(
			{ kind: 'resting', focused: day('2026-05-15'), month: day('2026-05-01') },
			{ type: 'day-pressed', date: day('2026-05-20'), cause: 'c' },
			calendarContext({}),
		);
		expect(calendarRowOf(resting.state)).toBe('arriving 2026-05-20 in 2026-05-01');
		const there = nextBrnCalendarState<Date, string>(
			{ kind: 'active', focused: day('2026-05-20'), month: day('2026-05-01') },
			{ type: 'day-pressed', date: day('2026-05-20'), cause: 'c' },
			calendarContext({}),
		);
		expect(calendarRowOf(there.state)).toBe('active 2026-05-20 in 2026-05-01');
		expect(calendarTold(there.commands)).toEqual([]);
	});

	it('claims no day focus for a month step that has to move the focus', () => {
		const stepped = nextBrnCalendarState<Date, string>(
			{ kind: 'active', focused: day('2026-05-15'), month: day('2026-05-01') },
			{ type: 'next-month-pressed' },
			calendarContext({}),
		);
		expect(calendarRowOf(stepped.state)).toBe('moving 2026-06-15 in 2026-06-01 from 2026-05-15');
		expect(calendarTold(stepped.commands)).toEqual(['focus 2026-06-15', 'focused 2026-06-15', 'month 2026-06-01']);
	});
});
