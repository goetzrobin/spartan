import {
	at,
	dayButton,
	label,
	labels,
	next,
	one,
	press,
	previous,
	renderCalendar,
	tabbable,
	text,
	ymd,
} from './brn-calendar-host.test';

const shown = (): string[] => labels().map(text);

describe('BrnCalendarRoot month (react-day-picker DayPicker month)', () => {
	describe('when no startMonth or endMonth is given: when month is in context', () => {
		it('return that month [rdp-128]', async () => {
			await renderCalendar((h) => {
				h.month.set(at(2010, 12, 12));
				h.defaultFocusedDate.set(at(2011, 12, 12));
				h.today.set(at(2012, 12, 12));
			});
			expect(shown()).toEqual(['December 2010']);
		});
	});

	describe('when the `month` is changed programmatically', () => {
		it('should update the calendar to reflect the new month [rdp-33]', async () => {
			const { host, update } = await renderCalendar((h) => h.month.set(at(2023, 1, 1)));
			expect(text(label())).toBe('January 2023');
			host.month.set(at(2023, 2, 1));
			await update();
			expect(text(label())).toBe('February 2023');
			expect(host.monthChanges).toEqual([]);
			expect(host.focusChanges).toEqual([]);
		});

		describe('when the controlled month removes the focused day', () => {
			const initialDay = at(2026, 3, 15);
			const newDay = at(2026, 11, 15);
			const controlled = () =>
				renderCalendar((h) => {
					h.month.set(initialDay);
					h.value.set(initialDay);
				});

			it('moves focus to the selected day in the new month [rdp-34]', async () => {
				const { host, update } = await controlled();
				dayButton(15).focus();
				await update();
				host.month.set(newDay);
				host.value.set(newDay);
				await update();
				expect(text(label())).toBe('November 2026');
				expect(document.activeElement).toBe(dayButton(15));
				expect(dayButton(15)).toHaveAttribute('data-selected', '');
			});

			it('does not move focus [rdp-35]', async () => {
				const { host, update } = await controlled();
				const outside = one<HTMLButtonElement>('[data-testid="before"]');
				dayButton(15).focus();
				await update();
				outside.focus();
				await update();
				host.month.set(newDay);
				host.value.set(newDay);
				await update();
				expect(text(label())).toBe('November 2026');
				expect(document.activeElement).toBe(outside);
			});
		});
	});

	describe('a held month', () => {
		it('shows the month of the input and keeps the day number of the default focused date', async () => {
			await renderCalendar((h) => h.month.set(at(2023, 1, 20)));
			expect(text(label())).toBe('January 2023');
			expect(text(tabbable())).toBe('15');
		});

		it('puts the tab stop on the selected day of the month, then on today, then on the day number', async () => {
			const { host, update } = await renderCalendar((h) => {
				h.month.set(at(2023, 1, 1));
				h.today.set(at(2023, 2, 9));
				h.defaultValue.set(at(2023, 3, 21));
				h.defaultFocusedDate.set(undefined);
			});
			expect(text(tabbable())).toBe('21');
			host.month.set(at(2023, 3, 1));
			await update();
			expect(text(tabbable())).toBe('21');
			host.month.set(at(2023, 2, 1));
			await update();
			expect(text(tabbable())).toBe('9');
		});

		it('announces the month a navigation asks for and moves when the parent writes it back', async () => {
			const { host, update } = await renderCalendar((h) => h.month.set(at(2023, 1, 1)));
			next().click();
			await update();
			expect(host.monthChanges.map(ymd)).toEqual(['2023-2-1']);
			expect(text(label())).toBe('February 2023');
		});

		it('stays on the month of the input while the parent does not write the asked month back', async () => {
			const { host, update } = await renderCalendar((h) => {
				h.month.set(at(2023, 1, 1));
				h.roundTrip.set(false);
			});
			next().click();
			await update();
			expect(host.monthChanges.map(ymd)).toEqual(['2023-2-1']);
			expect(text(label())).toBe('January 2023');
			next().click();
			await update();
			expect(host.monthChanges.map(ymd)).toEqual(['2023-2-1', '2023-2-1']);
			expect(text(label())).toBe('January 2023');
		});

		it('asks for the next month again on a second arrow key and keeps focus while the parent does not write it back', async () => {
			const { host, update } = await renderCalendar((h) => {
				h.month.set(at(2023, 1, 1));
				h.roundTrip.set(false);
			});
			dayButton(31).focus();
			await update();
			press(dayButton(31), 'ArrowRight');
			await update();
			press(dayButton(31), 'ArrowRight');
			await update();
			expect(host.monthChanges.map(ymd)).toEqual(['2023-2-1', '2023-2-1']);
			expect(host.focusChanges.map(ymd)).toEqual(['2023-1-31']);
			expect(text(label())).toBe('January 2023');
			expect(document.activeElement).toBe(dayButton(31));
		});

		it('goes back to the month it showed when the input is unset after a refused navigation', async () => {
			const { host, update } = await renderCalendar((h) => {
				h.month.set(at(2023, 1, 1));
				h.roundTrip.set(false);
			});
			next().click();
			await update();
			host.month.set(undefined);
			await update();
			expect(text(label())).toBe('January 2023');
		});

		it('follows the keyboard into the next month once the parent writes the month back', async () => {
			const { host, update } = await renderCalendar((h) => h.month.set(at(2023, 1, 1)));
			dayButton(31).focus();
			await update();
			press(dayButton(31), 'ArrowRight');
			await update();
			expect(host.monthChanges.map(ymd)).toEqual(['2023-2-1']);
			expect(text(label())).toBe('February 2023');
			expect(document.activeElement).toBe(dayButton(1));
		});

		it('shows the nearest month inside min and max when the input lies outside them', async () => {
			await renderCalendar((h) => {
				h.month.set(at(2024, 6, 1));
				h.min.set(at(2024, 7, 1));
				h.max.set(at(2024, 10, 31));
			});
			expect(text(label())).toBe('July 2024');
		});

		it('goes back to its own month when the input is unset', async () => {
			const { host, update } = await renderCalendar((h) => h.month.set(at(2023, 1, 1)));
			host.month.set(undefined);
			await update();
			expect(text(label())).toBe('August 2025');
		});
	});
});

describe('BrnCalendarRoot with several months (react-day-picker getNextMonth and getPreviousMonth)', () => {
	it('blocks previous while min lies in the first shown month, wherever the focused day is', async () => {
		const { update } = await renderCalendar((h) => {
			h.defaultFocusedDate.set(at(2026, 11, 15));
			h.numberOfMonths.set(2);
			h.min.set(at(2026, 11, 10));
		});
		dayButton(15, document.querySelectorAll('[brnCalendarGrid]')[1]).focus();
		await update();
		expect(shown()).toEqual(['November 2026', 'December 2026']);
		expect(previous()).toHaveAttribute('aria-disabled', 'true');
		previous().click();
		await update();
		expect(shown()).toEqual(['November 2026', 'December 2026']);
	});

	it('blocks next while max lies in the shown months, wherever the focused day is', async () => {
		const { update } = await renderCalendar((h) => {
			h.defaultFocusedDate.set(at(2026, 11, 10));
			h.numberOfMonths.set(2);
			h.max.set(at(2026, 12, 20));
		});
		expect(shown()).toEqual(['November 2026', 'December 2026']);
		expect(next()).toHaveAttribute('aria-disabled', 'true');
		next().click();
		await update();
		expect(shown()).toEqual(['November 2026', 'December 2026']);
		expect(text(tabbable())).toBe('10');
	});

	it('moves the shown months by one while max lies after them', async () => {
		const { update } = await renderCalendar((h) => {
			h.defaultFocusedDate.set(at(2026, 11, 10));
			h.numberOfMonths.set(2);
			h.max.set(at(2027, 1, 20));
		});
		expect(next()).not.toHaveAttribute('aria-disabled');
		next().click();
		await update();
		expect(shown()).toEqual(['December 2026', 'January 2027']);
		expect(next()).toHaveAttribute('aria-disabled', 'true');
	});
});
