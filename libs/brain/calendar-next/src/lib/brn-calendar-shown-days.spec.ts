import { describe, expect, it } from 'vitest';
import {
	at,
	cellOf,
	dayButton,
	days,
	grid,
	grids,
	label,
	next,
	one,
	press,
	renderCalendar,
	tabbable,
	text,
} from './brn-calendar-host.test';

const sameDay = (a: Date, b: Date): boolean => a.toDateString() === b.toDateString();
const hiddenCells = (): HTMLElement[] =>
	Array.from(document.querySelectorAll<HTMLElement>('[role="gridcell"][data-hidden]'));

describe('BrnCalendarRoot (hidden days)', () => {
	it('marks a day of the dateHidden input as hidden, disables its button and takes it out of the tab order', async () => {
		await renderCalendar((host) => host.dateHidden.set((date) => sameDay(date, at(2025, 8, 15))));
		expect(cellOf(dayButton(15))).toHaveAttribute('data-hidden', '');
		expect(dayButton(15)).toBeDisabled();
		expect(dayButton(15)).toHaveAttribute('tabindex', '-1');
		expect(cellOf(dayButton(14))).not.toHaveAttribute('data-hidden');
		expect(text(tabbable())).toBe('16');
	});

	it('steps over a hidden day with the arrow keys', async () => {
		const { update } = await renderCalendar((host) => host.dateHidden.set((date) => sameDay(date, at(2025, 8, 16))));
		dayButton(15).focus();
		await update();
		press(dayButton(15), 'ArrowRight');
		await update();
		expect(document.activeElement).toBe(dayButton(17));
	});

	it('does not select a hidden day that is pressed', async () => {
		const { host, update } = await renderCalendar((calendar) =>
			calendar.dateHidden.set((date) => sameDay(date, at(2025, 8, 20))),
		);
		dayButton(20).dispatchEvent(new MouseEvent('click', { bubbles: true }));
		await update();
		expect(host.changes).toEqual([]);
	});

	it('hides the outside days when showOutsideDays is false, and shows them by default', async () => {
		const { host, update } = await renderCalendar();
		expect(hiddenCells()).toHaveLength(0);
		host.showOutsideDays.set(false);
		await update();
		const outside = days().filter((button) => button.hasAttribute('data-outside'));
		expect(outside.length).toBeGreaterThan(0);
		expect(hiddenCells()).toHaveLength(outside.length);
		expect(outside.every((button) => button.disabled)).toBe(true);
	});
});

describe('BrnCalendarRoot (startMonth and endMonth)', () => {
	it('hides the days before the start month and after the end month, without disabling the days between', async () => {
		await renderCalendar((host) => {
			host.startMonth.set(at(2025, 8, 20));
			host.endMonth.set(at(2025, 8, 3));
		});
		const outside = days().filter((button) => button.hasAttribute('data-outside'));
		expect(outside.length).toBeGreaterThan(0);
		expect(outside.every((button) => cellOf(button).hasAttribute('data-hidden'))).toBe(true);
		expect(dayButton(1)).toBeEnabled();
		expect(dayButton(31)).toBeEnabled();
		expect(hiddenCells()).toHaveLength(outside.length);
	});

	it('shows no month after the end month and moves the first month back so that it ends there', async () => {
		await renderCalendar((host) => {
			host.numberOfMonths.set(3);
			host.endMonth.set(at(2025, 9, 1));
		});
		expect(grids()).toHaveLength(3);
		expect(text(label(0))).toBe('July 2025');
		expect(text(label(2))).toBe('September 2025');
		expect(next()).toHaveAttribute('aria-disabled', 'true');
	});

	it('shows fewer months when the start month and the end month leave no room for all of them', async () => {
		await renderCalendar((host) => {
			host.numberOfMonths.set(3);
			host.startMonth.set(at(2025, 8, 1));
			host.endMonth.set(at(2025, 9, 1));
		});
		expect(grids()).toHaveLength(2);
		expect(text(label(0))).toBe('August 2025');
	});
});

describe('BrnCalendarRoot (custom modifiers)', () => {
	it('names the modifiers a day matches on its cell and its button', async () => {
		await renderCalendar((host) =>
			host.modifiers.set({
				booked: (date) => date.getDate() === 8 || date.getDate() === 9,
				weekend: (date) => date.getDay() === 0 || date.getDay() === 6,
			}),
		);
		expect(cellOf(dayButton(8))).toHaveAttribute('data-modifiers', 'booked');
		expect(dayButton(9)).toHaveAttribute('data-modifiers', 'booked weekend');
		expect(dayButton(11)).not.toHaveAttribute('data-modifiers');
	});

	it('marks the days of a modifier named selected as selected', async () => {
		await renderCalendar((host) => host.modifiers.set({ selected: (date) => date.getDate() === 12 }));
		expect(cellOf(dayButton(12))).toHaveAttribute('aria-selected', 'true');
		expect(dayButton(12)).toHaveAttribute('data-selected', '');
		expect(cellOf(dayButton(13))).toHaveAttribute('aria-selected', 'false');
	});
});

describe('BrnCalendarRoot (matchers)', () => {
	it('disables the days a list of matchers names: a date, a day of the week and the days after a date', async () => {
		await renderCalendar((host) =>
			host.dateDisabled.set([at(2025, 8, 12), { dayOfWeek: [0, 6] }, { after: at(2025, 8, 27) }]),
		);
		expect(dayButton(12)).toBeDisabled();
		expect(dayButton(16)).toBeDisabled();
		expect(dayButton(28)).toBeDisabled();
		expect(dayButton(13)).toBeEnabled();
		expect(dayButton(27)).toBeEnabled();
	});
});

describe('BrnCalendarRoot (ISO weeks)', () => {
	it('starts every week on Monday, whatever weekStartsOn says', async () => {
		await renderCalendar((host) => {
			host.weekStartsOn.set(6);
			host.isoWeek.set(true);
		});
		expect(one('th', grid())).toHaveAttribute('abbr', 'Monday');
		expect(text(days()[0] ?? null)).toBe('28');
	});
});
