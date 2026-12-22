import { brnCalendarReaching } from './model/brn-calendar-missing';
import type { BrnCalendarEvent, BrnCalendarFocusSeen, BrnCalendarState } from './model/brn-calendar-model';
import { nextBrnCalendarState } from './model/brn-calendar-steps';
import { calendarContext, calendarRowOf, calendarTold, day } from './model/brn-calendar-table-fixture.test';

const free = calendarContext({});
const may = calendarContext({ month: day('2026-05-01') });
function missed(date: string, on: string | null = '2026-05-13'): BrnCalendarEvent<Date, string> {
	const focus: BrnCalendarFocusSeen<Date> = on === null ? { kind: 'elsewhere' } : { kind: 'on-day', date: day(on) };
	return { type: 'day-focus-missed', date: day(date), focus };
}

describe('a missed day focus leaves the focus on the day it came from', () => {
	it('says the focus is on that day while it is still shown', () => {
		const moving: BrnCalendarState<Date> = {
			kind: 'moving',
			focused: day('2026-05-20'),
			month: day('2026-05-01'),
			from: day('2026-05-13'),
		};
		const step = nextBrnCalendarState<Date, string>(moving, missed('2026-05-20'), free);
		expect(step.result).toBe('accepted');
		expect(calendarRowOf(step.state)).toBe('active 2026-05-13 in 2026-05-01');
		expect(calendarTold(step.commands)).toEqual(['focused 2026-05-13']);
	});

	it('moves on from that day with the next arrow key', () => {
		const active: BrnCalendarState<Date> = { kind: 'active', focused: day('2026-05-13'), month: day('2026-05-01') };
		const pressed = nextBrnCalendarState<Date, string>(
			active,
			{ type: 'day-pressed', date: day('2026-05-20'), cause: 'click' },
			calendarContext({ readOnly: true }),
		);
		expect(calendarRowOf(pressed.state)).toBe('moving 2026-05-20 in 2026-05-01 from 2026-05-13');
		const back = nextBrnCalendarState<Date, string>(pressed.state, missed('2026-05-20'), free);
		const key = nextBrnCalendarState<Date, string>(
			back.state,
			{
				type: 'key-pressed',
				repeat: false,
				key: 'ArrowRight',
				modifiers: [],
				direction: 'ltr',
				date: day('2026-05-13'),
				cause: 'key',
			},
			free,
		);
		expect(calendarRowOf(key.state)).toBe('moving 2026-05-14 in 2026-05-01 from 2026-05-13');
	});

	it('rests when the runner saw the focus outside the days', () => {
		const moving: BrnCalendarState<Date> = {
			kind: 'moving',
			focused: day('2026-05-20'),
			month: day('2026-05-01'),
			from: day('2026-05-13'),
		};
		const step = nextBrnCalendarState<Date, string>(moving, missed('2026-05-20', null), free);
		expect(calendarRowOf(step.state)).toBe('resting 2026-05-20 in 2026-05-01');
		expect(step.commands).toEqual([]);
	});

	it('rests when the day it came from is disabled by now', () => {
		const moving: BrnCalendarState<Date> = {
			kind: 'moving',
			focused: day('2026-05-20'),
			month: day('2026-05-01'),
			from: day('2026-05-13'),
		};
		const closed = calendarContext({ dateDisabled: (date) => date.getUTCDate() === 13 });
		const step = nextBrnCalendarState<Date, string>(moving, missed('2026-05-20'), closed);
		expect(calendarRowOf(step.state)).toBe('resting 2026-05-20 in 2026-05-01');
		expect(step.commands).toEqual([]);
	});

	it('never ends in an active kind in a disabled calendar', () => {
		const off = calendarContext({ disabled: true });
		const held = calendarContext({ disabled: true, month: day('2026-05-01') });
		const moving: BrnCalendarState<Date> = {
			kind: 'moving',
			focused: day('2026-05-20'),
			month: day('2026-05-01'),
			from: day('2026-05-13'),
		};
		const step = nextBrnCalendarState<Date, string>(moving, missed('2026-05-20'), off);
		expect(calendarRowOf(step.state)).toBe('resting 2026-05-20 in 2026-05-01');
		expect(step.commands).toEqual([]);
		const asking = nextBrnCalendarState<Date, string>(
			{ ...moving, kind: 'moving-asking', focused: day('2026-05-15'), asked: day('2026-06-15') },
			missed('2026-05-15'),
			held,
		);
		expect(calendarRowOf(asking.state)).toBe('resting-asking 2026-05-15 in 2026-05-01 asked 2026-06-15');
		expect(asking.commands).toEqual([]);
	});

	it('rests when the day it came from is no longer shown', () => {
		const moving: BrnCalendarState<Date> = {
			kind: 'moving',
			focused: day('2026-06-15'),
			month: day('2026-06-01'),
			from: day('2026-05-13'),
		};
		const step = nextBrnCalendarState<Date, string>(moving, missed('2026-06-15'), free);
		expect(calendarRowOf(step.state)).toBe('resting 2026-06-15 in 2026-06-01');
		expect(step.commands).toEqual([]);
	});

	it('keeps the day it came from in a second shown month', () => {
		const moving: BrnCalendarState<Date> = {
			kind: 'moving',
			focused: day('2026-06-15'),
			month: day('2026-05-01'),
			from: day('2026-05-13'),
		};
		const step = nextBrnCalendarState<Date, string>(
			moving,
			missed('2026-06-15'),
			calendarContext({ numberOfMonths: 2 }),
		);
		expect(calendarRowOf(step.state)).toBe('active 2026-05-13 in 2026-05-01');
	});

	it('says where the focus is when the runner saw it on the outside copy of a day whose own month is shown too', () => {
		const moving: BrnCalendarState<Date> = {
			kind: 'moving',
			focused: day('2026-05-20'),
			month: day('2026-05-01'),
			from: day('2026-05-13'),
		};
		const step = nextBrnCalendarState<Date, string>(
			moving,
			{
				type: 'day-focus-missed',
				date: day('2026-05-20'),
				focus: { kind: 'on-outside-day', date: day('2026-06-01'), month: day('2026-05-01') },
			},
			calendarContext({ numberOfMonths: 2 }),
		);
		expect(calendarRowOf(step.state)).toBe('beyond 2026-05-20 in 2026-05-01 on 2026-06-01');
		expect(step.commands).toEqual([]);
	});

	it('says the focus is on the day the runner saw it on, not on the day it came from', () => {
		const moving: BrnCalendarState<Date> = {
			kind: 'moving',
			focused: day('2026-05-20'),
			month: day('2026-05-01'),
			from: day('2026-05-13'),
		};
		const step = nextBrnCalendarState<Date, string>(moving, missed('2026-05-20', '2026-05-18'), free);
		expect(calendarRowOf(step.state)).toBe('active 2026-05-18 in 2026-05-01');
		expect(calendarTold(step.commands)).toEqual(['focused 2026-05-18']);
	});

	it('says the focus is on the day the runner saw it on when it did not know where the focus was', () => {
		const arriving: BrnCalendarState<Date> = { kind: 'arriving', focused: day('2026-05-20'), month: day('2026-05-01') };
		const step = nextBrnCalendarState<Date, string>(arriving, missed('2026-05-20', '2026-05-18'), free);
		expect(calendarRowOf(step.state)).toBe('active 2026-05-18 in 2026-05-01');
		expect(calendarTold(step.commands)).toEqual(['focused 2026-05-18']);
		const outside = nextBrnCalendarState<Date, string>(arriving, missed('2026-05-20', null), free);
		expect(calendarRowOf(outside.state)).toBe('resting 2026-05-20 in 2026-05-01');
		expect(outside.commands).toEqual([]);
	});

	it('rests when the day the runner saw the focus on is disabled', () => {
		const moving: BrnCalendarState<Date> = {
			kind: 'moving',
			focused: day('2026-05-20'),
			month: day('2026-05-01'),
			from: day('2026-05-13'),
		};
		const closed = calendarContext({ dateDisabled: (date) => date.getUTCDate() === 18 });
		const step = nextBrnCalendarState<Date, string>(moving, missed('2026-05-20', '2026-05-18'), closed);
		expect(calendarRowOf(step.state)).toBe('resting 2026-05-20 in 2026-05-01');
		expect(step.commands).toEqual([]);
	});

	it('keeps the month it asked the parent for, on the day it came from or resting', () => {
		const shown: BrnCalendarState<Date> = {
			kind: 'moving-asking',
			focused: day('2026-05-15'),
			month: day('2026-05-01'),
			asked: day('2026-06-15'),
			from: day('2026-05-13'),
		};
		const kept = nextBrnCalendarState<Date, string>(shown, missed('2026-05-15'), may);
		expect(calendarRowOf(kept.state)).toBe('active-asking 2026-05-13 in 2026-05-01 asked 2026-06-15');
		expect(calendarTold(kept.commands)).toEqual(['focused 2026-05-13']);
		const gone = nextBrnCalendarState<Date, string>(
			{ ...shown, from: day('2026-06-02') },
			missed('2026-05-15', '2026-06-02'),
			may,
		);
		expect(calendarRowOf(gone.state)).toBe('resting-asking 2026-05-15 in 2026-05-01 asked 2026-06-15');
		expect(gone.commands).toEqual([]);
	});
});

describe('the calendar model sends no day focus to a day it knows is disabled', () => {
	const arriving: BrnCalendarState<Date> = { kind: 'arriving', focused: day('2026-05-15'), month: day('2026-05-01') };
	const moving: BrnCalendarState<Date> = { ...arriving, kind: 'moving', from: day('2026-05-13') };
	const closed = calendarContext({ dateDisabled: () => true });

	it('rests at once instead of sending the focus into a disabled calendar', () => {
		const step = nextBrnCalendarState<Date, string>(
			arriving,
			{ type: 'month-input' },
			calendarContext({ disabled: true }),
		);
		expect(step.commands).toEqual([]);
		expect(calendarRowOf(step.state)).toBe('resting 2026-05-15 in 2026-05-01');
	});

	it('rests at once when every day of the shown month is closed', () => {
		const step = nextBrnCalendarState<Date, string>(arriving, { type: 'month-input' }, closed);
		expect(step.commands).toEqual([]);
		expect(calendarRowOf(step.state)).toBe('resting 2026-05-15 in 2026-05-01');
	});

	it('rests when the day the focus came from is closed too', () => {
		const step = nextBrnCalendarState<Date, string>(moving, { type: 'month-input' }, closed);
		expect(step.commands).toEqual([]);
		expect(calendarRowOf(step.state)).toBe('resting 2026-05-15 in 2026-05-01');
	});

	it('stays on the day it believes the focus is on when it drops a focus it did not attempt', () => {
		const only = calendarContext({ dateDisabled: (date) => date.getUTCDate() === 15 });
		const step = brnCalendarReaching<Date, string>(
			{
				state: moving,
				commands: [{ type: 'focus-day', date: day('2026-05-15'), month: day('2026-05-01') }],
				result: 'accepted',
			},
			only,
		);
		expect(calendarTold(step.commands)).toEqual(['focused 2026-05-13']);
		expect(calendarRowOf(step.state)).toBe('active 2026-05-13 in 2026-05-01');
		const unknown = brnCalendarReaching<Date, string>(
			{
				state: arriving,
				commands: [{ type: 'focus-day', date: day('2026-05-15'), month: day('2026-05-01') }],
				result: 'accepted',
			},
			only,
		);
		expect(unknown.commands).toEqual([]);
		expect(calendarRowOf(unknown.state)).toBe('resting 2026-05-15 in 2026-05-01');
	});

	it('still sends the focus to an enabled day', () => {
		const step = nextBrnCalendarState<Date, string>(arriving, { type: 'month-input' }, free);
		expect(calendarTold(step.commands)).toEqual(['focus 2026-05-15']);
		expect(calendarRowOf(step.state)).toBe('arriving 2026-05-15 in 2026-05-01');
	});
});
