import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { BrnCalendarImports, BrnCalendarRoot } from '../index';
import { at, days, settle, ymd } from './brn-calendar-host.test';

@Component({
	imports: [BrnCalendarImports, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		@if (shown()) {
			<div
				brnCalendarRoot
				[formControl]="control"
				[defaultFocusedDate]="start"
				[month]="month()"
				[dateDisabled]="closed"
				[timeZone]="zone()"
				(valueChange)="picked($event)"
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
		}
	`,
})
export class SettledHost {
	public readonly calendar = viewChild<BrnCalendarRoot<Date>>(BrnCalendarRoot);
	public readonly start = at(2025, 6, 15);
	public readonly shown = signal(true);
	public readonly month = signal<Date | undefined>(undefined);
	public readonly closedMonths = signal<readonly number[]>([]);
	public readonly closedDays = signal<readonly number[]>([]);
	public readonly zone = signal<string | undefined>(undefined);
	public readonly control = new FormControl<Date | null>(null);
	public readonly told: string[] = [];
	public react: (date: Date) => void = () => undefined;
	protected readonly _ymd = ymd;
	protected readonly closed = (date: Date): boolean =>
		this.closedMonths().includes(date.getMonth()) || this.closedDays().includes(date.getTime());

	protected picked(value: unknown): void {
		if (!(value instanceof Date)) return;
		this.told.push(`value ${ymd(value)}`);
		this.react(value);
	}
}

export function shownDay(date: Date): HTMLButtonElement {
	const button = days().find((shown) => shown.getAttribute('aria-label') === date.toDateString());
	if (button === undefined) throw new Error(`${date.toDateString()} is not shown`);
	return button;
}

export async function shownSettledHost() {
	const fixture = TestBed.createComponent(SettledHost);
	await settle(fixture);
	return { fixture, host: fixture.componentInstance };
}
