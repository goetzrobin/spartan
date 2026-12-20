import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnNativeDateAdapter } from '@spartan-ng/brain/date-time';
import { describe, expect, it } from 'vitest';
import { BrnCalendarImports } from '../index';
import { settle } from './brn-calendar-host.test';
import {
	BRN_CALENDAR_ISO_WEEK_RULES,
	type BrnCalendarFirstWeekContainsDate,
	brnCalendarWeekNumber,
} from './model/brn-calendar-week-number';

@Component({
	selector: 'brn-test-calendar-week-numbers',
	imports: [BrnCalendarImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnCalendarRoot
			[defaultFocusedDate]="start()"
			[weekStartsOn]="weekStartsOn()"
			[firstWeekContainsDate]="firstWeekContainsDate()"
		>
			<table brnCalendarGrid #grid="brnCalendarGrid">
				<thead>
					<tr>
						<th brnCalendarWeekNumberHeader>#</th>
					</tr>
				</thead>
				<tbody>
					@for (week of grid.weeks(); track $index) {
						<tr>
							@if (cell()) {
								<td [brnCalendarWeekNumber]="week" #plain="brnCalendarWeekNumber">{{ plain.weekNumber() }}</td>
							} @else {
								<th [brnCalendarWeekNumber]="week" #number="brnCalendarWeekNumber">{{ number.weekNumber() }}</th>
							}
							@for (day of week; track day.getTime()) {
								<td [brnCalendarCell]="day">
									<button [brnCalendarDay]="day">{{ day.getDate() }}</button>
								</td>
							}
						</tr>
					}
				</tbody>
			</table>
		</div>
	`,
})
class BrnTestCalendarWeekNumbers {
	public readonly start = signal(new Date(2023, 0, 12));
	public readonly cell = signal(false);
	public readonly weekStartsOn = signal<number | undefined>(undefined);
	public readonly firstWeekContainsDate = signal<BrnCalendarFirstWeekContainsDate | undefined>(undefined);
}

const numbers = (): string[] => Array.from(document.querySelectorAll('tbody th'), (cell) => cell.textContent.trim());

describe('BrnCalendarWeekNumber (react-day-picker CalendarWeek)', () => {
	it('should have a weekNumber [rdp-62]', async () => {
		const fixture = TestBed.createComponent(BrnTestCalendarWeekNumbers);
		await settle(fixture);
		expect(numbers()).toEqual(['1', '2', '3', '4', '5']);
	});

	it('names each week number a row header of its row, and the header a column header', async () => {
		const fixture = TestBed.createComponent(BrnTestCalendarWeekNumbers);
		await settle(fixture);
		const cells = Array.from(document.querySelectorAll('tbody th'));
		expect(cells).toHaveLength(5);
		for (const cell of cells) {
			expect(cell).toHaveAttribute('role', 'rowheader');
			expect(cell).toHaveAttribute('scope', 'row');
		}
		expect(document.querySelector('[brnCalendarWeekNumberHeader]')).toHaveAttribute('scope', 'col');
	});

	it('leaves the scope off a week number that is not a table header cell', async () => {
		const fixture = TestBed.createComponent(BrnTestCalendarWeekNumbers);
		fixture.componentInstance.cell.set(true);
		await settle(fixture);
		const cells = Array.from(document.querySelectorAll('tbody td[role="rowheader"]'));
		expect(cells.map((cell) => cell.textContent.trim())).toEqual(['1', '2', '3', '4', '5']);
		for (const cell of cells) expect(cell).not.toHaveAttribute('scope');
	});

	it('numbers the weeks of the ISO year when weeks start on Monday and the first week holds the 4th', async () => {
		const fixture = TestBed.createComponent(BrnTestCalendarWeekNumbers);
		fixture.componentInstance.start.set(new Date(2021, 0, 12));
		fixture.componentInstance.weekStartsOn.set(1);
		fixture.componentInstance.firstWeekContainsDate.set(4);
		await settle(fixture);
		expect(numbers()).toEqual(['53', '1', '2', '3', '4']);
	});
});

describe('brnCalendarWeekNumber', () => {
	const dates = new BrnNativeDateAdapter();
	const sunday = { weekStartsOn: 0, firstWeekContainsDate: 1 } as const;

	it('gives the week of the year that holds the first of January the number 1', () => {
		expect(brnCalendarWeekNumber(dates, new Date(2021, 0, 1), sunday)).toBe(1);
		expect(brnCalendarWeekNumber(dates, new Date(2020, 11, 27), sunday)).toBe(1);
		expect(brnCalendarWeekNumber(dates, new Date(2020, 11, 26), sunday)).toBe(52);
		expect(brnCalendarWeekNumber(dates, new Date(2021, 10, 1), sunday)).toBe(45);
		expect(brnCalendarWeekNumber(dates, new Date(2021, 10, 28), sunday)).toBe(49);
	});

	it('follows the day the week starts on', () => {
		const monday = { weekStartsOn: 1, firstWeekContainsDate: 1 } as const;
		expect(brnCalendarWeekNumber(dates, new Date(2021, 0, 3), sunday)).toBe(2);
		expect(brnCalendarWeekNumber(dates, new Date(2021, 0, 3), monday)).toBe(1);
		expect(brnCalendarWeekNumber(dates, new Date(2021, 0, 4), monday)).toBe(2);
	});

	it('gives ISO week numbers with the ISO rules', () => {
		expect(brnCalendarWeekNumber(dates, new Date(2021, 0, 1), BRN_CALENDAR_ISO_WEEK_RULES)).toBe(53);
		expect(brnCalendarWeekNumber(dates, new Date(2021, 0, 4), BRN_CALENDAR_ISO_WEEK_RULES)).toBe(1);
		expect(brnCalendarWeekNumber(dates, new Date(2024, 11, 30), BRN_CALENDAR_ISO_WEEK_RULES)).toBe(1);
		expect(brnCalendarWeekNumber(dates, new Date(2026, 11, 31), BRN_CALENDAR_ISO_WEEK_RULES)).toBe(53);
	});
});
