import { at, next, previous, renderCalendar, ymd } from './brn-calendar-host.test';

const march = (h: { defaultFocusedDate: { set(date: Date): void } }) => h.defaultFocusedDate.set(at(2025, 3, 15));

describe('BrnCalendarNextMonth (ng-primitives NgpDatePickerNextMonth)', () => {
	it('should create [ngdp-9]', async () => {
		await renderCalendar(march);
		expect(next()).toBeInstanceOf(HTMLButtonElement);
	});

	it('should navigate to next month when clicked [ngdp-10]', async () => {
		const { host, update } = await renderCalendar(march);
		next().click();
		await update();
		expect(ymd(host.focusChanges.at(-1))).toBe('2025-4-15');
	});

	it('should advance exactly one month from the 31st of a month into a shorter month [ngdp-11]', async () => {
		const { host } = await renderCalendar((h) => h.defaultFocusedDate.set(at(2026, 5, 31)));
		next().click();
		expect(ymd(host.focusChanges.at(-1))).toBe('2026-6-30');
	});

	it('should handle navigation from December to January of next year [ngdp-12]', async () => {
		const { host } = await renderCalendar((h) => h.defaultFocusedDate.set(at(2025, 12, 15)));
		next().click();
		expect(ymd(host.focusChanges.at(-1))).toBe('2026-1-15');
	});

	it('should not navigate when disabled [ngdp-13]', async () => {
		const { host } = await renderCalendar((h) => {
			march(h);
			h.disabled.set(true);
		});
		next().click();
		next().dispatchEvent(new MouseEvent('click', { bubbles: true }));
		expect(host.focusChanges).toEqual([]);
	});

	it('should be disabled when max date is in current month [ngdp-14]', async () => {
		await renderCalendar((h) => {
			march(h);
			h.max.set(at(2025, 3, 31));
		});
		expect(next()).toHaveAttribute('aria-disabled', 'true');
	});

	it('should not be disabled when max date is in next month [ngdp-15]', async () => {
		await renderCalendar((h) => {
			march(h);
			h.max.set(at(2025, 4, 1));
		});
		expect(next()).not.toHaveAttribute('aria-disabled');
	});

	it('should set time to midnight when navigating [ngdp-16]', async () => {
		const { host } = await renderCalendar((h) => h.defaultFocusedDate.set(new Date(2025, 2, 15, 14, 30, 45, 500)));
		next().click();
		const emitted = host.focusChanges.at(-1);
		expect([emitted?.getHours(), emitted?.getMinutes(), emitted?.getSeconds(), emitted?.getMilliseconds()]).toEqual([
			0, 0, 0, 0,
		]);
	});

	it('should have correct aria-disabled attribute when disabled [ngdp-17]', async () => {
		await renderCalendar((h) => h.disabled.set(true));
		expect(next().getAttribute('aria-disabled')).toBe('true');
	});

	it('should have correct aria-disabled attribute when not disabled [ngdp-18]', async () => {
		await renderCalendar();
		expect(next()).not.toHaveAttribute('aria-disabled');
	});

	it('should have type="button" attribute for button elements [ngdp-19]', async () => {
		await renderCalendar();
		expect(next().getAttribute('type')).toBe('button');
	});
});

describe('BrnCalendarPreviousMonth (ng-primitives NgpDatePickerPreviousMonth)', () => {
	it('should create [ngdp-20]', async () => {
		await renderCalendar(march);
		expect(previous()).toBeInstanceOf(HTMLButtonElement);
	});

	it('should navigate to previous month when clicked [ngdp-21]', async () => {
		const { host } = await renderCalendar(march);
		previous().click();
		expect(ymd(host.focusChanges.at(-1))).toBe('2025-2-15');
	});

	it('should handle navigation from 31st of month to previous month without 31 days [ngdp-22]', async () => {
		const { host } = await renderCalendar((h) => h.defaultFocusedDate.set(at(2025, 3, 31)));
		previous().click();
		expect(ymd(host.focusChanges.at(-1))).toBe('2025-2-28');
	});

	it('should handle navigation from January to December of previous year [ngdp-23]', async () => {
		const { host } = await renderCalendar((h) => h.defaultFocusedDate.set(at(2025, 1, 15)));
		previous().click();
		expect(ymd(host.focusChanges.at(-1))).toBe('2024-12-15');
	});

	it('should not navigate when disabled [ngdp-24]', async () => {
		const { host } = await renderCalendar((h) => {
			march(h);
			h.disabled.set(true);
		});
		previous().click();
		previous().dispatchEvent(new MouseEvent('click', { bubbles: true }));
		expect(host.focusChanges).toEqual([]);
	});

	it('should be disabled when min date is in current month [ngdp-25]', async () => {
		await renderCalendar((h) => {
			march(h);
			h.min.set(at(2025, 3, 1));
		});
		expect(previous()).toHaveAttribute('aria-disabled', 'true');
	});

	it('should not be disabled when min date is in previous month [ngdp-26]', async () => {
		await renderCalendar((h) => {
			march(h);
			h.min.set(at(2025, 2, 28));
		});
		expect(previous()).not.toHaveAttribute('aria-disabled');
	});

	it('should set time to midnight when navigating [ngdp-27]', async () => {
		const { host } = await renderCalendar((h) => h.defaultFocusedDate.set(new Date(2025, 2, 15, 14, 30, 45, 500)));
		previous().click();
		const emitted = host.focusChanges.at(-1);
		expect([emitted?.getHours(), emitted?.getMinutes(), emitted?.getSeconds(), emitted?.getMilliseconds()]).toEqual([
			0, 0, 0, 0,
		]);
	});

	it('should have correct aria-disabled attribute when disabled [ngdp-28]', async () => {
		await renderCalendar((h) => h.disabled.set(true));
		expect(previous().getAttribute('aria-disabled')).toBe('true');
	});

	it('should have correct aria-disabled attribute when not disabled [ngdp-29]', async () => {
		await renderCalendar();
		expect(previous()).not.toHaveAttribute('aria-disabled');
	});

	it('should have type="button" attribute for button elements [ngdp-30]', async () => {
		await renderCalendar();
		expect(previous().getAttribute('type')).toBe('button');
	});
});
