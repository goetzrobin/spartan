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
			case 'prevent-default':
			case 'emit-nav-click': {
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

	it('announces only the month while the request is pending, and leaves the focus on the day the key came from', () => {
		const asked = nextBrnCalendarState<Date, string>(active, key, may);
		expect(told(asked.commands)).toEqual(['month 2026-06-01']);
	});

	it('announces the focused day and focuses it from the month-input that lands on the asked day', () => {
		const asked = nextBrnCalendarState<Date, string>(active, key, may);
		const landed = nextBrnCalendarState<Date, string>(asked.state, { type: 'month-input' }, june);
		expect(calendarRowOf(landed.state)).toBe('active 2026-06-01 in 2026-06-01');
		expect(told(landed.commands)).toEqual(['focus 2026-06-01', 'focused 2026-06-01']);
	});

	it('announces the day it lands on when the parent drops the request by writing another month', () => {
		const asked = nextBrnCalendarState<Date, string>(active, key, may);
		const dropped = nextBrnCalendarState<Date, string>(asked.state, { type: 'month-input' }, august);
		expect(calendarRowOf(dropped.state)).toBe('active 2026-08-31 in 2026-08-01');
		expect(told(dropped.commands)).toEqual(['focus 2026-08-31', 'focused 2026-08-31']);
	});

	it('announces the day a month the parent writes moves the focus to, with no request pending', () => {
		const moved = nextBrnCalendarState<Date, string>(active, { type: 'month-input' }, august);
		expect(calendarRowOf(moved.state)).toBe('active 2026-08-31 in 2026-08-01');
		expect(told(moved.commands)).toEqual(['focus 2026-08-31', 'focused 2026-08-31']);
	});

	it('announces no focused day for a month the parent writes that keeps the focused day', () => {
		const kept = nextBrnCalendarState<Date, string>(active, { type: 'month-input' }, may);
		expect(told(kept.commands)).toEqual(['focus 2026-05-31']);
	});

	it('announces nothing for a blur while the request is pending, and the answer still lands on the asked day', () => {
		const asked = nextBrnCalendarState<Date, string>(active, key, may);
		const blurred = nextBrnCalendarState<Date, string>(asked.state, { type: 'days-blurred' }, may);
		expect(calendarRowOf(blurred.state)).toBe('resting-asking 2026-05-31 in 2026-05-01 asked 2026-06-01');
		expect(told(blurred.commands)).toEqual([]);
		const landed = nextBrnCalendarState<Date, string>(blurred.state, { type: 'month-input' }, june);
		expect(calendarRowOf(landed.state)).toBe('resting 2026-06-01 in 2026-06-01');
		expect(told(landed.commands)).toEqual(['focused 2026-06-01']);
	});

	it('keeps the request when the focus leaves before it has arrived', () => {
		const travelling: BrnCalendarState<Date> = {
			kind: 'moving-asking',
			focused: day('2026-05-31'),
			month: day('2026-05-01'),
			asked: day('2026-06-01'),
			from: day('2026-05-30'),
		};
		const blurred = nextBrnCalendarState<Date, string>(travelling, { type: 'days-blurred' }, may);
		expect(blurred.result).toBe('accepted');
		expect(calendarRowOf(blurred.state)).toBe('resting-asking 2026-05-31 in 2026-05-01 asked 2026-06-01');
		const again = nextBrnCalendarState<Date, string>(blurred.state, { type: 'days-blurred' }, may);
		expect(again.result).toBe('ignored');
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

describe('a month cell pressed in the months view under a held month', () => {
	const months: BrnCalendarState<Date> = {
		kind: 'months',
		focused: day('2026-05-15'),
		month: day('2026-05-01'),
		cursor: day('2026-05-01'),
	};
	const pressed = { type: 'month-cell-pressed', month: day('2026-08-01') } as const;

	it('focuses the day the calendar still shows and asks for the month', () => {
		const asked = nextBrnCalendarState<Date, string>(months, pressed, may);
		expect(calendarRowOf(asked.state)).toBe('arriving-asking 2026-05-15 in 2026-05-01 asked 2026-08-15');
		expect(told(asked.commands)).toEqual(['focus 2026-05-15', 'month 2026-08-01']);
	});

	it('moves the focus to the asked day when the answer lands', () => {
		const asked = nextBrnCalendarState<Date, string>(months, pressed, may);
		const landed = nextBrnCalendarState<Date, string>(asked.state, { type: 'month-input' }, august);
		expect(calendarRowOf(landed.state)).toBe('arriving 2026-08-15 in 2026-08-01');
		expect(told(landed.commands)).toEqual(['focus 2026-08-15', 'focused 2026-08-15']);
	});

	it('focuses the tab stop and announces it when the parent writes another month', () => {
		const asked = nextBrnCalendarState<Date, string>(months, pressed, may);
		const dropped = nextBrnCalendarState<Date, string>(asked.state, { type: 'month-input' }, june);
		expect(calendarRowOf(dropped.state)).toBe('arriving 2026-06-15 in 2026-06-01');
		expect(told(dropped.commands)).toEqual(['focus 2026-06-15', 'focused 2026-06-15']);
	});

	it('keeps the request when the focus arrives on the shown day, and through a blur', () => {
		const asked = nextBrnCalendarState<Date, string>(months, pressed, may);
		const arrived = nextBrnCalendarState<Date, string>(
			asked.state,
			{ type: 'day-focused', date: day('2026-05-15') },
			may,
		);
		expect(arrived.result).toBe('accepted');
		expect(calendarRowOf(arrived.state)).toBe('active-asking 2026-05-15 in 2026-05-01 asked 2026-08-15');
		const blurred = nextBrnCalendarState<Date, string>(asked.state, { type: 'days-blurred' }, may);
		expect(calendarRowOf(blurred.state)).toBe('resting-asking 2026-05-15 in 2026-05-01 asked 2026-08-15');
		expect(told(blurred.commands)).toEqual([]);
	});

	it('sends no focus command for a request from the next button', () => {
		const asked = nextBrnCalendarState<Date, string>(
			{ kind: 'resting', focused: day('2026-05-15'), month: day('2026-05-01') },
			{ type: 'next-month-pressed' },
			may,
		);
		expect(calendarRowOf(asked.state)).toBe('resting-asking 2026-05-15 in 2026-05-01 asked 2026-06-15');
		expect(told(asked.commands)).toEqual(['month 2026-06-01']);
		const landed = nextBrnCalendarState<Date, string>(asked.state, { type: 'month-input' }, june);
		expect(told(landed.commands)).toEqual(['focused 2026-06-15']);
	});
});

describe('a held month that shows two months', () => {
	const april = calendarContext({ month: day('2026-04-01'), numberOfMonths: 2 });
	const may2 = calendarContext({ month: day('2026-05-01'), numberOfMonths: 2 });
	const last: BrnCalendarState<Date> = { kind: 'resting', focused: day('2026-05-15'), month: day('2026-04-01') };

	it('keeps the tab stop and asks for the next month when the asked day is already shown', () => {
		const first: BrnCalendarState<Date> = { kind: 'resting', focused: day('2026-04-15'), month: day('2026-04-01') };
		const asked = nextBrnCalendarState<Date, string>(first, { type: 'next-month-pressed' }, april);
		expect(calendarRowOf(asked.state)).toBe('resting-asking 2026-04-15 in 2026-04-01 asked 2026-05-15');
		expect(told(asked.commands)).toEqual(['month 2026-05-01']);
		const landed = nextBrnCalendarState<Date, string>(asked.state, { type: 'month-input' }, may2);
		expect(calendarRowOf(landed.state)).toBe('resting 2026-05-15 in 2026-05-01');
		expect(told(landed.commands)).toEqual(['focused 2026-05-15']);
	});

	it('asks for the month after the last shown one from a day in the last month', () => {
		const asked = nextBrnCalendarState<Date, string>(last, { type: 'next-month-pressed' }, april);
		expect(calendarRowOf(asked.state)).toBe('resting-asking 2026-05-15 in 2026-04-01 asked 2026-06-15');
		expect(told(asked.commands)).toEqual(['month 2026-05-01']);
		const landed = nextBrnCalendarState<Date, string>(asked.state, { type: 'month-input' }, may2);
		expect(calendarRowOf(landed.state)).toBe('resting 2026-06-15 in 2026-05-01');
	});

	it('asks for the window that shows the day a key leaves the last month for', () => {
		const asked = nextBrnCalendarState<Date, string>(
			{ kind: 'active', focused: day('2026-05-15'), month: day('2026-04-01') },
			{ type: 'key-pressed', key: 'PageDown', modifiers: [], direction: 'ltr', date: day('2026-05-15'), cause: 'k' },
			april,
		);
		expect(calendarRowOf(asked.state)).toBe('active-asking 2026-05-15 in 2026-04-01 asked 2026-06-15');
		expect(told(asked.commands)).toEqual(['month 2026-05-01']);
	});

	it('moves inside the shown months without asking', () => {
		const moved = nextBrnCalendarState<Date, string>(
			{ kind: 'active', focused: day('2026-04-15'), month: day('2026-04-01') },
			{ type: 'key-pressed', key: 'PageDown', modifiers: [], direction: 'ltr', date: day('2026-04-15'), cause: 'k' },
			april,
		);
		expect(calendarRowOf(moved.state)).toBe('moving 2026-05-15 in 2026-04-01 from 2026-04-15');
		expect(told(moved.commands)).toEqual(['focus 2026-05-15', 'focused 2026-05-15']);
	});

	it('announces no focused day when the answer moves the months and the day stays', () => {
		const second: BrnCalendarState<Date> = { kind: 'resting', focused: day('2026-05-15'), month: day('2026-04-01') };
		const asked = nextBrnCalendarState<Date, string>(second, { type: 'month-picked', month: 4, position: 0 }, april);
		expect(calendarRowOf(asked.state)).toBe('resting-asking 2026-05-15 in 2026-04-01 asked 2026-05-15');
		expect(told(asked.commands)).toEqual(['month 2026-05-01']);
		const landed = nextBrnCalendarState<Date, string>(asked.state, { type: 'month-input' }, may2);
		expect(calendarRowOf(landed.state)).toBe('resting 2026-05-15 in 2026-05-01');
		expect(told(landed.commands)).toEqual([]);
	});

	it('focuses the tab stop again for a press on a day outside the held month', () => {
		const pressed = nextBrnCalendarState<Date, string>(
			{ kind: 'active', focused: day('2026-05-15'), month: day('2026-05-01') },
			{ type: 'day-pressed', date: day('2026-06-02'), cause: 'c' },
			calendarContext({ month: day('2026-05-01') }),
		);
		expect(calendarRowOf(pressed.state)).toBe('active-asking 2026-05-15 in 2026-05-01 asked 2026-06-02');
		expect(told(pressed.commands)).toEqual(['focus 2026-05-15', 'month 2026-06-01']);
	});

	it('asks for no month for a blur while the state still names a month the parent has left', () => {
		const stale: BrnCalendarState<Date> = { kind: 'active', focused: day('2026-05-15'), month: day('2026-05-01') };
		const blurred = nextBrnCalendarState<Date, string>(stale, { type: 'days-blurred' }, august);
		expect(calendarRowOf(blurred.state)).toBe('resting 2026-08-15 in 2026-08-01');
		expect(told(blurred.commands)).toEqual([]);
	});

	it('asks for no month the parent already shows', () => {
		const stale: BrnCalendarState<Date> = { kind: 'resting', focused: day('2026-05-15'), month: day('2026-05-01') };
		const focused = nextBrnCalendarState<Date, string>(stale, { type: 'day-focused', date: day('2026-08-20') }, august);
		expect(calendarRowOf(focused.state)).toBe('active 2026-08-20 in 2026-08-01');
		expect(told(focused.commands)).toEqual(['focused 2026-08-20']);
	});
});
