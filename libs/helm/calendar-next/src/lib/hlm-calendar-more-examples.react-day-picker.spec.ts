import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import type { BrnCalendarRange, BrnCalendarValue } from '@spartan-ng/brain/calendar-next';
import type { BrnFormControlChangeDetails } from '@spartan-ng/brain/form-control-next';
import { fireEvent, render, screen } from '@testing-library/angular';
import { HlmCalendarImports } from '../index';

type Value = BrnCalendarValue<Date>;

const imports = [...HlmCalendarImports];
const LABEL = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
const MONDAY = 1;

const dateButton = (date: Date): HTMLButtonElement =>
	screen.getByRole<HTMLButtonElement>('button', { name: new RegExp(`^(Today, )?${LABEL.format(date)}(, selected)?$`) });

function gridcell(date: Date): HTMLElement {
	const cell = dateButton(date).closest<HTMLElement>('[role="gridcell"]');
	if (cell === null) throw new Error('the day button is not inside a grid cell');
	return cell;
}

async function click(date: Date, init: MouseEventInit = {}): Promise<void> {
	fireEvent.click(dateButton(date), init);
	await Promise.resolve();
}

const addDays = (date: Date, days: number): Date =>
	new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
const sameDay = (a: Date, b: Date): boolean => a.toDateString() === b.toDateString();

function rangeOf(value: Value): BrnCalendarRange<Date> | null {
	return value !== null && !(value instanceof Date) && 'start' in value ? value : null;
}

@Component({
	selector: 'hlm-test-range-shift-key',
	imports: [HlmCalendarImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-calendar
			mode="range"
			[today]="today"
			(valueChange)="range.set($event)"
			(valueChangeDetails)="_proposed($event)"
		/>
	`,
})
class HlmTestRangeShiftKey {
	public readonly today = new Date(2021, 10, 25);
	public readonly range = signal<Value>(null);

	protected _proposed(details: BrnFormControlChangeDetails<Value>): void {
		const from = rangeOf(this.range())?.start ?? null;
		const next = rangeOf(details.value);
		const onlyFrom =
			from !== null &&
			next !== null &&
			next.start !== null &&
			sameDay(next.start, from) &&
			(next.end === null || sameDay(next.end, from));
		const shiftKey = details.event instanceof MouseEvent && details.event.shiftKey;
		if (from !== null && !onlyFrom && !shiftKey) details.cancel();
	}
}

describe('HlmCalendar (react-day-picker RangeMinMax)', () => {
	const firstDay = new Date(2022, 8, 13);
	const picked = async (...days: Date[]): Promise<void> => {
		await render(`<hlm-calendar mode="range" [minSelected]="1" [maxSelected]="6" [today]="today" />`, {
			imports,
			componentProperties: { today: new Date(2022, 8, 12) },
		});
		for (const day of days) await click(day);
	};

	it('should be selected [rdp-608]', async () => {
		await picked(firstDay);
		await vi.waitFor(() => expect(gridcell(firstDay)).toHaveAttribute('aria-selected', 'true'));
	});

	it('a range should be selected [rdp-609]', async () => {
		await picked(firstDay, addDays(firstDay, 4));
		await vi.waitFor(() => expect(gridcell(addDays(firstDay, 3))).toHaveAttribute('aria-selected', 'true'));
		expect(gridcell(firstDay)).toHaveAttribute('aria-selected', 'true');
		expect(gridcell(addDays(firstDay, 1))).toHaveAttribute('aria-selected', 'true');
		expect(gridcell(addDays(firstDay, 2))).toHaveAttribute('aria-selected', 'true');
	});

	it('starts again from a day more than maxSelected nights away', async () => {
		const far = addDays(firstDay, 7);
		await picked(firstDay, far);
		await vi.waitFor(() => expect(gridcell(far)).toHaveAttribute('aria-selected', 'true'));
		expect(gridcell(firstDay)).toHaveAttribute('aria-selected', 'false');
		expect(gridcell(addDays(firstDay, 3))).toHaveAttribute('aria-selected', 'false');
	});
});

describe('HlmCalendar (react-day-picker RangeShiftKey)', () => {
	const day1 = new Date(2021, 10, 11);
	const day2 = new Date(2021, 10, 13);
	const clicked = async (init: MouseEventInit | null): Promise<void> => {
		await render(HlmTestRangeShiftKey);
		await click(day1);
		await vi.waitFor(() => expect(gridcell(day1)).toHaveAttribute('aria-selected', 'true'));
		if (init !== null) await click(day2, init);
	};

	it('the 11th day should have aria-selected true [rdp-620]', async () => {
		await clicked(null);
		expect(gridcell(day1)).toHaveAttribute('aria-selected', 'true');
	});

	it('the 11th day should still have aria-selected true [rdp-621]', async () => {
		await clicked({});
		await Promise.resolve();
		expect(gridcell(day1)).toHaveAttribute('aria-selected', 'true');
	});

	it('the 13th day not should not have aria-selected [rdp-622]', async () => {
		await clicked({});
		await Promise.resolve();
		expect(gridcell(day2)).toHaveAttribute('aria-selected', 'false');
		expect(gridcell(day2)).not.toHaveAttribute('data-range-end');
	});

	it('the 13th day should have aria-selected true [rdp-623]', async () => {
		await clicked({ shiftKey: true });
		await vi.waitFor(() => expect(gridcell(day2)).toHaveAttribute('aria-selected', 'true'));
		expect(gridcell(day2)).toHaveAttribute('data-range-end', '');
	});
});

describe('HlmCalendar (react-day-picker TestCase2511)', () => {
	it('first weekday is Monday [rdp-653]', async () => {
		await render(`<hlm-calendar mode="single" [weekStartsOn]="first" />`, {
			imports,
			componentProperties: { first: MONDAY },
		});
		expect(screen.getAllByRole('columnheader')[0]).toHaveAttribute('abbr', 'Monday');
	});
});

describe('HlmCalendar (react-day-picker DayPicker callbacks)', () => {
	it('calls selection and day event callbacks with Date instances [rdp-20]', async () => {
		const selectedDate = new Date(2024, 0, 15);
		const values: Value[] = [];
		const details: BrnFormControlChangeDetails<Value>[] = [];
		await render(
			`<hlm-calendar
				mode="single"
				[defaultFocusedDate]="selectedDate"
				(valueChange)="values.push($event)"
				(valueChangeDetails)="details.push($event)"
			/>`,
			{ imports, componentProperties: { selectedDate, values, details } },
		);
		await click(selectedDate);
		await vi.waitFor(() => expect(values).toHaveLength(1));
		expect(values[0]).toBeInstanceOf(Date);
		expect(values[0]).toEqual(selectedDate);
		expect(details[0]?.value).toBeInstanceOf(Date);
		expect(details[0]?.event).toBeInstanceOf(MouseEvent);
		expect(details[0]?.event.target).toBe(dateButton(selectedDate));
	});
});
