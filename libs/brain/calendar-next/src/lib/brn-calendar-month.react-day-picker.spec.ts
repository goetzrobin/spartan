import { at, dayButton, label, next, one, press, renderCalendar, tabbable, text, ymd } from './brn-calendar-host.test';

describe('BrnCalendarRoot month (react-day-picker DayPicker month)', () => {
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
