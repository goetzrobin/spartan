import { BrnCalendarImports } from '@spartan-ng/brain/calendar-next';
import { BrnPopoverImports } from '@spartan-ng/brain/popover-next';
import { render } from '@testing-library/angular';
import { userEvent } from 'vitest/browser';
import { BrnDatePickerImports } from '../index';
import { at } from './brn-date-picker-host.test';

const day = (date: Date): HTMLElement => {
	const found = document.querySelector<HTMLElement>(`[aria-label="${date.toDateString()}"]`);
	if (found === null) throw new Error('the day is not shown');
	return found;
};
const inline = `<div brnDatePicker>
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
</div>`;

describe('a calendar inside a date picker but outside its popup', () => {
	it.each([
		['on the page', inline],
		[
			'in the popup of another popover',
			`<div brnPopover defaultOpen><div brnPopoverPopup *brnPopoverPortal [initialFocus]="false">${inline}</div></div>`,
		],
	])('moves the focus with the keys while the popup is closed: %s', async (_where, template) => {
		const view = await render(template, {
			imports: [...BrnDatePickerImports, ...BrnCalendarImports, ...BrnPopoverImports],
			componentProperties: { start: at(2024, 6, 15) },
		});
		await view.fixture.whenStable();
		await vi.waitFor(() => day(at(2024, 6, 15)));
		day(at(2024, 6, 15)).focus();
		await userEvent.keyboard('{ArrowRight}');
		await vi.waitFor(() => expect(day(at(2024, 6, 16))).toHaveFocus());
		await userEvent.keyboard('{ArrowRight}');
		await vi.waitFor(() => expect(day(at(2024, 6, 17))).toHaveFocus());
		await userEvent.keyboard('{PageDown}');
		await vi.waitFor(() => expect(day(at(2024, 7, 17))).toHaveFocus());
	});
});
