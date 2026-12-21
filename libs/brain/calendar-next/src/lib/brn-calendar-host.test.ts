import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnTextDirection } from '@spartan-ng/brain/core';
import type { BrnFormControlChangeDetails } from '@spartan-ng/brain/form-control-next';
import { BrnCalendarImports } from '../index';
import type { BrnCalendarMatchers } from './model/brn-calendar-matchers';
import type { BrnCalendarHomeEndScope, BrnCalendarModifiers, BrnCalendarTabStop } from './model/brn-calendar-model';
import type { BrnCalendarMode, BrnCalendarValue } from './model/brn-calendar-selection';

type Value = BrnCalendarValue<Date>;

const MONTH = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' });
const WEEKDAY = new Intl.DateTimeFormat('en-US', { weekday: 'long' });
const NARROW = new Intl.DateTimeFormat('en-US', { weekday: 'narrow' });

@Component({
	selector: 'brn-test-calendar',
	imports: [BrnCalendarImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="before">before</button>
		<div
			brnCalendarRoot
			#calendar="brnCalendarRoot"
			data-testid="calendar"
			[mode]="mode()"
			[value]="value()"
			[defaultValue]="defaultValue()"
			[disabled]="disabled()"
			[readOnly]="readOnly()"
			[required]="required()"
			[min]="min()"
			[max]="max()"
			[dateDisabled]="dateDisabled()"
			[startMonth]="startMonth()"
			[endMonth]="endMonth()"
			[dateHidden]="dateHidden()"
			[showOutsideDays]="showOutsideDays()"
			[modifiers]="modifiers()"
			[ISOWeek]="isoWeek()"
			[today]="today()"
			[defaultFocusedDate]="defaultFocusedDate()"
			[month]="month()"
			[timeZone]="timeZone()"
			[weekStartsOn]="weekStartsOn()"
			[numberOfMonths]="numberOfMonths()"
			[preserveTime]="preserveTime()"
			[homeEndScope]="homeEndScope()"
			[tabStop]="tabStop()"
			[minSelected]="minSelected()"
			[maxSelected]="maxSelected()"
			[excludeDisabled]="excludeDisabled()"
			[resetOnSelect]="resetOnSelect()"
			[dir]="dir()"
			(valueChange)="changed($event)"
			(valueChangeDetails)="details.push($event)"
			(focusedDateChange)="focusChanges.push($event)"
			(monthChange)="monthChanged($event)"
		>
			<button brnCalendarPreviousMonth aria-label="previous month">prev</button>
			@for (month of calendar.months(); track month.getTime()) {
				<h2 brnCalendarLabel [month]="month">{{ label(month) }}</h2>
			}
			<button brnCalendarNextMonth aria-label="next month">next</button>
			@for (month of calendar.months(); track month.getTime()) {
				<table brnCalendarGrid #grid="brnCalendarGrid" [month]="month">
					@if (header()) {
						<thead>
							<tr>
								@for (weekday of grid.weekdays(); track weekday.getTime()) {
									<th brnCalendarWeekday [attr.abbr]="weekdayName(weekday)">{{ weekdayLetter(weekday) }}</th>
								}
							</tr>
						</thead>
					}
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
			}
		</div>
		<button data-testid="after">after</button>
	`,
})
export class BrnTestCalendar {
	public readonly mode = signal<BrnCalendarMode | undefined>(undefined);
	public readonly value = signal<Value | undefined>(undefined);
	public readonly defaultValue = signal<Value>(null);
	public readonly disabled = signal(false);
	public readonly readOnly = signal(false);
	public readonly required = signal(false);
	public readonly min = signal<Date | undefined>(undefined);
	public readonly max = signal<Date | undefined>(undefined);
	public readonly dateDisabled = signal<BrnCalendarMatchers<Date> | undefined>(undefined);
	public readonly startMonth = signal<Date | undefined>(undefined);
	public readonly endMonth = signal<Date | undefined>(undefined);
	public readonly dateHidden = signal<((date: Date) => boolean) | undefined>(undefined);
	public readonly showOutsideDays = signal<boolean | undefined>(undefined);
	public readonly modifiers = signal<BrnCalendarModifiers<Date> | undefined>(undefined);
	public readonly isoWeek = signal<boolean | undefined>(undefined);
	public readonly today = signal<Date | undefined>(undefined);
	public readonly defaultFocusedDate = signal<Date | undefined>(new Date(2025, 7, 15));
	public readonly month = signal<Date | undefined>(undefined);
	public readonly weekStartsOn = signal<number | undefined>(undefined);
	public readonly numberOfMonths = signal<number | undefined>(undefined);
	public readonly preserveTime = signal<boolean | undefined>(undefined);
	public readonly timeZone = signal<string | undefined>(undefined);
	public readonly homeEndScope = signal<BrnCalendarHomeEndScope | undefined>(undefined);
	public readonly tabStop = signal<BrnCalendarTabStop | undefined>(undefined);
	public readonly minSelected = signal<number | undefined>(undefined);
	public readonly maxSelected = signal<number | undefined>(undefined);
	public readonly excludeDisabled = signal<boolean | undefined>(undefined);
	public readonly resetOnSelect = signal<boolean | undefined>(undefined);
	public readonly dir = signal<BrnTextDirection | undefined>(undefined);
	public readonly header = signal(true);
	public readonly roundTrip = signal(true);
	public readonly changes: Value[] = [];
	public readonly details: BrnFormControlChangeDetails<Value>[] = [];
	public readonly focusChanges: Date[] = [];
	public readonly monthChanges: Date[] = [];

	protected label(month: Date): string {
		return MONTH.format(month);
	}

	protected weekdayName(date: Date): string {
		return WEEKDAY.format(date);
	}

	protected weekdayLetter(date: Date): string {
		return NARROW.format(date);
	}

	protected monthChanged(month: Date): void {
		this.monthChanges.push(month);
		if (this.month() !== undefined && this.roundTrip()) this.month.set(month);
	}

	protected changed(value: Value): void {
		this.changes.push(value);
		if (this.value() !== undefined && this.roundTrip()) this.value.set(value);
	}
}

export async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => setTimeout(resolve)));
	}
}

export async function renderCalendar(configure: (host: BrnTestCalendar) => void = () => undefined) {
	const fixture = TestBed.createComponent(BrnTestCalendar);
	configure(fixture.componentInstance);
	await settle(fixture);
	return { fixture, host: fixture.componentInstance, update: () => settle(fixture) };
}

function all<T extends Element = HTMLElement>(selector: string, root: ParentNode = document): T[] {
	return Array.from(root.querySelectorAll<T>(selector));
}

export function one<T extends Element = HTMLElement>(selector: string, root: ParentNode = document): T {
	const element = root.querySelector<T>(selector);
	if (element === null) throw new Error(`no element matches ${selector}`);
	return element;
}

export const grids = (): HTMLTableElement[] => all<HTMLTableElement>('[brnCalendarGrid]');
export const grid = (index = 0): HTMLTableElement => grids()[index] ?? one('[brnCalendarGrid]');
export const labels = (): HTMLElement[] => all('[brnCalendarLabel]');
export const label = (index = 0): HTMLElement => labels()[index] ?? one('[brnCalendarLabel]');
export const previous = (): HTMLButtonElement => one('[brnCalendarPreviousMonth]');
export const next = (): HTMLButtonElement => one('[brnCalendarNextMonth]');
export const days = (root: ParentNode = document): HTMLButtonElement[] =>
	all<HTMLButtonElement>('[data-brn-calendar-day]', root);
export const tabbable = (root: ParentNode = document): HTMLButtonElement | null =>
	root.querySelector<HTMLButtonElement>('[data-brn-calendar-day][tabindex="0"]');
export const text = (element: Element | null): string => element?.textContent?.trim() ?? '';

export function dayButton(day: number, root: ParentNode = document): HTMLButtonElement {
	const found = days(root).find((button) => text(button) === String(day) && !button.hasAttribute('data-outside'));
	if (found === undefined) throw new Error(`no day ${day} inside its month`);
	return found;
}

export function cellOf(button: HTMLElement): HTMLElement {
	const cell = button.closest<HTMLElement>('[role="gridcell"]');
	if (cell === null) throw new Error('the day button is not inside a grid cell');
	return cell;
}

export function press(target: HTMLElement | null, key: string, init: KeyboardEventInit = {}): KeyboardEvent {
	if (target === null) throw new Error(`no element to press ${key} on`);
	const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
	target.dispatchEvent(event);
	return event;
}

export const at = (year: number, month: number, day: number): Date => new Date(year, month - 1, day);
export const ymd = (date: Date | undefined): string =>
	date === undefined ? 'none' : `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
