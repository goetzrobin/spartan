import {
	at,
	cellOf,
	dayButton,
	grid,
	grids,
	label,
	labels,
	next,
	press,
	previous,
	renderCalendar,
	tabbable,
	text,
} from './brn-calendar-host.test';

const june = () =>
	renderCalendar((h) => {
		h.defaultFocusedDate.set(undefined);
		h.defaultValue.set(at(2024, 6, 1));
	});

const shown = (): string[] => labels().map(text);

describe('BrnCalendarRoot (1.x calendar story tests)', () => {
	it('should select the date [old-cal-51]', async () => {
		await june();
		expect(cellOf(dayButton(1))).toHaveAttribute('aria-selected', 'true');
		expect(dayButton(1)).toHaveAttribute('data-selected', '');
	});

	it('should select a date when clicked [old-cal-52]', async () => {
		const { update } = await june();
		dayButton(5).click();
		await update();
		expect(cellOf(dayButton(5))).toHaveAttribute('aria-selected', 'true');
	});

	it('should select the date when the enter key is pressed [old-cal-53]', async () => {
		const { update } = await june();
		dayButton(5).focus();
		press(dayButton(5), 'Enter');
		await update();
		expect(cellOf(dayButton(5))).toHaveAttribute('aria-selected', 'true');
	});

	it('should allow keyboard navigation on arrow right [old-cal-54]', async () => {
		const { update } = await june();
		dayButton(1).focus();
		press(dayButton(1), 'ArrowRight');
		await update();
		expect(document.activeElement).toBe(dayButton(2));
	});

	it('should allow keyboard navigation on arrow left [old-cal-55]', async () => {
		const { update } = await june();
		dayButton(1).focus();
		press(dayButton(1), 'ArrowLeft');
		await update();
		expect(document.activeElement).toBe(dayButton(31));
	});

	it('should allow keyboard navigation on arrow up [old-cal-56]', async () => {
		const { update } = await june();
		dayButton(1).focus();
		press(dayButton(1), 'ArrowUp');
		await update();
		expect(document.activeElement).toBe(dayButton(25));
	});

	it('should allow keyboard navigation on arrow down [old-cal-57]', async () => {
		const { update } = await june();
		dayButton(1).focus();
		press(dayButton(1), 'ArrowDown');
		await update();
		expect(document.activeElement).toBe(dayButton(8));
	});

	it('should allow keyboard navigation on home and end [old-cal-58]', async () => {
		const { host, update } = await june();
		host.homeEndScope.set('month');
		await update();
		dayButton(1).focus();
		press(dayButton(1), 'End');
		await update();
		expect(document.activeElement).toBe(dayButton(30));
		dayButton(1).focus();
		press(dayButton(1), 'Home');
		await update();
		expect(document.activeElement).toBe(dayButton(1));
	});

	it('should select focus the selected date [old-cal-59]', async () => {
		await june();
		expect(text(label())).toBe('June 2024');
		expect(text(tabbable())).toBe('1');
	});

	it('should navigate to the previous month [old-cal-60]', async () => {
		const { update } = await june();
		previous().click();
		await update();
		expect(text(label())).toBe('May 2024');
	});

	it('should navigate to the next month [old-cal-61]', async () => {
		const { update } = await june();
		next().click();
		await update();
		expect(text(label())).toBe('July 2024');
	});
});

describe('BrnCalendarRoot (1.x BrnCalendarRange numberOfMonths)', () => {
	const months = (focus: Date, numberOfMonths = 2) =>
		renderCalendar((h) => {
			h.defaultFocusedDate.set(focus);
			h.numberOfMonths.set(numberOfMonths);
			h.mode.set('range');
		});

	it('renders the given number of consecutive months [old-cal-21]', async () => {
		await months(at(2026, 12, 10), 3);
		expect(shown()).toEqual(['December 2026', 'January 2027', 'February 2027']);
		expect(grids()).toHaveLength(3);
	});

	it('marks days outside of the month they are rendered in [old-cal-22]', async () => {
		await months(at(2026, 11, 10));
		expect(grid(0).querySelector('button[data-outside]')).not.toBeNull();
		expect(grid(0).querySelectorAll('button[data-brn-calendar-day]:not([data-outside])')).toHaveLength(30);
		expect(grid(1).querySelectorAll('button[data-brn-calendar-day]:not([data-outside])')).toHaveLength(31);
	});

	it('only makes the focused day focusable within its own month [old-cal-23]', async () => {
		const { update } = await months(at(2026, 11, 10));
		dayButton(1, grid(1)).focus();
		await update();
		const focusable = Array.from(document.querySelectorAll('[data-brn-calendar-day][tabindex="0"]'));
		expect(focusable).toHaveLength(1);
		expect(focusable[0]?.closest('[brnCalendarGrid]')).toBe(grid(1));
	});

	it('moves keyboard focus to the day in its own month, not to its copy outside the month before', async () => {
		const { update } = await months(at(2026, 11, 30));
		dayButton(30, grid(0)).focus();
		press(dayButton(30, grid(0)), 'ArrowRight');
		await update();
		expect(document.activeElement).toBe(dayButton(1, grid(1)));
		expect(grid(0).contains(document.activeElement)).toBe(false);
	});

	it('labels each grid by the header of its month [old-cal-24]', async () => {
		await months(at(2026, 11, 10));
		expect(grids().map((table) => table.getAttribute('aria-labelledby'))).toEqual(labels().map((entry) => entry.id));
		expect(new Set(labels().map((entry) => entry.id)).size).toBe(2);
	});

	it('does not shift the displayed months when focus moves within them [old-cal-25]', async () => {
		const { update } = await months(at(2026, 11, 10));
		dayButton(3, grid(1)).focus();
		await update();
		expect(shown()).toEqual(['November 2026', 'December 2026']);
	});

	it('shifts the displayed months when focus leaves them [old-cal-26]', async () => {
		const { update } = await months(at(2026, 11, 10));
		for (let pressed = 0; pressed < 2; pressed++) {
			press(tabbable(), 'PageDown');
			await update();
		}
		expect(shown()).toEqual(['December 2026', 'January 2027']);
		for (let pressed = 0; pressed < 3; pressed++) {
			press(tabbable(), 'PageUp');
			await update();
		}
		expect(shown()).toEqual(['October 2026', 'November 2026']);
	});

	it('navigates one month at a time with the previous and next buttons [old-cal-27]', async () => {
		const { update } = await months(at(2026, 11, 10));
		next().click();
		await update();
		expect(shown()).toEqual(['December 2026', 'January 2027']);
		previous().click();
		await update();
		expect(shown()).toEqual(['November 2026', 'December 2026']);
	});
});
