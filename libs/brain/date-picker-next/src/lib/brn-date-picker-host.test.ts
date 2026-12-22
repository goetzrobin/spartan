import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { BrnCalendarImports } from '@spartan-ng/brain/calendar-next';
import { BrnPopoverImports } from '@spartan-ng/brain/popover-next';
import { screen, within } from '@testing-library/angular';
import { BrnDatePickerImports } from '../index';

export const at = (year: number, month: number, day: number): Date => new Date(year, month - 1, day);

const two = (part: number): string => String(part).padStart(2, '0');
export const editFormat = (date: Date): string =>
	`${two(date.getDate())}/${two(date.getMonth() + 1)}/${date.getFullYear()}`;
export const parse = (text: string): Date | null => {
	const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text);
	return match === null ? null : at(Number(match[3]), Number(match[2]), Number(match[1]));
};

@Component({
	selector: 'brn-test-date-popup',
	imports: [BrnCalendarImports, BrnPopoverImports, BrnDatePickerImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopoverPopup *brnPopoverPortal data-testid="popup">
			<div brnCalendarRoot brnDatePickerCalendar data-testid="calendar" [today]="today()">
				<table brnCalendarGrid #grid="brnCalendarGrid" aria-label="month">
					<tbody>
						@for (week of grid.weeks(); track $index) {
							<tr>
								@for (day of week; track day.getTime()) {
									<td [brnCalendarCell]="day">
										<button [brnCalendarDay]="day" [attr.aria-label]="day.toDateString()">{{ day.getDate() }}</button>
									</td>
								}
							</tr>
						}
					</tbody>
				</table>
			</div>
		</div>
	`,
})
export class BrnTestDatePopup {
	public readonly today = input(at(2024, 6, 10));
}

export const datePickerImports = [...BrnDatePickerImports, BrnTestDatePopup];
export const field = (): HTMLInputElement => {
	const element = document.querySelector('input[brnDatePickerInput]');
	if (!(element instanceof HTMLInputElement)) throw new Error('no text field');
	return element;
};
export const dayOf = (date: Date): HTMLElement =>
	within(screen.getByTestId('popup')).getByRole('button', { name: date.toDateString() });
