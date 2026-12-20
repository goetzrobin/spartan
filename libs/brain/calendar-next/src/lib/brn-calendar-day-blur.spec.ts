import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { BrnCalendarImports, type BrnCalendarViewCell } from '../index';
import { at, dayButton, one, settle } from './brn-calendar-host.test';

@Component({
	selector: 'brn-test-calendar-month-strip',
	imports: [BrnCalendarImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCalendarRoot [defaultFocusedDate]="start" [today]="start">
			<button [brnCalendarMonthCell]="august" data-testid="august">Aug</button>
			<button [brnCalendarYearCell]="august" data-testid="year">2025</button>
			<table brnCalendarGrid #grid="brnCalendarGrid">
				<tbody>
					@for (week of grid.weeks(); track $index) {
						<tr>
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
class BrnTestCalendarMonthStrip {
	public readonly start = at(2025, 8, 15);
	public readonly august: BrnCalendarViewCell<Date> = {
		date: at(2025, 8, 1),
		value: 7,
		selected: true,
		today: true,
		disabled: false,
		tabStop: false,
	};
}

describe('BrnCalendarDay (focus leaving the days)', () => {
	for (const testId of ['august', 'year']) {
		it(`clears data-focused when focus moves from a day to the ${testId} cell of the same calendar`, async () => {
			const fixture = TestBed.createComponent(BrnTestCalendarMonthStrip);
			await settle(fixture);
			dayButton(15).focus();
			await settle(fixture);
			expect(dayButton(15)).toHaveAttribute('data-focused', '');
			one<HTMLButtonElement>(`[data-testid="${testId}"]`).focus();
			await settle(fixture);
			expect(document.querySelectorAll('[data-focused]')).toHaveLength(0);
		});
	}

	it('keeps data-focused on the days when focus moves from one day to another', async () => {
		const fixture = TestBed.createComponent(BrnTestCalendarMonthStrip);
		await settle(fixture);
		dayButton(15).focus();
		await settle(fixture);
		dayButton(16).focus();
		await settle(fixture);
		expect(dayButton(16)).toHaveAttribute('data-focused', '');
	});
});
