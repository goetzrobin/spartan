import { at, type BrnTestCalendar, dayButton, days, renderCalendar, text, ymd } from './brn-calendar-host.test';
import type { BrnCalendarRange } from './model/brn-calendar-range';
import type { BrnCalendarValue } from './model/brn-calendar-selection';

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

	it('add a date to an incomplete range with same start date and min > 0 [rdp-301]', async () => {
		const { host } = await openRange(at(2022, 1, 1), (h) => h.minSelected.set(1));
		dayButton(1).click();
		expect(host.changes).toHaveLength(1);
		expect(rangeOf(host.changes.at(-1))).toEqual(['none', 'none']);
	});

	it('add a date to an incomplete range with same start date and min > 0 and required [rdp-302]', async () => {
		const { host, update } = await openRange(at(2022, 1, 1), (h) => {
			h.minSelected.set(1);
			h.required.set(true);
		});
		dayButton(1).click();
		await update();
		expect(host.changes).toEqual([]);
		expect(dayButton(1)).toHaveAttribute('data-range-start');
		expect(dayButton(1)).not.toHaveAttribute('data-range-end');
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

	it('add a date to a complete range with same start and end date [rdp-306]', async () => {
		const { host } = await renderCalendar((h) => {
			h.mode.set('range');
			h.defaultFocusedDate.set(at(2022, 1, 1));
			h.defaultValue.set({ start: at(2022, 1, 1), end: at(2022, 1, 1) });
		});
		dayButton(1).click();
		expect(host.changes).toHaveLength(1);
		expect(rangeOf(host.changes.at(-1))).toEqual(['none', 'none']);
	});

	it('add a date with min > 0 [rdp-312]', async () => {
		const { host } = await renderCalendar((h) => {
			h.mode.set('range');
			h.defaultFocusedDate.set(at(2022, 1, 1));
			h.minSelected.set(1);
		});
		dayButton(1).click();
		expect(host.changes).toHaveLength(1);
		expect(rangeOf(host.changes.at(-1))).toEqual(['2022-1-1', 'none']);
	});

	it('when exceeding max, set the start of the range [rdp-315]', async () => {
		const { host } = await renderCalendar((h) => {
			h.mode.set('range');
			h.defaultFocusedDate.set(at(2022, 1, 1));
			h.defaultValue.set({ start: at(2022, 1, 1), end: at(2022, 1, 2) });
			h.maxSelected.set(2);
		});
		dayButton(4).click();
		expect(host.changes).toHaveLength(1);
		expect(rangeOf(host.changes.at(-1))).toEqual(['2022-1-4', 'none']);
	});

	it('when below min, set the start of the range [rdp-316]', async () => {
		const { host } = await renderCalendar((h) => {
			h.mode.set('range');
			h.defaultFocusedDate.set(at(2021, 12, 20));
			h.defaultValue.set({ start: at(2021, 12, 20), end: at(2022, 1, 2) });
			h.minSelected.set(5);
		});
		dayButton(21).click();
		expect(host.changes).toHaveLength(1);
		expect(rangeOf(host.changes.at(-1))).toEqual(['2021-12-21', 'none']);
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
