import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { BrnCalendarImports } from '../index';
import { at, settle } from './brn-calendar-host.test';
import type { BrnCalendarRange } from './model/brn-calendar-range';

@Component({
	imports: [BrnCalendarImports, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnCalendarRoot
			mode="range"
			[formControl]="stay"
			[defaultFocusedDate]="start"
			(valueChange)="changes.push($event)"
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
class RequiredRangeHost {
	public readonly start = at(2025, 6, 15);
	public readonly stay = new FormControl<BrnCalendarRange<Date> | null>(null, Validators.required);
	public readonly changes: unknown[] = [];
}

describe('a calendar of a range in a form control with Validators.required', () => {
	const pressed = async (fixture: ComponentFixture<RequiredRangeHost>, date: Date): Promise<void> => {
		const button = document.querySelector<HTMLButtonElement>(`button[aria-label="${date.toDateString()}"]`);
		if (button === null) throw new Error(`${date.toDateString()} is not shown`);
		button.click();
		await settle(fixture);
	};

	it('gives null for an empty range, so the control is invalid again', async () => {
		const fixture = TestBed.createComponent(RequiredRangeHost);
		await settle(fixture);
		const { stay, changes, start } = fixture.componentInstance;
		expect(stay.valid).toBe(false);
		await pressed(fixture, start);
		expect(stay.value).toEqual({ start, end: start });
		expect(stay.valid).toBe(true);
		await pressed(fixture, start);
		expect(changes.at(-1)).toBeNull();
		expect(stay.value).toBeNull();
		expect(stay.valid).toBe(false);
	});
});
