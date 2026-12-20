import { describe, expect, it } from 'vitest';
import { at, cellOf, dayButton, press, renderCalendar } from './brn-calendar-host.test';

describe('BrnCalendarCell and BrnCalendarDay (marks the model decides)', () => {
	it('marks the cell and the button of the day that holds focus with data-focused, and clears it on blur', async () => {
		const { update } = await renderCalendar();
		expect(cellOf(dayButton(15))).not.toHaveAttribute('data-focused');
		dayButton(15).focus();
		await update();
		expect(cellOf(dayButton(15))).toHaveAttribute('data-focused', '');
		expect(dayButton(15)).toHaveAttribute('data-focused', '');
		expect(document.querySelectorAll('[role="gridcell"][data-focused]')).toHaveLength(1);
		dayButton(15).blur();
		await update();
		expect(document.querySelectorAll('[data-focused]')).toHaveLength(0);
	});

	it('moves data-focused to the day an arrow key moved to', async () => {
		const { update } = await renderCalendar();
		dayButton(15).focus();
		await update();
		press(dayButton(15), 'ArrowRight');
		await update();
		expect(cellOf(dayButton(16))).toHaveAttribute('data-focused', '');
		expect(cellOf(dayButton(15))).not.toHaveAttribute('data-focused');
	});

	it('marks the selected day of the single mode with data-selected-single on the cell and the button', async () => {
		const { update } = await renderCalendar((host) => host.defaultValue.set(at(2025, 8, 20)));
		expect(dayButton(20)).toHaveAttribute('data-selected-single', 'true');
		expect(cellOf(dayButton(20))).toHaveAttribute('data-selected-single', 'true');
		expect(document.querySelectorAll('button[data-selected-single]')).toHaveLength(1);
		dayButton(21).click();
		await update();
		expect(dayButton(21)).toHaveAttribute('data-selected-single', 'true');
		expect(dayButton(20)).not.toHaveAttribute('data-selected-single');
	});

	it('leaves data-selected-single off both ends and the middle of a range', async () => {
		await renderCalendar((host) => {
			host.mode.set('range');
			host.defaultValue.set({ start: at(2025, 8, 10), end: at(2025, 8, 12) });
		});
		expect(dayButton(10)).toHaveAttribute('data-range-start', '');
		expect(dayButton(12)).toHaveAttribute('data-range-end', '');
		expect(document.querySelectorAll('[data-selected-single]')).toHaveLength(0);
	});
});
