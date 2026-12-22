import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';
import { BrnCalendarImports } from '@spartan-ng/brain/calendar-next';
import { BrnPopoverImports } from '@spartan-ng/brain/popover-next';
import { render, screen } from '@testing-library/angular';
import { userEvent } from 'vitest/browser';
import { BrnDatePickerImports } from '../index';
import { at } from './brn-date-picker-host.test';

@Component({
	selector: 'brn-test-shadow-calendar',
	imports: [BrnCalendarImports, BrnDatePickerImports],
	encapsulation: ViewEncapsulation.ShadowDom,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCalendarRoot brnDatePickerCalendar [today]="today">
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
	`,
})
class ShadowCalendar {
	public readonly today = at(2024, 6, 10);
}

describe('a date picker whose popup has its calendar in a shadow root', () => {
	it('keeps the focus on the trigger after a pick of a day of the next month with closeOnSelect', async () => {
		const view = await render(
			`<div brnDatePicker closeOnSelect>
				<button brnDatePickerTrigger data-testid="trigger"><brn-date-picker-value /></button>
				<div brnPopoverPopup *brnPopoverPortal data-testid="popup"><brn-test-shadow-calendar /></div>
			</div>`,
			{ imports: [...BrnDatePickerImports, ...BrnPopoverImports, ShadowCalendar] },
		);
		await view.fixture.whenStable();
		await userEvent.click(screen.getByTestId('trigger'));
		await screen.findByTestId('popup');
		const root = document.querySelector('brn-test-shadow-calendar')?.shadowRoot;
		const day = root?.querySelector<HTMLElement>(`[aria-label="${at(2024, 7, 1).toDateString()}"]`);
		if (day === null || day === undefined) throw new Error('the day is not shown');
		day.focus();
		await userEvent.keyboard('{Enter}');
		await vi.waitFor(() => expect(screen.queryByTestId('popup')).toBeNull());
		await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
		expect(screen.getByTestId('trigger')).toHaveTextContent('Mon Jul 01 2024');
		expect(screen.getByTestId('trigger')).toHaveFocus();
	});
});
