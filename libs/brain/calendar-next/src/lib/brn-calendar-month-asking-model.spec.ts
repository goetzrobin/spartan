import type { BrnCalendarCommand, BrnCalendarState } from './model/brn-calendar-model';
import { nextBrnCalendarState } from './model/brn-calendar-steps';
import { calendarContext, calendarRowOf, day, iso } from './model/brn-calendar-table-fixture.test';

const may = calendarContext({ month: day('2026-05-01') });
const june = calendarContext({ month: day('2026-06-01') });
const august = calendarContext({ month: day('2026-08-01') });

const told = (commands: readonly BrnCalendarCommand<Date, string>[]): string[] =>
	commands.flatMap((command) => {
		switch (command.type) {
			case 'emit-focused-change': {
				return [`focused ${iso(command.date)}`];
			}
			case 'emit-month-change': {
				return [`month ${iso(command.month)}`];
			}
			case 'focus-day': {
				return [`focus ${iso(command.date)}`];
			}
			case 'focus-cell':
			case 'propose-change':
			case 'prevent-default': {
				return [];
			}
		}
	});

describe('what the calendar model announces for a request under a held month', () => {
	const key = {
		type: 'key-pressed',
		key: 'ArrowRight',
		modifiers: [],
		direction: 'ltr',
		date: day('2026-05-31'),
		cause: 'k',
	} as const;
	const active: BrnCalendarState<Date> = { kind: 'active', focused: day('2026-05-31'), month: day('2026-05-01') };

	it('announces only the month while the request is pending', () => {
		const asked = nextBrnCalendarState<Date, string>(active, key, may);
		expect(told(asked.commands)).toEqual(['month 2026-06-01']);
	});

	it('announces the focused day and focuses it from the month-input that lands on the asked day', () => {
		const asked = nextBrnCalendarState<Date, string>(active, key, may);
		const landed = nextBrnCalendarState<Date, string>(asked.state, { type: 'month-input' }, june);
		expect(calendarRowOf(landed.state)).toBe('active 2026-06-01 in 2026-06-01');
		expect(told(landed.commands)).toEqual(['focus 2026-06-01', 'focused 2026-06-01']);
	});

	it('announces nothing for a request the parent drops by writing another month', () => {
		const asked = nextBrnCalendarState<Date, string>(active, key, may);
		const dropped = nextBrnCalendarState<Date, string>(asked.state, { type: 'month-input' }, august);
		expect(calendarRowOf(dropped.state)).toBe('active 2026-08-31 in 2026-08-01');
		expect(told(dropped.commands)).toEqual(['focus 2026-08-31']);
	});

	it('announces nothing for a request cleared by a blur', () => {
		const asked = nextBrnCalendarState<Date, string>(active, key, may);
		const blurred = nextBrnCalendarState<Date, string>(asked.state, { type: 'days-blurred' }, may);
		expect(told(blurred.commands)).toEqual([]);
	});
});

describe('a request made while the day focus is still travelling', () => {
	const travelling: BrnCalendarState<Date> = {
		kind: 'moving-asking',
		focused: day('2026-05-31'),
		month: day('2026-05-01'),
		asked: day('2026-06-01'),
		from: day('2026-05-30'),
	};

	it('keeps the request when the day focus arrives', () => {
		const arrived = nextBrnCalendarState<Date, string>(
			travelling,
			{ type: 'day-focused', date: day('2026-05-31') },
			may,
		);
		expect(arrived.result).toBe('accepted');
		expect(calendarRowOf(arrived.state)).toBe('active-asking 2026-05-31 in 2026-05-01 asked 2026-06-01');
		expect(told(arrived.commands)).toEqual([]);
		const landed = nextBrnCalendarState<Date, string>(arrived.state, { type: 'month-input' }, june);
		expect(calendarRowOf(landed.state)).toBe('active 2026-06-01 in 2026-06-01');
	});

	it('ignores a focus on the day the travel left', () => {
		const stale = nextBrnCalendarState<Date, string>(travelling, { type: 'day-focused', date: day('2026-05-30') }, may);
		expect(stale.result).toBe('ignored');
		expect(calendarRowOf(stale.state)).toBe(calendarRowOf(travelling));
	});

	it('lands on the asked day when the parent answers before the focus arrives', () => {
		const landed = nextBrnCalendarState<Date, string>(travelling, { type: 'month-input' }, june);
		expect(calendarRowOf(landed.state)).toBe('active 2026-06-01 in 2026-06-01');
		expect(told(landed.commands)).toEqual(['focus 2026-06-01', 'focused 2026-06-01']);
	});
});

describe('the focus owed to the days grid after a month cell is pressed under a held month', () => {
	const months: BrnCalendarState<Date> = {
		kind: 'months',
		focused: day('2026-05-15'),
		month: day('2026-05-01'),
		cursor: day('2026-05-01'),
	};
	const pressed = { type: 'month-cell-pressed', month: day('2026-08-01') } as const;

	it('records the focus on the request and sends no focus command for a day that is not shown', () => {
		const asked = nextBrnCalendarState<Date, string>(months, pressed, may);
		expect(calendarRowOf(asked.state)).toBe('resting-asking 2026-05-15 in 2026-05-01 asked 2026-08-15 focus owed');
		expect(told(asked.commands)).toEqual(['month 2026-08-01']);
	});

	it('pays the focus on the asked day when the answer lands', () => {
		const asked = nextBrnCalendarState<Date, string>(months, pressed, may);
		const landed = nextBrnCalendarState<Date, string>(asked.state, { type: 'month-input' }, august);
		expect(calendarRowOf(landed.state)).toBe('resting 2026-08-15 in 2026-08-01');
		expect(told(landed.commands)).toEqual(['focus 2026-08-15', 'focused 2026-08-15']);
	});

	it('pays the focus on the tab stop and announces nothing when the parent writes another month', () => {
		const asked = nextBrnCalendarState<Date, string>(months, pressed, may);
		const dropped = nextBrnCalendarState<Date, string>(asked.state, { type: 'month-input' }, june);
		expect(calendarRowOf(dropped.state)).toBe('resting 2026-06-15 in 2026-06-01');
		expect(told(dropped.commands)).toEqual(['focus 2026-06-15']);
	});

	it('owes no focus for a request from the next button', () => {
		const asked = nextBrnCalendarState<Date, string>(
			{ kind: 'resting', focused: day('2026-05-15'), month: day('2026-05-01') },
			{ type: 'next-month-pressed' },
			may,
		);
		expect(calendarRowOf(asked.state)).toBe('resting-asking 2026-05-15 in 2026-05-01 asked 2026-06-15 focus none');
		const landed = nextBrnCalendarState<Date, string>(asked.state, { type: 'month-input' }, june);
		expect(told(landed.commands)).toEqual(['focused 2026-06-15']);
	});

	it('forgets the focus when another press replaces the request', () => {
		const asked = nextBrnCalendarState<Date, string>(months, pressed, may);
		const replaced = nextBrnCalendarState<Date, string>(asked.state, { type: 'next-month-pressed' }, may);
		expect(calendarRowOf(replaced.state)).toBe('resting-asking 2026-05-15 in 2026-05-01 asked 2026-06-15 focus none');
	});
});
