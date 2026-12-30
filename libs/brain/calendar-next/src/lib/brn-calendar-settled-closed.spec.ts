import { BrnZonedDateAdapter } from '@spartan-ng/brain/date-time';
import { at, press, settle } from './brn-calendar-host.test';
import { type SettledHost, shownDay, shownSettledHost } from './brn-calendar-settled-host.test';
import { nextBrnCalendarState } from './model/brn-calendar-steps';
import { calendarContext, calendarTold, day } from './model/brn-calendar-table-fixture.test';

describe('what a calendar tells when a day closes under it', () => {
	const errors: string[] = [];
	const caught = (event: ErrorEvent): void => {
		errors.push(event.message);
		event.preventDefault();
		event.stopImmediatePropagation();
	};

	beforeEach(() => {
		errors.length = 0;
		window.addEventListener('error', caught, { capture: true });
	});
	afterEach(() => {
		vi.restoreAllMocks();
		window.removeEventListener('error', caught, { capture: true });
	});

	it.each([
		{
			name: 'the picked day',
			close: (host: SettledHost) => host.closedDays.set([at(2025, 7, 1).getTime()]),
			told: ['day 2025-7-2', 'month 2025-7-1'],
		},
		{
			name: 'the whole month of the picked day',
			close: (host: SettledHost) => host.closedMonths.set([6]),
			told: ['day 2025-8-1', 'month 2025-8-1'],
		},
	])('is the place the calendar shows when the value handler closes $name', async ({ close, told }) => {
		const { fixture, host } = await shownSettledHost();
		host.react = () => close(host);
		shownDay(at(2025, 7, 1)).click();
		await settle(fixture);
		expect(host.told).toEqual(['value 2025-7-1', ...told]);
		expect(errors).toEqual([]);
	});

	it.each([
		{
			name: 'closes the picked day and focuses the next one',
			react: (host: SettledHost) => {
				host.closedDays.set([at(2025, 7, 1).getTime()]);
				shownDay(at(2025, 7, 2)).focus();
			},
			told: ['day 2025-7-2', 'month 2025-7-1'],
		},
		{
			name: 'closes the month of the picked day and opens the view of the months',
			react: (host: SettledHost) => {
				host.closedMonths.set([6]);
				host.calendar()?.send({ type: 'view-opened', view: 'months' });
			},
			told: ['day 2025-8-1', 'month 2025-8-1'],
		},
	])('is the place the calendar shows when the value handler $name', async ({ react, told }) => {
		const { fixture, host } = await shownSettledHost();
		host.react = () => react(host);
		shownDay(at(2025, 7, 1)).click();
		await settle(fixture);
		expect(host.told).toEqual(['value 2025-7-1', ...told]);
		expect(errors).toEqual([]);
	});

	it('ends with the open day in the new time zone when the value handler closes the picked day and changes the zone', async () => {
		const { fixture, host } = await shownSettledHost();
		const zone = 'Pacific/Kiritimati';
		const dates = new BrnZonedDateAdapter(zone);
		const picked = dates.startOfDay(dates.create({ year: 2025, month: 6, day: 1 }));
		host.react = () => {
			host.closedDays.set([at(2025, 7, 1).getTime(), picked.getTime()]);
			host.zone.set(zone);
			fixture.detectChanges();
		};
		const focused: Date[] = [];
		host.calendar()?.focusedDateChange.subscribe((date) => focused.push(date));
		shownDay(at(2025, 7, 1)).click();
		await settle(fixture);
		expect(focused).toEqual([picked, dates.add(picked, { days: 1 })]);
		expect(errors).toEqual([]);
	});

	it('is the picked day again when the day the value handler closed opens again', async () => {
		const { fixture, host } = await shownSettledHost();
		host.react = () => host.closedDays.set([at(2025, 7, 1).getTime()]);
		shownDay(at(2025, 7, 1)).click();
		await settle(fixture);
		host.closedDays.set([]);
		await settle(fixture);
		const stop = Array.from(document.querySelectorAll<HTMLElement>('button')).filter(({ tabIndex }) => tabIndex === 0);
		expect(stop.map((button) => button.getAttribute('aria-label'))).toEqual([at(2025, 7, 2).toDateString()]);
		expect(host.told.at(-2)).toBe('day 2025-7-2');
		shownDay(at(2025, 7, 1)).focus();
		await settle(fixture);
		expect(host.told.at(-1)).toBe('day 2025-7-1');
		expect(errors).toEqual([]);
	});

	it('is told once: the focus on the day that took the place of the closed one repeats nothing', async () => {
		const { fixture, host } = await shownSettledHost();
		host.react = () => host.closedMonths.set([6]);
		shownDay(at(2025, 7, 1)).click();
		await settle(fixture);
		shownDay(at(2025, 8, 1)).focus();
		await settle(fixture);
		expect(host.told).toEqual(['value 2025-7-1', 'day 2025-8-1', 'month 2025-8-1']);
		expect(errors).toEqual([]);
	});

	it('is the month too when the last day of the shown month closes', async () => {
		const { fixture, host } = await shownSettledHost();
		host.react = () => host.closedDays.set([at(2025, 6, 30).getTime()]);
		shownDay(at(2025, 6, 30)).click();
		await settle(fixture);
		expect(host.told).toEqual(['value 2025-6-30', 'day 2025-7-1', 'month 2025-7-1']);
		expect(errors).toEqual([]);
	});

	it('is the next day when the value handler closes the day that had the focus before the pick', async () => {
		const { fixture, host } = await shownSettledHost();
		shownDay(at(2025, 6, 20)).focus();
		await settle(fixture);
		host.react = () => host.closedDays.set([at(2025, 6, 20).getTime()]);
		press(shownDay(at(2025, 6, 20)), 'Enter');
		await settle(fixture);
		expect(host.told).toEqual(['day 2025-6-20', 'value 2025-6-20', 'day 2025-6-21']);
		expect(document.activeElement).toBe(shownDay(at(2025, 6, 21)));
		expect(errors).toEqual([]);
	});

	it('is the month of a second pick that starts where the closed month left the calendar', async () => {
		const { fixture, host } = await shownSettledHost();
		const { react } = host;
		host.react = () => {
			host.react = react;
			host.closedMonths.set([6]);
			fixture.detectChanges();
			shownDay(at(2025, 8, 5)).click();
		};
		shownDay(at(2025, 7, 1)).click();
		await settle(fixture);
		expect(host.told).toEqual(['value 2025-7-1', 'value 2025-8-5', 'day 2025-8-5', 'month 2025-8-1']);
		expect(errors).toEqual([]);
	});

	it.each([
		{
			name: 'a focus on that day',
			act: () => shownDay(at(2025, 6, 16)).focus(),
		},
		{
			name: 'an opened view of the months',
			act: (host: SettledHost) => host.calendar()?.send({ type: 'view-opened', view: 'months' }),
		},
	])('is also told without a pick when the day of the calendar closes: $name', async ({ act }) => {
		const { fixture, host } = await shownSettledHost();
		shownDay(at(2025, 6, 14)).focus();
		shownDay(at(2025, 6, 15)).focus();
		await settle(fixture);
		expect(host.told).toEqual(['day 2025-6-14', 'day 2025-6-15']);
		host.closedDays.set([at(2025, 6, 15).getTime()]);
		await settle(fixture);
		act(host);
		await settle(fixture);
		expect(host.told.slice(2)).toEqual(['day 2025-6-16']);
		expect(errors).toEqual([]);
	});

	it.each([
		{
			name: 'picks the next open month',
			react: (host: SettledHost) => {
				host.closedMonths.set([6]);
				host.calendar()?.send({ type: 'month-picked', month: 7, position: 0 });
			},
			shows: at(2025, 8, 1),
			told: [],
		},
		{
			name: 'picks the year that is shown',
			react: (host: SettledHost) => {
				host.closedMonths.set([6]);
				host.calendar()?.send({ type: 'year-picked', year: 2025, position: 0 });
			},
			shows: at(2025, 8, 1),
			told: [],
		},
		{
			name: 'sends a key to it',
			react: (host: SettledHost) => {
				host.closedDays.set([at(2025, 7, 1).getTime()]);
				press(shownDay(at(2025, 7, 1)), 'ArrowRight');
			},
			shows: at(2025, 7, 2),
			told: ['month 2025-7-1'],
		},
	])('limit: is not the new day when the value handler closes the picked day and $name', async (limit) => {
		const { fixture, host } = await shownSettledHost();
		host.react = () => limit.react(host);
		shownDay(at(2025, 7, 1)).click();
		await settle(fixture);
		expect(shownDay(limit.shows).tabIndex).toBe(0);
		expect(host.told).toEqual(['value 2025-7-1', ...limit.told]);
		expect(errors).toEqual([]);
	});

	it('is the month too when fewer months are shown and the focus moves inside the month that is left', () => {
		const step = nextBrnCalendarState<Date, string>(
			{ kind: 'active', focused: day('2026-06-15'), month: day('2026-05-01') },
			{ type: 'day-focused', date: day('2026-06-16') },
			calendarContext({ numberOfMonths: 1 }),
		);
		expect(calendarTold(step.commands)).toEqual(['focused 2026-06-16', 'month 2026-06-01']);
	});
});
