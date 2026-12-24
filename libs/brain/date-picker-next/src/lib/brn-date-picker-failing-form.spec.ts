import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { BrnCalendarImports } from '@spartan-ng/brain/calendar-next';
import { BrnPopoverImports } from '@spartan-ng/brain/popover-next';
import { render, screen } from '@testing-library/angular';
import { userEvent } from 'vitest/browser';
import { at, datePickerImports, dayOf } from './brn-date-picker-host.test';

describe('a date picker whose form throws for one day', () => {
	const errors: string[] = [];
	const failed = (event: ErrorEvent): void => {
		event.preventDefault();
		event.stopImmediatePropagation();
		errors.push(event.message);
	};

	beforeEach(() => {
		errors.length = 0;
		window.addEventListener('error', failed, { capture: true });
	});

	afterEach(() => {
		window.removeEventListener('error', failed, { capture: true });
	});

	it('shows the day the form has, and takes the next pick', async () => {
		const control = new FormControl<Date | null>(null);
		control.setValidators(({ value }) => {
			if (value instanceof Date && value.getDate() === 15) throw new Error('validator failed');
			return null;
		});
		const changed: unknown[] = [];
		const view = await render(
			`<div brnDatePicker [formControl]="control" (valueChange)="changed.push($event)">
				<button brnDatePickerTrigger data-testid="trigger">open</button>
				<brn-date-picker-inputs /><brn-test-date-popup />
			</div>`,
			{ imports: [...datePickerImports, ReactiveFormsModule], componentProperties: { control, changed } },
		);
		await view.fixture.whenStable();
		await userEvent.click(screen.getByTestId('trigger'));
		await screen.findByTestId('popup');

		await userEvent.click(dayOf(at(2024, 6, 15)));
		await view.fixture.whenStable();
		expect(new Set(errors)).toEqual(new Set([expect.stringContaining('validator failed')]));
		expect(control.value).toEqual(at(2024, 6, 15));
		expect(dayOf(at(2024, 6, 15))).toHaveAttribute('data-selected');
		expect(changed).toEqual([]);

		await userEvent.click(dayOf(at(2024, 6, 18)));
		await view.fixture.whenStable();
		expect(control.value).toEqual(at(2024, 6, 18));
		expect(dayOf(at(2024, 6, 18))).toHaveAttribute('data-selected');
		expect(changed).toEqual([at(2024, 6, 18)]);
	});

	it('tells the month its calendar moved to', async () => {
		const control = new FormControl<Date | null>(null);
		control.setValidators(({ value }) => {
			if (value !== null) throw new Error('validator failed');
			return null;
		});
		const months: Date[] = [];
		const view = await render(
			`<div brnDatePicker [formControl]="control">
				<button brnDatePickerTrigger data-testid="trigger">open</button>
				<div brnPopoverPopup *brnPopoverPortal data-testid="popup">
					<div brnCalendarRoot brnDatePickerCalendar [defaultFocusedDate]="start" (monthChange)="months.push($event)">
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
			</div>`,
			{
				imports: [...datePickerImports, ...BrnCalendarImports, ...BrnPopoverImports, ReactiveFormsModule],
				componentProperties: { control, months, start: at(2024, 6, 15) },
			},
		);
		await view.fixture.whenStable();
		await userEvent.click(screen.getByTestId('trigger'));
		await screen.findByTestId('popup');
		await userEvent.click(dayOf(at(2024, 7, 1)));
		await view.fixture.whenStable();
		expect(new Set(errors)).toEqual(new Set([expect.stringContaining('validator failed')]));
		expect(control.value).toEqual(at(2024, 7, 1));
		expect(months).toEqual([at(2024, 7, 1)]);
	});
});
