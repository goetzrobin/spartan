import { TestBed } from '@angular/core/testing';
import { BrnNativeDateAdapter } from '@spartan-ng/brain/date-time';
import { provideBrnCalendarConfig } from './brn-calendar-config';
import { at, type BrnTestCalendar, dayButton, days, renderCalendar, text, ymd } from './brn-calendar-host.test';
import { type BrnCalendarRange, brnCalendarRangeAfterPress } from './model/brn-calendar-range';
import type { BrnCalendarValue } from './model/brn-calendar-selection';

function extending(
	shown: Date,
	range: BrnCalendarRange<Date> | null,
	more: (host: BrnTestCalendar) => void = () => undefined,
) {
	return renderCalendar((h) => {
		h.mode.set('range');
		h.resetOnSelect.set(false);
		h.defaultFocusedDate.set(shown);
		h.defaultValue.set(range);
		more(h);
	});
}

function rangeOf(value: BrnCalendarValue<Date> | undefined): [string, string] {
	const range = value as BrnCalendarRange<Date> | undefined;
	return [ymd(range?.start ?? undefined), ymd(range?.end ?? undefined)];
}

function onlyChange(host: BrnTestCalendar): [string, string] {
	expect(host.changes).toHaveLength(1);
	return rangeOf(host.changes[0]);
}

const january = at(2022, 1, 1);

const outsideDay = (day: number): HTMLButtonElement => {
	const found = days().find((button) => text(button) === String(day) && button.hasAttribute('data-outside'));
	if (found === undefined) throw new Error(`no outside day ${day}`);
	return found;
};

describe('BrnCalendarRoot in range mode with resetOnSelect false (react-day-picker addToRange)', () => {
	it('add a date to an undefined range [rdp-298]', async () => {
		const { host } = await extending(january, null);
		dayButton(1).click();
		expect(onlyChange(host)).toEqual(['2022-1-1', '2022-1-1']);
	});

	it('add a date to an empty range [rdp-299]', async () => {
		const { host } = await extending(january, { start: null, end: null });
		dayButton(1).click();
		expect(onlyChange(host)).toEqual(['2022-1-1', '2022-1-1']);
	});

	it('preserves Date endpoint instances when completing a range [rdp-305]', () => {
		const dates = new BrnNativeDateAdapter();
		const from = at(2022, 1, 1);
		const date = at(2022, 1, 2);
		const range = brnCalendarRangeAfterPress(
			{ dates, min: null, max: null, navStart: null, navEnd: null, dateDisabled: false, dateHidden: false },
			{ required: false, min: 0, max: null, excludeDisabled: false, resetOnSelect: false },
			{ kind: 'started', start: from },
			date,
		);
		if (range?.kind !== 'complete') throw new Error('the second press did not complete the range');
		expect(range.start).toBe(from);
		expect(range.start).toBeInstanceOf(Date);
		expect(range.end).toBe(date);
		expect(range.end).toBeInstanceOf(Date);
	});

	it('add a date to a complete range with same start date [rdp-307]', async () => {
		const { host } = await extending(january, { start: at(2022, 1, 1), end: at(2022, 1, 2) });
		dayButton(1).click();
		expect(onlyChange(host)).toEqual(['2022-1-1', '2022-1-1']);
	});

	it('add a date to a complete range with same end date [rdp-308]', async () => {
		const { host } = await extending(january, { start: at(2022, 1, 1), end: at(2022, 1, 2) });
		dayButton(2).click();
		expect(onlyChange(host)).toEqual(['2022-1-2', '2022-1-2']);
	});

	it('add a date when inside the range [rdp-309]', async () => {
		const { host } = await extending(january, { start: at(2021, 12, 31), end: at(2022, 1, 2) }, (h) =>
			h.month.set(january),
		);
		dayButton(1).click();
		expect(onlyChange(host)).toEqual(['2021-12-31', '2022-1-1']);
	});

	it('add an earlier date to a complete range [rdp-310]', async () => {
		const { host } = await extending(january, { start: at(2022, 1, 1), end: at(2022, 1, 2) });
		outsideDay(31).click();
		expect(onlyChange(host)).toEqual(['2021-12-31', '2022-1-2']);
	});

	it('add a later date to a complete range [rdp-311]', async () => {
		const { host } = await extending(january, { start: at(2021, 12, 31), end: at(2022, 1, 1) }, (h) =>
			h.month.set(january),
		);
		dayButton(2).click();
		expect(onlyChange(host)).toEqual(['2021-12-31', '2022-1-2']);
	});

	it('add a date with max > 0 [rdp-313]', async () => {
		const { host } = await extending(january, null, (h) => h.maxSelected.set(1));
		dayButton(1).click();
		expect(onlyChange(host)).toEqual(['2022-1-1', '2022-1-1']);
	});

	it('add a date with required set to true [rdp-314]', async () => {
		const { host } = await extending(january, null, (h) => h.required.set(true));
		dayButton(1).click();
		expect(onlyChange(host)).toEqual(['2022-1-1', '2022-1-1']);
	});

	it('sets only the start on an empty range with a minimum', async () => {
		const { host } = await extending(january, null, (h) => h.minSelected.set(1));
		dayButton(1).click();
		expect(onlyChange(host)).toEqual(['2022-1-1', 'none']);
	});

	it('restarts at the pressed day when the extended range would pass the maximum', async () => {
		const { host } = await extending(january, { start: at(2022, 1, 1), end: at(2022, 1, 2) }, (h) =>
			h.maxSelected.set(2),
		);
		dayButton(4).click();
		expect(onlyChange(host)).toEqual(['2022-1-4', 'none']);
	});

	it('restarts at the pressed day when the shrunk range would fall under the minimum', async () => {
		const { host } = await extending(at(2021, 12, 20), { start: at(2021, 12, 20), end: at(2022, 1, 2) }, (h) =>
			h.minSelected.set(5),
		);
		dayButton(21).click();
		expect(onlyChange(host)).toEqual(['2021-12-21', 'none']);
	});

	it('restarts at the pressed day when the extended range would span a disabled day', async () => {
		const { host } = await extending(january, { start: at(2022, 1, 1), end: at(2022, 1, 2) }, (h) => {
			h.excludeDisabled.set(true);
			h.dateDisabled.set(at(2022, 1, 4));
		});
		dayButton(6).click();
		expect(onlyChange(host)).toEqual(['2022-1-6', 'none']);
	});

	it('clears a one-day range, and keeps it when the range is required', async () => {
		const { host, update } = await extending(january, { start: january, end: january }, (h) => h.required.set(true));
		dayButton(1).click();
		await update();
		expect(host.changes).toEqual([]);
		expect(dayButton(1)).toHaveAttribute('data-range-end');
		host.required.set(false);
		await update();
		dayButton(1).click();
		expect(onlyChange(host)).toEqual(['none', 'none']);
	});
});

describe('BrnCalendarRoot in range mode with resetOnSelect false (react-day-picker useRange)', () => {
	it('update the selected range on select [rdp-215]', async () => {
		const { host, update } = await extending(at(2023, 7, 1), { start: at(2023, 7, 1), end: at(2023, 7, 5) });
		dayButton(10).click();
		await update();
		expect(onlyChange(host)).toEqual(['2023-7-1', '2023-7-10']);
		expect(dayButton(1)).toHaveAttribute('data-range-start');
		expect(dayButton(10)).toHaveAttribute('data-range-end');
	});

	it('uses the internally selected value when onSelect is not provided [rdp-224]', async () => {
		const { update } = await extending(at(2023, 10, 1), { start: at(2023, 10, 1), end: at(2023, 10, 5) });
		dayButton(6).click();
		await update();
		expect(dayButton(1)).toHaveAttribute('data-range-start');
		for (const day of [2, 3, 4, 5]) expect(dayButton(day)).toHaveAttribute('data-range-middle');
		expect(dayButton(6)).toHaveAttribute('data-range-end');
		expect(dayButton(7)).not.toHaveAttribute('data-selected');
	});
});

describe('BrnCalendarRoot resetOnSelect', () => {
	const july = { start: at(2023, 7, 1), end: at(2023, 7, 5) };

	it('restarts a complete range by default', async () => {
		const { host } = await extending(at(2023, 7, 1), july, (h) => h.resetOnSelect.set(undefined));
		dayButton(10).click();
		expect(onlyChange(host)).toEqual(['2023-7-10', 'none']);
	});

	it('takes its default from the config, and the input wins', async () => {
		TestBed.configureTestingModule({ providers: [provideBrnCalendarConfig({ resetOnSelect: false })] });
		const { host, update } = await extending(at(2023, 7, 1), july, (h) => h.resetOnSelect.set(undefined));
		dayButton(10).click();
		expect(onlyChange(host)).toEqual(['2023-7-1', '2023-7-10']);
		host.resetOnSelect.set(true);
		await update();
		dayButton(12).click();
		expect(rangeOf(host.changes.at(-1))).toEqual(['2023-7-12', 'none']);
	});
});
