import {
	at,
	type BrnTestCalendar,
	cellOf,
	dayButton,
	grid,
	press,
	renderCalendar,
	tabbable,
	text,
	ymd,
} from './brn-calendar-host.test';
import type { BrnCalendarValue } from './model/brn-calendar-selection';

function multiple(more: (host: BrnTestCalendar) => void = () => undefined) {
	return renderCalendar((h) => {
		h.mode.set('multiple');
		more(h);
	});
}

const listOf = (value: BrnCalendarValue<Date> | undefined): string[] => (value as readonly Date[]).map(ymd);

describe('BrnCalendarRoot in multiple mode', () => {
	it('marks the grid as multiselectable, and the single mode does not', async () => {
		const { host, update } = await multiple();
		expect(grid()).toHaveAttribute('aria-multiselectable', 'true');
		host.mode.set('single');
		await update();
		expect(grid()).not.toHaveAttribute('aria-multiselectable');
	});

	it('adds every pressed day and removes a day that is pressed again', async () => {
		const { host, update } = await multiple();
		dayButton(10).click();
		await update();
		dayButton(12).click();
		await update();
		expect(listOf(host.changes.at(-1))).toEqual(['2025-8-10', '2025-8-12']);
		expect(cellOf(dayButton(10))).toHaveAttribute('aria-selected', 'true');
		expect(dayButton(12)).toHaveAttribute('data-selected', '');
		dayButton(10).click();
		await update();
		expect(listOf(host.changes.at(-1))).toEqual(['2025-8-12']);
		expect(dayButton(10)).not.toHaveAttribute('data-selected');
	});

	it('adds and removes with Enter', async () => {
		const { host, update } = await multiple();
		press(tabbable(), 'Enter');
		await update();
		expect(listOf(host.changes.at(-1))).toEqual(['2025-8-15']);
		press(tabbable(), 'Enter');
		await update();
		expect(listOf(host.changes.at(-1))).toEqual([]);
	});

	it('does not remove below minSelected, and at maxSelected a press on another day leaves only that day', async () => {
		const { host, update } = await multiple((h) => {
			h.defaultValue.set([at(2025, 8, 10)]);
			h.minSelected.set(1);
			h.maxSelected.set(2);
		});
		dayButton(10).click();
		await update();
		expect(host.changes).toEqual([]);
		dayButton(11).click();
		await update();
		dayButton(12).click();
		await update();
		expect(host.changes.map(listOf)).toEqual([['2025-8-10', '2025-8-11'], ['2025-8-12']]);
		expect(dayButton(12)).toHaveAttribute('data-selected', '');
		expect(dayButton(10)).not.toHaveAttribute('data-selected');
		expect(dayButton(11)).not.toHaveAttribute('data-selected');
	});

	it('keeps the last selected day when a selection is required', async () => {
		const { host, update } = await multiple((h) => {
			h.defaultValue.set([at(2025, 8, 10), at(2025, 8, 11)]);
			h.required.set(true);
		});
		dayButton(11).click();
		await update();
		dayButton(10).click();
		await update();
		expect(host.changes.map(listOf)).toEqual([['2025-8-10']]);
		expect(dayButton(10)).toHaveAttribute('data-selected', '');
	});

	it('starts the tab stop on the first selected day', async () => {
		await multiple((h) => {
			h.defaultFocusedDate.set(undefined);
			h.defaultValue.set([at(2025, 8, 12), at(2025, 8, 3)]);
		});
		expect(text(tabbable())).toBe('12');
	});
});

describe('BrnCalendarRoot in single mode', () => {
	it('clears the value when the selected day is pressed again', async () => {
		const { host, update } = await renderCalendar((h) => h.defaultValue.set(at(2025, 8, 10)));
		dayButton(10).click();
		await update();
		expect(host.changes).toEqual([null]);
		expect(dayButton(10)).not.toHaveAttribute('data-selected');
	});

	it('keeps the value when a selection is required', async () => {
		const { host, update } = await renderCalendar((h) => {
			h.defaultValue.set(at(2025, 8, 10));
			h.required.set(true);
		});
		dayButton(10).click();
		await update();
		expect(host.changes).toEqual([]);
		expect(dayButton(10)).toHaveAttribute('data-selected', '');
	});
});
