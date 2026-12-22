import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { BrnCalendarImports } from '../index';
import { at, settle } from './brn-calendar-host.test';

interface Stay {
	readonly start: Date | null | undefined;
	readonly end: Date | null | undefined;
}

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
	public readonly stay = new FormControl<Stay | null>(null, Validators.required);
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

	it('reads undefined ends of the form as an empty range', async () => {
		const fixture = TestBed.createComponent(RequiredRangeHost);
		await settle(fixture);
		const { stay, start } = fixture.componentInstance;
		stay.setValue({ start, end: start });
		await settle(fixture);
		expect(document.querySelectorAll('button[data-selected]')).toHaveLength(1);
		stay.setValue({ start: undefined, end: undefined });
		await settle(fixture);
		expect(document.querySelectorAll('button[data-selected]')).toHaveLength(0);
	});
});

@Component({
	imports: [BrnCalendarImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCalendarRoot mode="range" [value]="value()" [defaultFocusedDate]="start">
			<table brnCalendarGrid #grid="brnCalendarGrid" aria-label="days">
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
class BoundRangeHost {
	public readonly start = at(2025, 6, 15);
	public readonly value = signal<unknown>(null);
}

describe('a calendar of a range whose bound value misses an end', () => {
	const start = at(2025, 6, 15);

	it.each([
		['both ends are undefined', { start: undefined, end: undefined }, 0],
		['the end is undefined', { start, end: undefined }, 1],
		['the end has no key', { start }, 1],
	])('reads the missing end as empty: %s', async (_name, value, selected) => {
		const fixture = TestBed.createComponent(BoundRangeHost);
		fixture.componentInstance.value.set(value);
		await settle(fixture);
		expect(document.querySelectorAll('button[data-selected]')).toHaveLength(selected);
	});
});
