import { describe, expect, it } from 'vitest';
import { at, dayButton, one, press, renderCalendar, tabbable, text, ymd } from './brn-calendar-host.test';

describe('BrnCalendarDay (keys that arrive before the frame that moves focus)', () => {
	it('moves two days when two arrow keys reach the same day button before a render', async () => {
		const { update } = await renderCalendar();
		const first = dayButton(15);
		first.focus();
		await update();
		press(first, 'ArrowRight');
		press(first, 'ArrowRight');
		await update();
		expect(text(tabbable())).toBe('17');
		expect(document.activeElement).toBe(dayButton(17));
	});

	it('announces each day once when two arrow keys reach the same day button before a render', async () => {
		const { host, update } = await renderCalendar();
		const first = dayButton(15);
		first.focus();
		await update();
		host.focusChanges.length = 0;
		press(first, 'ArrowRight');
		press(first, 'ArrowRight');
		await update();
		expect(host.focusChanges.map(ymd)).toEqual([ymd(at(2025, 8, 16)), ymd(at(2025, 8, 17))]);
		expect(host.monthChanges).toEqual([]);
	});

	it('announces each day and each month once when two page down keys reach the same day button before a render', async () => {
		const { host, update } = await renderCalendar();
		const first = dayButton(15);
		first.focus();
		await update();
		host.focusChanges.length = 0;
		press(first, 'PageDown');
		press(first, 'PageDown');
		await update();
		expect(host.focusChanges.map(ymd)).toEqual([ymd(at(2025, 9, 15)), ymd(at(2025, 10, 15))]);
		expect(host.monthChanges.map(ymd)).toEqual([ymd(at(2025, 9, 1)), ymd(at(2025, 10, 1))]);
		expect(document.activeElement).toBe(dayButton(15));
		expect(text(one('[brnCalendarLabel]'))).toBe('October 2025');
	});

	it('moves a week and a day when an arrow down and an arrow left reach the same day button', async () => {
		const { update } = await renderCalendar();
		const first = dayButton(15);
		first.focus();
		await update();
		press(first, 'ArrowDown');
		press(first, 'ArrowLeft');
		await update();
		expect(document.activeElement).toBe(dayButton(21));
	});

	it('selects the day the keyboard moved to when Enter follows an arrow key before a render', async () => {
		const { host, update } = await renderCalendar();
		const first = dayButton(15);
		first.focus();
		await update();
		press(first, 'ArrowRight');
		press(first, 'Enter');
		await update();
		expect(host.changes.map((value) => ymd(value as Date))).toEqual([ymd(at(2025, 8, 16))]);
		expect(dayButton(16)).toHaveAttribute('data-selected');
		expect(dayButton(15)).not.toHaveAttribute('data-selected');
	});
});
