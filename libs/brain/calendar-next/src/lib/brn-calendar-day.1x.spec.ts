import {
	at,
	type BrnTestCalendar,
	dayButton,
	press,
	renderCalendar,
	tabbable,
	text,
	ymd,
} from './brn-calendar-host.test';

const weekend = (date: Date): boolean => date.getDay() === 0 || date.getDay() === 6;

function closedWeekends(start: Date, more: (host: BrnTestCalendar) => void = () => undefined) {
	return renderCalendar((h) => {
		h.defaultFocusedDate.set(start);
		h.dateDisabled.set(weekend);
		more(h);
	});
}

describe('BrnCalendarDay (1.x BrnCalendar keyboard navigation)', () => {
	it('skips disabled weekends on ArrowRight [old-cal-1]', async () => {
		const { update } = await closedWeekends(at(2026, 9, 18));
		dayButton(18).focus();
		press(dayButton(18), 'ArrowRight');
		await update();
		expect(document.activeElement).toBe(dayButton(21));
		expect(dayButton(21).tabIndex).toBe(0);
		expect(dayButton(19).disabled).toBe(true);
	});

	it('moves actual keyboard focus across a month boundary [old-cal-2]', async () => {
		const { update } = await closedWeekends(at(2026, 9, 30));
		dayButton(30).focus();
		press(dayButton(30), 'ArrowRight');
		await update();
		expect(document.activeElement).toBe(dayButton(1));
		expect(text(document.querySelector('[brnCalendarLabel]'))).toBe('October 2026');
	});

	it('preserves keyboard focus in the navigated month when availability changes [old-cal-3]', async () => {
		const { host, update } = await closedWeekends(at(2026, 9, 30));
		dayButton(30).focus();
		press(dayButton(30), 'ArrowRight');
		await update();
		expect(document.activeElement).toBe(dayButton(1));
		host.dateDisabled.set((date) => date.getDay() === 0);
		await update();
		expect(dayButton(1).tabIndex).toBe(0);
		expect(document.activeElement).toBe(dayButton(1));
	});

	it('keeps the tab stop on an enabled day when the initial day is disabled [old-cal-4]', async () => {
		await closedWeekends(at(2026, 9, 19), (h) => h.tabStop.set('next-enabled-day'));
		expect(dayButton(21).tabIndex).toBe(0);
		expect(dayButton(19).tabIndex).toBe(-1);
	});

	it('falls back when the max date blocks forward focus [old-cal-5]', async () => {
		await closedWeekends(at(2026, 9, 19), (h) => {
			h.max.set(at(2026, 9, 19));
			h.tabStop.set('next-enabled-day');
		});
		expect(dayButton(18).tabIndex).toBe(0);
	});

	it('skips a disabled ArrowDown target [old-cal-6]', async () => {
		const { update } = await closedWeekends(at(2026, 9, 18), (h) =>
			h.dateDisabled.set((date) => date.getDate() === 25),
		);
		dayButton(18).focus();
		press(dayButton(18), 'ArrowDown');
		await update();
		expect(document.activeElement).toBe(dayButton(26));
	});

	it('finds the first enabled day on Home [old-cal-7]', async () => {
		const { update } = await closedWeekends(at(2026, 11, 18), (h) => h.homeEndScope.set('month'));
		dayButton(18).focus();
		press(dayButton(18), 'Home');
		await update();
		expect(document.activeElement).toBe(dayButton(2));
	});

	it.each(['Home', 'End'])('keeps %s inside the focused month when availability changes [old-cal-8]', async (key) => {
		const availability = { septemberClosed: false };
		const { host } = await closedWeekends(at(2026, 9, 18), (h) => {
			h.dateDisabled.set((date) => (availability.septemberClosed ? date.getMonth() === 8 : weekend(date)));
			h.homeEndScope.set('month');
		});
		const current = dayButton(18);
		current.focus();
		host.focusChanges.length = 0;
		availability.septemberClosed = true;
		press(current, key);
		expect(host.focusChanges.map(ymd)).toEqual([]);
		expect(document.activeElement).toBe(current);
	});

	it('moves Home to the first enabled day when min falls inside the month [old-cal-9]', async () => {
		const { update } = await closedWeekends(at(2026, 9, 15), (h) => {
			h.min.set(at(2026, 9, 10));
			h.homeEndScope.set('month');
		});
		dayButton(15).focus();
		press(dayButton(15), 'Home');
		await update();
		expect(document.activeElement).toBe(dayButton(10));
	});

	it('moves End to the last enabled day when max falls inside the month [old-cal-10]', async () => {
		const { update } = await closedWeekends(at(2026, 9, 15), (h) => {
			h.max.set(at(2026, 9, 18));
			h.homeEndScope.set('month');
		});
		dayButton(15).focus();
		press(dayButton(15), 'End');
		await update();
		expect(document.activeElement).toBe(dayButton(18));
	});

	it('skips a disabled same-numbered day on PageUp [old-cal-11]', async () => {
		const { update } = await closedWeekends(at(2026, 10, 19));
		dayButton(19).focus();
		press(dayButton(19), 'PageUp');
		await update();
		expect(document.activeElement).toBe(dayButton(18));
		expect(text(document.querySelector('[brnCalendarLabel]'))).toBe('September 2026');
	});

	it('uses the previous enabled date for ArrowRight in RTL [old-cal-12]', async () => {
		const { update } = await closedWeekends(at(2026, 9, 18));
		const calendar = document.querySelector<HTMLElement>('[brnCalendarRoot]');
		if (calendar !== null) calendar.style.direction = 'rtl';
		dayButton(18).focus();
		press(dayButton(18), 'ArrowRight');
		await update();
		expect(document.activeElement).toBe(dayButton(17));
	});

	it('stays on the enabled day when every later day up to max is disabled', async () => {
		const { update } = await renderCalendar((h) => {
			h.defaultFocusedDate.set(at(2025, 8, 18));
			h.max.set(at(2025, 8, 20));
			h.dateDisabled.set((date) => date.getDate() >= 19);
		});
		press(tabbable(), 'ArrowRight');
		await update();
		expect(text(tabbable())).toBe('18');
	});
});
