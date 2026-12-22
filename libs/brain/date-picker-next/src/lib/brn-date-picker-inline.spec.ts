import { BrnCalendarImports } from '@spartan-ng/brain/calendar-next';
import { render } from '@testing-library/angular';
import { userEvent } from 'vitest/browser';
import { BrnDatePickerImports } from '../index';
import { at } from './brn-date-picker-host.test';

const day = (date: Date): HTMLElement => {
	const found = document.querySelector<HTMLElement>(`[aria-label="${date.toDateString()}"]`);
	if (found === null) throw new Error('the day is not shown');
	return found;
};

describe('limit: a calendar inside a date picker but outside its popup', () => {
	it('takes no focus while the popup is closed, so an arrow key moves only the tab stop, once', async () => {
		const view = await render(
			`<div brnDatePicker>
				<button brnDatePickerTrigger>Open</button>
				<div brnCalendarRoot brnDatePickerCalendar [defaultFocusedDate]="start">
					<table brnCalendarGrid #grid="brnCalendarGrid" aria-label="days">
						<tbody>
							@for (week of grid.weeks(); track $index) {
								<tr>
									@for (day of week; track day.getTime()) {
										<td [brnCalendarCell]="day">
											<button [brnCalendarDay]="day" [attr.aria-label]="day.toDateString()"></button>
										</td>
									}
								</tr>
							}
						</tbody>
					</table>
				</div>
			</div>`,
			{ imports: [...BrnDatePickerImports, ...BrnCalendarImports], componentProperties: { start: at(2024, 6, 15) } },
		);
		await view.fixture.whenStable();
		day(at(2024, 6, 15)).focus();
		for (let press = 0; press < 2; press++) {
			await userEvent.keyboard('{ArrowRight}');
			await view.fixture.whenStable();
		}
		await vi.waitFor(() => expect(day(at(2024, 6, 16))).toHaveAttribute('tabindex', '0'));
		expect(day(at(2024, 6, 15))).toHaveFocus();
	});
});
