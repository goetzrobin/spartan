import { BrnNativeDateAdapter } from '@spartan-ng/brain/date-time';
import {
	at,
	type BrnTestCalendar,
	cellOf,
	dayButton,
	days,
	grid,
	renderCalendar,
	text,
	ymd,
} from './brn-calendar-host.test';
import type { BrnCalendarRange } from './model/brn-calendar-range';
import {
	brnCalendarPicking,
	brnCalendarSelect,
	brnCalendarSelectionOf,
	type BrnCalendarValue,
} from './model/brn-calendar-selection';

function rangeCalendar(more: (host: BrnTestCalendar) => void = () => undefined) {
	return renderCalendar((h) => {
		h.mode.set('range');
		h.resetOnSelect.set(true);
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

describe('BrnCalendarRoot in range mode (ng-primitives NgpDateRangePicker)', () => {
	it('should create [ngdp-78]', async () => {
		await rangeCalendar();
		expect(document.querySelector('[brnCalendarRoot]')).toHaveAttribute('data-mode', 'range');
		expect(grid()).toHaveAttribute('aria-multiselectable', 'true');
	});

	describe('when selecting a date', () => {
		it('should select a start date when neither a start date nor an end date is selected [ngdp-79]', async () => {
			const { host } = await rangeCalendar();
			dayButton(1).click();
			expect(rangeOf(host.changes.at(-1))).toEqual(['2025-8-1', 'none']);
		});

		it('should select an end date when a start date is selected and the selected date is after the start date [ngdp-80]', async () => {
			const { host, update } = await rangeCalendar();
			dayButton(1).click();
			await update();
			dayButton(2).click();
			expect(rangeOf(host.changes.at(-1))).toEqual(['2025-8-1', '2025-8-2']);
		});

		it('makes the earlier day the start and keeps the first day as the end when the second press is before the start', async () => {
			const { host, update } = await rangeCalendar();
			dayButton(1).click();
			await update();
			outsideDay(31).click();
			expect(rangeOf(host.changes.at(-1))).toEqual(['2025-7-31', '2025-8-1']);
		});

		it('should select a single date when the selected date is the same as the start date [ngdp-82]', async () => {
			const { host, update } = await rangeCalendar();
			dayButton(1).click();
			await update();
			dayButton(1).click();
			expect(rangeOf(host.changes.at(-1))).toEqual(['2025-8-1', '2025-8-1']);
		});

		it('marks the start, the end and the days between', async () => {
			const { update } = await rangeCalendar();
			dayButton(10).click();
			await update();
			dayButton(13).click();
			await update();
			expect(dayButton(10)).toHaveAttribute('data-range-start', '');
			expect(dayButton(13)).toHaveAttribute('data-range-end', '');
			expect(dayButton(11)).toHaveAttribute('data-range-middle', '');
			expect(dayButton(12)).toHaveAttribute('data-range-middle', '');
			expect(dayButton(11)).not.toHaveAttribute('data-selected');
			expect(cellOf(dayButton(11))).toHaveAttribute('aria-selected', 'true');
			expect(cellOf(dayButton(14))).toHaveAttribute('aria-selected', 'false');
		});
	});

	describe('when preserving time', () => {
		it('should not preserve time when preserveTime=false (default) [ngdp-86]', async () => {
			const { host } = await rangeCalendar((h) =>
				h.defaultValue.set({ start: new Date(2025, 7, 1, 14, 30, 45), end: at(2025, 8, 10) }),
			);
			dayButton(5).click();
			const range = host.changes.at(-1) as BrnCalendarRange<Date>;
			expect(rangeOf(range)).toEqual(['2025-8-5', 'none']);
			expect([range.start?.getHours(), range.start?.getMinutes(), range.start?.getSeconds()]).toEqual([0, 0, 0]);
		});

		const preserving = (start: Date | null, end: Date | null) =>
			rangeCalendar((h) => {
				h.preserveTime.set(true);
				h.defaultValue.set({ start, end });
			});
		const timeOf = (date: Date | null | undefined): (number | undefined)[] => [
			date?.getFullYear(),
			date?.getMonth(),
			date?.getDate(),
			date?.getHours(),
			date?.getMinutes(),
			date?.getSeconds(),
			date?.getMilliseconds(),
		];

		it('should preserve time components from start date when resetting selection with preserveTime=true [ngdp-83]', async () => {
			const { host } = await preserving(new Date(2025, 7, 1, 14, 30, 45, 123), at(2025, 8, 10));
			dayButton(5).click();
			const range = host.changes.at(-1) as BrnCalendarRange<Date>;
			expect(timeOf(range.start)).toEqual([2025, 7, 5, 14, 30, 45, 123]);
			expect(range.end).toBeNull();
		});

		it('should preserve time components when swapping start/end dates with preserveTime=true [ngdp-84]', async () => {
			const initialStart = new Date(2025, 7, 5, 9, 15, 30);
			const { host } = await preserving(initialStart, null);
			dayButton(3).click();
			const range = host.changes.at(-1) as BrnCalendarRange<Date>;
			expect(timeOf(range.start)).toEqual([2025, 7, 3, 9, 15, 30, 0]);
			expect(range.end).toBe(initialStart);
		});

		it('should preserve midnight (00:00:00) time when preserveTime=true [ngdp-85]', async () => {
			const { host } = await preserving(new Date(2025, 7, 1, 0, 0, 0, 0), new Date(2025, 7, 10, 12, 30));
			dayButton(5).click();
			const range = host.changes.at(-1) as BrnCalendarRange<Date>;
			expect(timeOf(range.start)).toEqual([2025, 7, 5, 0, 0, 0, 0]);
			expect(range.end).toBeNull();
			const dates = new BrnNativeDateAdapter();
			const pressed = new Date(2025, 7, 5, 12, 30);
			const limits = {
				dates,
				min: null,
				max: null,
				navStart: null,
				navEnd: null,
				supported: null,
				dateDisabled: false,
				dateHidden: false,
			};
			const afternoon = brnCalendarSelect(
				limits,
				brnCalendarSelectionOf(
					{ mode: 'range', required: false, min: 0, max: null, excludeDisabled: false, resetOnSelect: true },
					{ start: new Date(2025, 7, 1, 0, 0, 0, 0), end: new Date(2025, 7, 10) },
				),
				pressed,
				brnCalendarPicking(dates, true, pressed),
			);
			if (afternoon?.mode !== 'range' || afternoon.value.kind !== 'started')
				throw new Error('no new range was started');
			expect(timeOf(afternoon.value.start)).toEqual([2025, 7, 5, 0, 0, 0, 0]);
		});

		it('should use original date when no existing date to preserve time from [ngdp-87]', async () => {
			const { host } = await preserving(null, null);
			dayButton(1).click();
			const range = host.changes.at(-1) as BrnCalendarRange<Date>;
			expect(range.start).toEqual(at(2025, 8, 1));
			expect(range.end).toBeNull();
		});

		it('should preserve time when setting end date with preserveTime=true [ngdp-88]', async () => {
			const { host } = await preserving(at(2025, 8, 1), new Date(2025, 7, 10, 16, 45, 30));
			dayButton(15).click();
			const range = host.changes.at(-1) as BrnCalendarRange<Date>;
			expect(timeOf(range.start)).toEqual([2025, 7, 15, 0, 0, 0, 0]);
			expect(range.end).toBeNull();
		});
	});

	describe('controlled startDate', () => {
		it('should reflect a controlled startDate binding [ngdp-89]', async () => {
			await rangeCalendar((h) => h.value.set({ start: at(2025, 8, 10), end: null }));
			expect(dayButton(10)).toHaveAttribute('data-range-start', '');
			expect(dayButton(10)).toHaveAttribute('data-selected', '');
		});

		it('keeps a controlled start when the parent does not write the change back', async () => {
			const { host, update } = await rangeCalendar((h) => {
				h.value.set({ start: at(2025, 8, 10), end: null });
				h.roundTrip.set(false);
			});
			dayButton(15).click();
			await update();
			dayButton(20).click();
			await update();
			expect(host.changes.map(rangeOf)).toEqual([
				['2025-8-10', '2025-8-15'],
				['2025-8-10', '2025-8-20'],
			]);
			expect(dayButton(10)).toHaveAttribute('data-range-start', '');
		});
	});

	describe('defaultStartDate (uncontrolled)', () => {
		it('should use the default start date on init [ngdp-91]', async () => {
			await rangeCalendar((h) => h.defaultValue.set({ start: at(2025, 8, 10), end: null }));
			expect(dayButton(10)).toHaveAttribute('data-range-start', '');
		});

		it('should let an internal reset change the start date (uncontrolled) [ngdp-92]', async () => {
			const { host, update } = await rangeCalendar((h) => h.defaultValue.set({ start: at(2025, 8, 10), end: null }));
			dayButton(15).click();
			await update();
			dayButton(20).click();
			await update();
			expect(rangeOf(host.changes.at(-1))).toEqual(['2025-8-20', 'none']);
			expect(dayButton(20)).toHaveAttribute('data-range-start', '');
			expect(dayButton(10)).not.toHaveAttribute('data-range-start');
		});
	});
});
