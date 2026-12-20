import { at, type BrnTestCalendar, next, previous, renderCalendar, ymd } from './brn-calendar-host.test';

const weekend = (date: Date): boolean => date.getDay() === 0 || date.getDay() === 6;

function setup(focus: Date, more: (host: BrnTestCalendar) => void = () => undefined) {
	return renderCalendar((h) => {
		h.defaultFocusedDate.set(focus);
		more(h);
	});
}

describe('BrnCalendarPreviousMonth and BrnCalendarNextMonth (1.x calendar previous/next month buttons)', () => {
	it('keeps next enabled when dateDisabled rejects only the same day number in the target month [old-cal-13]', async () => {
		const { host } = await setup(at(2026, 9, 18), (h) => h.dateDisabled.set(weekend));
		expect(next()).not.toHaveAttribute('aria-disabled');
		expect(next().getAttribute('aria-disabled')).toBeNull();
		next().click();
		expect(ymd(host.focusChanges.at(-1))).toBe('2026-10-19');
	});

	it('keeps previous enabled when dateDisabled rejects only the same day number in the target month [old-cal-14]', async () => {
		const { host } = await setup(at(2026, 10, 5), (h) => h.dateDisabled.set(weekend));
		expect(previous()).not.toHaveAttribute('aria-disabled');
		expect(previous().getAttribute('aria-disabled')).toBeNull();
		previous().click();
		const date = host.focusChanges.at(-1) ?? at(2000, 1, 1);
		expect([date.getFullYear(), date.getMonth()]).toEqual([2026, 8]);
		expect(weekend(date)).toBe(false);
	});

	it('focuses the same day number when that day is enabled in the target month [old-cal-15]', async () => {
		const { host } = await setup(at(2026, 9, 14), (h) => h.dateDisabled.set(weekend));
		next().click();
		expect(ymd(host.focusChanges.at(-1))).toBe('2026-10-14');
	});

	it('disables next when max is the last day of the focused month [old-cal-16]', async () => {
		await setup(at(2026, 9, 18), (h) => h.max.set(at(2026, 9, 30)));
		expect(next()).toHaveAttribute('aria-disabled', 'true');
		expect(previous()).not.toHaveAttribute('aria-disabled');
	});

	it('disables previous when min is the first day of the focused month [old-cal-17]', async () => {
		await setup(at(2026, 9, 18), (h) => h.min.set(at(2026, 9, 1)));
		expect(previous()).toHaveAttribute('aria-disabled', 'true');
		expect(next()).not.toHaveAttribute('aria-disabled');
	});

	it('focuses the constrained day when max cuts the target month and that day is enabled [old-cal-18]', async () => {
		const { host } = await setup(at(2026, 9, 18), (h) => h.max.set(at(2026, 10, 15)));
		expect(next()).not.toHaveAttribute('aria-disabled');
		next().click();
		expect(ymd(host.focusChanges.at(-1))).toBe('2026-10-15');
	});

	it('disables next when dateDisabled rejects every day in the target month [old-cal-19]', async () => {
		await setup(at(2026, 9, 18), (h) => h.dateDisabled.set((date) => date.getMonth() === 9));
		expect(next()).toHaveAttribute('aria-disabled', 'true');
		expect(previous()).not.toHaveAttribute('aria-disabled');
	});
});
