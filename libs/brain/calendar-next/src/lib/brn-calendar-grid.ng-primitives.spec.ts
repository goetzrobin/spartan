import { at, dayButton, days, grid, label, next, previous, renderCalendar, text, ymd } from './brn-calendar-host.test';

function rows(): string[][] {
	return Array.from(grid().querySelectorAll('tbody tr')).map((row) =>
		Array.from(row.querySelectorAll('[data-brn-calendar-day]')).map((button) => text(button)),
	);
}

function offsets(): [number, number] {
	const all = rows();
	return [(all[0] ?? []).indexOf('1'), 6 - (all.at(-1) ?? []).indexOf('31')];
}

describe('BrnCalendarGrid (ng-primitives reusable DatePicker)', () => {
	it('should render the formatted month/year label for the focused date [ngdp-1]', async () => {
		await renderCalendar();
		expect(text(label())).toBe('August 2025');
	});

	it('should render a weekday header row [ngdp-2]', async () => {
		await renderCalendar();
		const headers = Array.from(grid().querySelectorAll('thead th'));
		expect(headers).toHaveLength(7);
		expect(headers.map((header) => header.getAttribute('abbr'))).toEqual([
			'Sunday',
			'Monday',
			'Tuesday',
			'Wednesday',
			'Thursday',
			'Friday',
			'Saturday',
		]);
		for (const header of headers) expect(header).toHaveAttribute('scope', 'col');
	});

	it('should update the label when navigating to the next month [ngdp-3]', async () => {
		const { update } = await renderCalendar();
		next().click();
		await update();
		expect(text(label())).toBe('September 2025');
	});

	it('should update the label when navigating to the previous month [ngdp-4]', async () => {
		const { update } = await renderCalendar();
		previous().click();
		await update();
		expect(text(label())).toBe('July 2025');
	});

	it('should emit dateChange and mark the day selected when a day is clicked [ngdp-5]', async () => {
		const { host, update } = await renderCalendar();
		dayButton(20).click();
		await update();
		expect(ymd(host.changes.at(-1) as Date)).toBe('2025-8-20');
		expect(dayButton(20)).toHaveAttribute('data-selected', '');
	});

	it('should mark days outside the focused month with data-outside-month [ngdp-6]', async () => {
		await renderCalendar();
		const outside = days().filter((button) => button.hasAttribute('data-outside'));
		expect(outside.map(text)).toEqual(['27', '28', '29', '30', '31', '1', '2', '3', '4', '5', '6']);
	});

	it('should mark today with data-today [ngdp-7]', async () => {
		await renderCalendar((h) => h.today.set(at(2025, 8, 9)));
		const marked = days().filter((button) => button.hasAttribute('data-today'));
		expect(marked.map(text)).toEqual(['9']);
	});

	it('should not emit dateChange when the picker is disabled [ngdp-8]', async () => {
		const { host } = await renderCalendar((h) => h.disabled.set(true));
		dayButton(20).click();
		dayButton(20).dispatchEvent(new MouseEvent('click', { bubbles: true }));
		expect(host.changes).toEqual([]);
		expect(dayButton(20)).not.toHaveAttribute('data-selected');
	});
});

describe('BrnCalendarGrid (ng-primitives NgpDatePickerRowRender)', () => {
	it('should calculate the first day of the week offset [ngdp-72]', async () => {
		const { host, update } = await renderCalendar();
		expect(offsets()).toEqual([5, 6]);
		const expected: [number, number][] = [
			[4, 0],
			[3, 1],
			[2, 2],
			[1, 3],
			[0, 4],
			[6, 5],
		];
		for (const [index, offset] of expected.entries()) {
			host.weekStartsOn.set(index + 1);
			await update();
			expect(offsets()).toEqual(offset);
		}
	});

	it('should calculate the days and first week [ngdp-73]', async () => {
		await renderCalendar();
		expect(rows()[0]).toEqual(['27', '28', '29', '30', '31', '1', '2']);
	});

	it('should calculate the days and last week [ngdp-74]', async () => {
		await renderCalendar();
		expect(rows().at(-1)).toEqual(['31', '1', '2', '3', '4', '5', '6']);
	});

	it('should calculate the first week with the first day of the week offset [ngdp-75]', async () => {
		await renderCalendar((h) => h.weekStartsOn.set(1));
		expect(rows()[0]).toEqual(['28', '29', '30', '31', '1', '2', '3']);
	});

	it('should calculate the last week with the first day of the week offset [ngdp-76]', async () => {
		await renderCalendar((h) => h.weekStartsOn.set(1));
		expect(rows().at(-1)).toEqual(['25', '26', '27', '28', '29', '30', '31']);
	});

	it('should re-render rows in the DOM when firstDayOfWeek changes within the same month [ngdp-77]', async () => {
		const { host, update } = await renderCalendar();
		expect(rows()).toHaveLength(6);
		host.weekStartsOn.set(1);
		await update();
		expect(rows()).toHaveLength(5);
	});
});
