import { at, type BrnTestCalendar, dayButton, renderCalendar, ymd } from './brn-calendar-host.test';
import type { BrnCalendarRange, BrnCalendarValue } from './model/brn-calendar-selection';

function rangeOf(value: BrnCalendarValue<Date> | undefined): [string, string] {
	const range = value as BrnCalendarRange<Date> | undefined;
	return [ymd(range?.start ?? undefined), ymd(range?.end ?? undefined)];
}

function listOf(value: BrnCalendarValue<Date> | undefined): string[] {
	return Array.isArray(value) ? value.map((date: Date) => ymd(date)) : ['not a list'];
}

function july(range: BrnCalendarRange<Date> | null, more: (host: BrnTestCalendar) => void = () => undefined) {
	return renderCalendar((h) => {
		h.mode.set('range');
		h.defaultFocusedDate.set(at(2023, 7, 1));
		h.defaultValue.set(range);
		more(h);
	});
}

describe('BrnCalendarRoot in multiple mode (react-day-picker useMulti)', () => {
	it('uses the internally selected value when onSelect is not provided [rdp-213]', async () => {
		const { host, update } = await renderCalendar((h) => {
			h.mode.set('multiple');
			h.defaultFocusedDate.set(at(2023, 10, 1));
			h.defaultValue.set([at(2023, 10, 1), at(2023, 10, 2)]);
		});
		dayButton(3).click();
		await update();
		expect(listOf(host.changes.at(-1))).toEqual(['2023-10-1', '2023-10-2', '2023-10-3']);
		for (const day of [1, 2, 3]) expect(dayButton(day)).toHaveAttribute('data-selected');
		expect(dayButton(4)).not.toHaveAttribute('data-selected');
	});
});

describe('BrnCalendarRoot in range mode (react-day-picker useRange)', () => {
	it('initialize with initiallySelected date range [rdp-214]', async () => {
		const { host } = await july({ start: at(2023, 7, 1), end: at(2023, 7, 5) });
		expect(host.changes).toEqual([]);
		expect(dayButton(1)).toHaveAttribute('data-range-start');
		expect(dayButton(5)).toHaveAttribute('data-range-end');
		for (const day of [2, 3, 4]) expect(dayButton(day)).toHaveAttribute('data-range-middle');
		expect(dayButton(6)).not.toHaveAttribute('data-range-middle');
		expect(dayButton(6)).not.toHaveAttribute('data-selected');
	});

	describe('resetOnSelect', () => {
		it('sets only from when selected is undefined [rdp-219]', async () => {
			const { host } = await july(null);
			dayButton(15).click();
			expect(host.changes).toHaveLength(1);
			expect(rangeOf(host.changes.at(-1))).toEqual(['2023-7-15', 'none']);
		});

		it('reset range when full range is selected [rdp-220]', async () => {
			const { host } = await july({ start: at(2023, 7, 1), end: at(2023, 7, 5) });
			dayButton(15).click();
			expect(host.changes).toHaveLength(1);
			expect(rangeOf(host.changes.at(-1))).toEqual(['2023-7-15', 'none']);
		});

		it('resets to an open range when required is true [rdp-222]', async () => {
			const { host } = await july({ start: at(2023, 7, 15), end: at(2023, 7, 15) }, (h) => h.required.set(true));
			dayButton(15).click();
			expect(host.changes).toHaveLength(1);
			expect(rangeOf(host.changes.at(-1))).toEqual(['2023-7-15', 'none']);
		});
	});
});
