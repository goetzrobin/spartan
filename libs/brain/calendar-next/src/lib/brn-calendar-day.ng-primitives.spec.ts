import { at, cellOf, dayButton, press, renderCalendar, tabbable, text, ymd } from './brn-calendar-host.test';

describe('BrnCalendarDay (ng-primitives NgpDatePicker)', () => {
	describe('keyboard grid navigation', () => {
		it('should move focus one day forward with ArrowRight [ngdp-47]', async () => {
			const { update } = await renderCalendar();
			press(tabbable(), 'ArrowRight');
			await update();
			expect(text(tabbable())).toBe('16');
			expect(document.activeElement).toBe(tabbable());
		});

		it('should move focus one day backward with ArrowLeft [ngdp-48]', async () => {
			const { update } = await renderCalendar();
			press(tabbable(), 'ArrowLeft');
			await update();
			expect(text(tabbable())).toBe('14');
		});

		it('should ignore navigation keys with a modifier held and not preventDefault [ngdp-49]', async () => {
			const { update } = await renderCalendar();
			const before = tabbable();
			const event = press(before, 'ArrowLeft', { altKey: true });
			await update();
			expect(tabbable()).toBe(before);
			expect(event.defaultPrevented).toBe(false);
		});

		it('should move focus one week forward with ArrowDown [ngdp-50]', async () => {
			const { update } = await renderCalendar();
			press(tabbable(), 'ArrowDown');
			await update();
			expect(text(tabbable())).toBe('22');
		});

		it('should move focus one week backward with ArrowUp [ngdp-51]', async () => {
			const { update } = await renderCalendar();
			press(tabbable(), 'ArrowUp');
			await update();
			expect(text(tabbable())).toBe('8');
		});

		it('should move focus to the first day of the month with Home [ngdp-52]', async () => {
			const { update } = await renderCalendar((h) => h.homeEndScope.set('month'));
			press(tabbable(), 'Home');
			await update();
			expect(text(tabbable())).toBe('1');
		});

		it('should move focus to the last day of the month with End [ngdp-53]', async () => {
			const { update } = await renderCalendar((h) => h.homeEndScope.set('month'));
			press(tabbable(), 'End');
			await update();
			expect(text(tabbable())).toBe('31');
		});

		it('should move focus to the previous month with PageUp [ngdp-54]', async () => {
			const { host, update } = await renderCalendar();
			press(tabbable(), 'PageUp');
			await update();
			expect(ymd(host.focusChanges.at(-1))).toBe('2025-7-15');
			expect(text(tabbable())).toBe('15');
			expect(document.activeElement).toBe(tabbable());
		});

		it('should move focus to the next month with PageDown [ngdp-55]', async () => {
			const { host, update } = await renderCalendar();
			press(tabbable(), 'PageDown');
			await update();
			expect(ymd(host.focusChanges.at(-1))).toBe('2025-9-15');
		});

		it('should cross the month boundary when arrowing off the first day [ngdp-56]', async () => {
			const { host, update } = await renderCalendar((h) => h.defaultFocusedDate.set(at(2025, 8, 1)));
			press(tabbable(), 'ArrowLeft');
			await update();
			expect(ymd(host.focusChanges.at(-1))).toBe('2025-7-31');
			expect(text(tabbable())).toBe('31');
		});

		it('should reverse ArrowRight/ArrowLeft in an RTL calendar [ngdp-57]', async () => {
			const { update } = await renderCalendar((h) => h.dir.set('rtl'));
			press(tabbable(), 'ArrowRight');
			await update();
			expect(text(tabbable())).toBe('14');
		});

		it('reads the direction of an ancestor when no dir is given', async () => {
			document.documentElement.dir = 'rtl';
			try {
				const { update } = await renderCalendar();
				press(tabbable(), 'ArrowRight');
				await update();
				expect(text(tabbable())).toBe('14');
			} finally {
				document.documentElement.removeAttribute('dir');
			}
		});

		it('moves a year with Shift+PageUp and Shift+PageDown', async () => {
			const { host, update } = await renderCalendar();
			press(tabbable(), 'PageDown', { shiftKey: true });
			await update();
			expect(ymd(host.focusChanges.at(-1))).toBe('2026-8-15');
			press(tabbable(), 'PageUp', { shiftKey: true });
			await update();
			expect(ymd(host.focusChanges.at(-1))).toBe('2025-8-15');
		});

		it('selects the focused day with Enter and with Space, and reports the keyboard as the reason', async () => {
			const { host, update } = await renderCalendar();
			const enter = press(tabbable(), 'Enter');
			await update();
			expect(ymd(host.changes.at(-1) as Date)).toBe('2025-8-15');
			expect(enter.defaultPrevented).toBe(true);
			expect(host.details.at(-1)?.reason).toBe('keyboard');
			press(dayButton(16), ' ');
			await update();
			expect(ymd(host.changes.at(-1) as Date)).toBe('2025-8-16');
		});
	});

	describe('min/max disabling', () => {
		it('should disable days before the min date [ngdp-58]', async () => {
			await renderCalendar((h) => h.min.set(at(2025, 8, 10)));
			expect(cellOf(dayButton(5))).toHaveAttribute('aria-disabled', 'true');
			expect(cellOf(dayButton(5))).toHaveAttribute('data-disabled', '');
			expect(cellOf(dayButton(10))).toHaveAttribute('aria-disabled', 'false');
		});

		it('should disable days after the max date [ngdp-59]', async () => {
			await renderCalendar((h) => h.max.set(at(2025, 8, 20)));
			expect(cellOf(dayButton(25))).toHaveAttribute('aria-disabled', 'true');
			expect(cellOf(dayButton(20))).toHaveAttribute('aria-disabled', 'false');
		});

		it('should not select a day disabled by min [ngdp-60]', async () => {
			const { host } = await renderCalendar((h) => h.min.set(at(2025, 8, 10)));
			dayButton(5).click();
			dayButton(5).dispatchEvent(new MouseEvent('click', { bubbles: true }));
			expect(host.changes).toEqual([]);
		});

		it('should disable days rejected by the dateDisabled predicate [ngdp-61]', async () => {
			const { host } = await renderCalendar((h) => h.dateDisabled.set((date) => date.getDate() === 12));
			expect(cellOf(dayButton(12))).toHaveAttribute('aria-disabled', 'true');
			dayButton(12).click();
			dayButton(12).dispatchEvent(new MouseEvent('click', { bubbles: true }));
			expect(host.changes).toEqual([]);
		});
	});

	describe('a search that ends at a bound', () => {
		it('should stop searching at max instead of looping forever when every remaining day is disabled [ngdp-62]', async () => {
			const { host, update } = await renderCalendar((h) => {
				h.defaultFocusedDate.set(at(2025, 8, 18));
				h.max.set(at(2025, 8, 20));
				h.dateDisabled.set((date) => date.getDate() >= 19);
			});
			const day = tabbable();
			day?.focus();
			expect(press(day, 'ArrowRight').defaultPrevented).toBe(true);
			await update();
			expect(text(tabbable())).toBe('18');
			expect(document.activeElement).toBe(dayButton(18));
			expect(host.focusChanges).toEqual([]);
		});

		it('should stop searching at min instead of looping forever when every remaining day is disabled [ngdp-63]', async () => {
			const { host, update } = await renderCalendar((h) => {
				h.min.set(at(2025, 8, 12));
				h.dateDisabled.set((date) => date.getDate() <= 14);
			});
			const day = tabbable();
			day?.focus();
			expect(press(day, 'ArrowLeft').defaultPrevented).toBe(true);
			await update();
			expect(text(tabbable())).toBe('15');
			expect(document.activeElement).toBe(dayButton(15));
			expect(host.focusChanges).toEqual([]);
		});
	});

	describe('read only', () => {
		it('moves focus but does not change the value', async () => {
			const { host, update } = await renderCalendar((h) => h.readOnly.set(true));
			dayButton(20).click();
			press(dayButton(20), 'Enter');
			await update();
			expect(host.changes).toEqual([]);
			expect(text(tabbable())).toBe('20');
		});
	});
});
