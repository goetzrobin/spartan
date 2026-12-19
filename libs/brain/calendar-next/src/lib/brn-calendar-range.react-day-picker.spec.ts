import { at, type BrnTestCalendar, dayButton, days, renderCalendar, text, ymd } from './brn-calendar-host.test';
import type { BrnCalendarRange, BrnCalendarValue } from './model/brn-calendar-selection';

function openRange(start: Date, more: (host: BrnTestCalendar) => void = () => undefined) {
	return renderCalendar((h) => {
		h.mode.set('range');
		h.defaultFocusedDate.set(at(2022, 1, 1));
		h.defaultValue.set({ start, end: null });
		more(h);
	});
}

function rangeOf(value: BrnCalendarValue<Date> | undefined): [string, string] {
	const range = value as BrnCalendarRange<Date> | undefined;
	return [ymd(range?.start ?? undefined), ymd(range?.end ?? undefined)];
}

const outsideDay = (day: number): HTMLButtonElement => {
	const found = days().find((button) => text(button) === String(day) && button.hasAttribute('data-outside'));
	if (found === undefined) throw new Error(`no outside day ${day}`);
	return found;
};

describe('BrnCalendarRoot in range mode (react-day-picker addToRange)', () => {
	it('add a date to an incomplete range with same start date and min = 0 [rdp-300]', async () => {
		const { host } = await openRange(at(2022, 1, 1));
		dayButton(1).click();
		expect(host.changes).toHaveLength(1);
		expect(rangeOf(host.changes.at(-1))).toEqual(['2022-1-1', '2022-1-1']);
	});

	it('add a date to an incomplete range with earlier date [rdp-303]', async () => {
		const { host } = await openRange(at(2022, 1, 1));
		outsideDay(31).click();
		expect(host.changes).toHaveLength(1);
		expect(rangeOf(host.changes.at(-1))).toEqual(['2021-12-31', '2022-1-1']);
	});

	it('add a date to an incomplete range with later date [rdp-304]', async () => {
		const { host } = await openRange(at(2022, 1, 1));
		dayButton(2).click();
		expect(host.changes).toHaveLength(1);
		expect(rangeOf(host.changes.at(-1))).toEqual(['2022-1-1', '2022-1-2']);
	});

	it('add a date with min > 0 [rdp-312]', async () => {
		const { host } = await renderCalendar((h) => {
			h.mode.set('range');
			h.defaultFocusedDate.set(at(2022, 1, 1));
		});
		dayButton(1).click();
		expect(host.changes).toHaveLength(1);
		expect(rangeOf(host.changes.at(-1))).toEqual(['2022-1-1', 'none']);
	});

	it('keeps the Date instance of the start when a later day completes the range', async () => {
		const from = at(2022, 1, 1);
		const { host } = await openRange(from);
		dayButton(2).click();
		const range = host.changes.at(-1) as BrnCalendarRange<Date>;
		expect(range.start).toBe(from);
		expect(range.end).toBeInstanceOf(Date);
	});
});
