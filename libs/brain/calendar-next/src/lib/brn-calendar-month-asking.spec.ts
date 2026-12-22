import {
	at,
	dayButton,
	label,
	next,
	press,
	previous,
	renderCalendar,
	tabbable,
	text,
	ymd,
} from './brn-calendar-host.test';
import { nextBrnCalendarState } from './model/brn-calendar-steps';
import { calendarContext, calendarRowOf, day } from './model/brn-calendar-table-fixture.test';

const held = (roundTrip: boolean) =>
	renderCalendar((h) => {
		h.month.set(at(2023, 1, 1));
		h.today.set(at(2023, 1, 15));
		h.defaultFocusedDate.set(at(2023, 1, 20));
		h.roundTrip.set(roundTrip);
	});

describe('BrnCalendarRoot under a held month: a move that asks for another month', () => {
	it('lands on the asked day once the parent writes the asked month back after a key', async () => {
		const { host, update } = await held(true);
		dayButton(31).focus();
		await update();
		press(dayButton(31), 'ArrowRight');
		await update();
		expect(host.monthChanges.map(ymd)).toEqual(['2023-2-1']);
		expect(text(label())).toBe('February 2023');
		expect(text(tabbable())).toBe('1');
		expect(document.activeElement).toBe(dayButton(1));
	});

	it('lands on the asked day once the parent writes the asked month back after the next button', async () => {
		const { host, update } = await held(true);
		next().click();
		await update();
		expect(host.monthChanges.map(ymd)).toEqual(['2023-2-1']);
		expect(host.focusChanges.map(ymd)).toEqual(['2023-2-20']);
		expect(text(label())).toBe('February 2023');
		expect(text(tabbable())).toBe('20');
	});

	it('keeps the tab stop on the day the move started from while the parent does not answer', async () => {
		const { host, update } = await held(false);
		dayButton(31).focus();
		await update();
		press(dayButton(31), 'ArrowRight');
		await update();
		expect(text(label())).toBe('January 2023');
		expect(text(tabbable())).toBe('31');
		expect(document.activeElement).toBe(dayButton(31));
		press(dayButton(31), 'ArrowLeft');
		await update();
		expect(document.activeElement).toBe(dayButton(30));
		expect(host.monthChanges.map(ymd)).toEqual(['2023-2-1']);
	});

	it('replaces a pending request with a new one', async () => {
		const { host, update } = await held(false);
		next().click();
		await update();
		previous().click();
		await update();
		expect(host.monthChanges.map(ymd)).toEqual(['2023-2-1', '2022-12-1']);
		expect(text(tabbable())).toBe('20');
		host.month.set(at(2022, 12, 1));
		await update();
		expect(text(label())).toBe('December 2022');
		expect(text(tabbable())).toBe('20');
	});

	it('drops the request when the parent writes another month', async () => {
		const { host, update } = await held(false);
		dayButton(31).focus();
		await update();
		press(dayButton(31), 'ArrowRight');
		await update();
		host.month.set(at(2023, 5, 1));
		await update();
		expect(text(label())).toBe('May 2023');
		expect(text(tabbable())).toBe('31');
	});
});

describe('the calendar model under a held month', () => {
	const may = calendarContext({ month: day('2026-05-01') });
	const june = calendarContext({ month: day('2026-06-01') });

	it('keeps the origin and stores the asked day, then lands on it', () => {
		const asked = nextBrnCalendarState<Date, string>(
			{ kind: 'active', focused: day('2026-05-31'), month: day('2026-05-01') },
			{
				type: 'key-pressed',
				repeat: false,
				key: 'ArrowRight',
				modifiers: [],
				direction: 'ltr',
				date: day('2026-05-31'),
				cause: 'k',
			},
			may,
		);
		expect(calendarRowOf(asked.state)).toBe('active-asking 2026-05-31 in 2026-05-01 asked 2026-06-01');
		const answered = nextBrnCalendarState<Date, string>(asked.state, { type: 'month-input' }, june);
		expect(calendarRowOf(answered.state)).toBe('arriving 2026-06-01 in 2026-06-01');
	});

	it('lands on the day the next button asked for', () => {
		const asked = nextBrnCalendarState<Date, string>(
			{ kind: 'resting', focused: day('2026-05-20'), month: day('2026-05-01') },
			{ type: 'next-month-pressed' },
			may,
		);
		expect(calendarRowOf(asked.state)).toBe('resting-asking 2026-05-20 in 2026-05-01 asked 2026-06-20');
		const answered = nextBrnCalendarState<Date, string>(asked.state, { type: 'month-input' }, june);
		expect(calendarRowOf(answered.state)).toBe('resting 2026-06-20 in 2026-06-01');
	});

	it('asks again for a key that repeats before the day focus has moved', () => {
		const key = {
			type: 'key-pressed',
			repeat: false,
			key: 'ArrowRight',
			modifiers: [],
			direction: 'ltr',
			date: day('2026-05-30'),
			cause: 'k',
		} as const;
		const travelling = {
			kind: 'moving',
			focused: day('2026-05-31'),
			month: day('2026-05-01'),
			from: day('2026-05-30'),
		} as const;
		const asked = nextBrnCalendarState<Date, string>(travelling, key, may);
		expect(calendarRowOf(asked.state)).toBe('moving-asking 2026-05-31 in 2026-05-01 asked 2026-06-01 from 2026-05-30');
		const repeated = nextBrnCalendarState<Date, string>(asked.state, key, may);
		expect(calendarRowOf(repeated.state)).toBe(
			'moving-asking 2026-05-31 in 2026-05-01 asked 2026-06-01 from 2026-05-30',
		);
		expect(repeated.commands.filter((command) => command.type === 'emit-month-change')).toHaveLength(1);
		const answered = nextBrnCalendarState<Date, string>(repeated.state, { type: 'month-input' }, june);
		expect(calendarRowOf(answered.state)).toBe('arriving 2026-06-01 in 2026-06-01');
	});

	it('keeps the request through a blur, and clears it on a press inside the held month', () => {
		const asking = {
			kind: 'active-asking',
			focused: day('2026-05-31'),
			month: day('2026-05-01'),
			asked: day('2026-06-01'),
		} as const;
		const blurred = nextBrnCalendarState<Date, string>(asking, { type: 'days-blurred' }, may);
		expect(calendarRowOf(blurred.state)).toBe('resting-asking 2026-05-31 in 2026-05-01 asked 2026-06-01');
		const answered = nextBrnCalendarState<Date, string>(blurred.state, { type: 'month-input' }, june);
		expect(calendarRowOf(answered.state)).toBe('resting 2026-06-01 in 2026-06-01');
		expect(answered.commands).toEqual([{ type: 'emit-focused-change', date: day('2026-06-01') }]);
		const pressed = nextBrnCalendarState<Date, string>(
			asking,
			{ type: 'day-pressed', date: day('2026-05-10'), cause: 'c' },
			may,
		);
		expect(calendarRowOf(pressed.state)).toBe('moving 2026-05-10 in 2026-05-01 from 2026-05-31');
	});
});
