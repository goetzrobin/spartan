import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule, type ValidationErrors } from '@angular/forms';
import { BrnCalendarImports } from '../index';
import { at, days, press, settle, ymd } from './brn-calendar-host.test';

@Component({
	imports: [BrnCalendarImports, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnCalendarRoot
			[formControl]="control"
			[defaultFocusedDate]="start"
			[month]="month()"
			(focusedDateChange)="told.push('day ' + _ymd($event))"
			(monthChange)="told.push('month ' + _ymd($event))"
		>
			<table brnCalendarGrid #grid="brnCalendarGrid" aria-label="days">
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
class FailingFormHost {
	public readonly start = at(2025, 6, 15);
	public readonly month = signal<Date | undefined>(undefined);
	public readonly told: string[] = [];
	protected readonly _ymd = ymd;
	public readonly control = new FormControl<Date | null>(null, (control): ValidationErrors | null => {
		if (control.value !== null) throw new Error('the validator failed');
		return null;
	});
}

describe('a calendar whose form control throws while it takes the picked day', () => {
	const errors: string[] = [];
	const caught = (event: ErrorEvent): void => {
		errors.push(event.message);
		event.preventDefault();
		event.stopImmediatePropagation();
	};

	beforeEach(() => {
		errors.length = 0;
		window.addEventListener('error', caught, { capture: true });
	});
	afterEach(() => {
		window.removeEventListener('error', caught, { capture: true });
	});

	const day = (date: Date): HTMLButtonElement | undefined =>
		days().find((button) => button.getAttribute('aria-label') === date.toDateString());

	it.each([
		{ how: 'a press on another day', picked: at(2025, 6, 20), pick: (button: HTMLButtonElement) => button.click() },
		{
			how: 'Enter on a day of the next month',
			picked: at(2025, 7, 1),
			pick: (button: HTMLButtonElement) => {
				button.focus();
				press(button, 'Enter');
			},
		},
	])('still moves the focus to the picked day: $how', async ({ picked, pick }) => {
		const fixture = TestBed.createComponent(FailingFormHost);
		await settle(fixture);
		day(at(2025, 6, 15))?.focus();
		await settle(fixture);
		const button = day(picked);
		if (button === undefined) throw new Error('the day is not shown');
		pick(button);
		await settle(fixture);
		expect(errors.join()).toContain('the validator failed');
		expect(document.activeElement?.getAttribute('aria-label')).toBe(picked.toDateString());
		expect(day(picked)?.tabIndex).toBe(0);
	});

	it('tells the parent the day and the month it moved to', async () => {
		const fixture = TestBed.createComponent(FailingFormHost);
		await settle(fixture);
		const button = day(at(2025, 7, 1));
		if (button === undefined) throw new Error('the day is not shown');
		button.focus();
		press(button, 'Enter');
		await settle(fixture);
		expect(errors).toHaveLength(1);
		expect(day(at(2025, 7, 31))).toBeDefined();
		expect(fixture.componentInstance.told).toEqual(['day 2025-7-1', 'month 2025-7-1']);
	});

	it('asks the parent of a controlled month for the month of the picked day', async () => {
		const fixture = TestBed.createComponent(FailingFormHost);
		fixture.componentInstance.month.set(at(2025, 6, 1));
		await settle(fixture);
		const button = day(at(2025, 7, 1));
		if (button === undefined) throw new Error('the day is not shown');
		button.focus();
		press(button, 'Enter');
		await settle(fixture);
		expect(errors).toHaveLength(1);
		expect(fixture.componentInstance.control.value).toEqual(at(2025, 7, 1));
		expect(fixture.componentInstance.told).toEqual(['month 2025-7-1']);
		expect(document.activeElement?.getAttribute('aria-label')).toBe(at(2025, 6, 15).toDateString());
	});
});
