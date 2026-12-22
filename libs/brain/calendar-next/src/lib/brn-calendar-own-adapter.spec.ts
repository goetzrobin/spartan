import { ChangeDetectionStrategy, Component, signal, type ValueProvider } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnCalendar, BrnCalendarCellButton } from '@spartan-ng/brain/calendar';
import { BrnDatePickerImports } from '@spartan-ng/brain/date-picker-next';
import {
	type BrnDateAdapter,
	BrnDateAdapterToken,
	BrnNativeDateAdapter,
	provideDateAdapterInZone,
} from '@spartan-ng/brain/date-time';
import { BrnCalendarImports } from '../index';
import { at, days, grids, press, settle, tabbable, text } from './brn-calendar-host.test';

const native = new BrnNativeDateAdapter();

function ownDateAdapter(members: Partial<BrnDateAdapter<Date>> = {}): BrnDateAdapter<Date> {
	return {
		create: (values) => native.create(values),
		now: () => at(2025, 6, 10),
		set: (date, values) => native.set(date, values),
		add: (date, duration) => native.add(date, duration),
		subtract: (date, duration) => native.subtract(date, duration),
		compare: (a, b) => native.compare(a, b),
		isEqual: (a, b) => native.isEqual(a, b),
		isBefore: (a, b) => native.isBefore(a, b),
		isAfter: (a, b) => native.isAfter(a, b),
		isSameDay: (a, b) => native.isSameDay(a, b),
		isSameMonth: (a, b) => native.isSameMonth(a, b),
		isSameYear: (a, b) => native.isSameYear(a, b),
		getYear: (date) => native.getYear(date),
		getMonth: (date) => native.getMonth(date),
		getDate: (date) => native.getDate(date),
		getDay: (date) => native.getDay(date),
		getHours: (date) => native.getHours(date),
		getMinutes: (date) => native.getMinutes(date),
		getSeconds: (date) => native.getSeconds(date),
		getMilliseconds: (date) => native.getMilliseconds(date),
		getTime: (date) => native.getTime(date),
		startOfMonth: (date) => native.startOfMonth(date),
		endOfMonth: (date) => native.endOfMonth(date),
		startOfDay: (date) => native.startOfDay(date),
		endOfDay: (date) => native.endOfDay(date),
		...members,
	};
}

const YEARS_AHEAD = 543;

function ownBuddhistDateAdapter(members: Partial<BrnDateAdapter<Date>> = {}): BrnDateAdapter<Date> {
	return ownDateAdapter({
		getYear: (date) => native.getYear(date) + YEARS_AHEAD,
		set: (date, { year, ...values }) =>
			native.set(date, year === undefined ? values : { ...values, year: year - YEARS_AHEAD }),
		...members,
	});
}

const provided = (adapter: BrnDateAdapter<Date>): ValueProvider => ({
	provide: BrnDateAdapterToken,
	useValue: adapter,
});

@Component({
	imports: [BrnDatePickerImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form>
			<div brnDatePicker name="day" [defaultValue]="date()">
				<button brnDatePickerTrigger>Open</button>
				<brn-date-picker-inputs />
			</div>
		</form>
	`,
})
class DatePickerHost {
	public readonly date = signal<Date | null>(at(2025, 6, 18));
}

@Component({
	imports: [BrnCalendar, BrnCalendarCellButton],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCalendar #calendar="brnCalendar" [(date)]="date">
			@for (day of calendar.days(); track day.getTime()) {
				<button brnCalendarCellButton [date]="day">{{ day.toDateString() }}</button>
			}
		</div>
	`,
})
class OldCalendarHost {
	public readonly date = signal<Date | undefined>(undefined);
}

@Component({
	imports: [BrnCalendarImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form>
			<div brnCalendarRoot name="day" [defaultValue]="date()" [timeZone]="zone()">
				<select brnCalendarMonthSelect #months="brnCalendarMonthSelect" aria-label="month">
					@for (option of months.options(); track option.value) {
						<option [value]="option.value">{{ option.value }}</option>
					}
				</select>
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
				@if (inputs()) {
					<brn-calendar-inputs />
				}
			</div>
		</form>
	`,
})
class CalendarHost {
	public readonly zone = signal<string | undefined>(undefined);
	public readonly inputs = signal(true);
	public readonly date = signal<Date | null>(null);
}

function submitted(): FormDataEntryValue | null {
	const form = document.querySelector('form');
	return form === null ? null : new FormData(form).get('day');
}

describe('a date adapter of an app without monthsInYear, getIsoDay and supportedDates', () => {
	it('works with the 1.x calendar', async () => {
		TestBed.configureTestingModule({ providers: [provided(ownDateAdapter())] });
		const fixture = TestBed.createComponent(OldCalendarHost);
		await settle(fixture);
		const buttons = [...document.querySelectorAll('button')];
		buttons.find((button) => text(button) === at(2025, 6, 18).toDateString())?.click();
		await settle(fixture);
		expect(fixture.componentInstance.date()?.toDateString()).toBe(at(2025, 6, 18).toDateString());
	});

	it('works with the calendar, which offers 12 months and submits the picked day', async () => {
		TestBed.configureTestingModule({ providers: [provided(ownDateAdapter())] });
		const fixture = TestBed.createComponent(CalendarHost);
		await settle(fixture);
		expect(document.querySelectorAll('option')).toHaveLength(12);
		expect(submitted()).toBe('');
		days()
			.find((day) => text(day) === '18')
			?.click();
		await settle(fixture);
		expect(submitted()).toBe('2025-06-18');
		tabbable()?.focus();
		press(tabbable(), 'PageDown');
		await settle(fixture);
		expect(text(tabbable())).toBe('18');
		expect(grids()[0]?.querySelectorAll('tbody tr')).toHaveLength(5);
	});

	it('is an error that names getIsoDay when it is not Gregorian, before a date is chosen', () => {
		TestBed.configureTestingModule({ providers: [provided(ownBuddhistDateAdapter())] });
		const fixture = TestBed.createComponent(CalendarHost);
		expect(() => fixture.detectChanges()).toThrow(/no getIsoDay.*2568-06-10.*Fix: add getIsoDay/);
	});

	it('is that error for the adapter of the time zone too, and only for the adapter in use', async () => {
		TestBed.configureTestingModule({
			providers: [provided(ownDateAdapter()), provideDateAdapterInZone(() => ownBuddhistDateAdapter())],
		});
		const fixture = TestBed.createComponent(CalendarHost);
		fixture.componentInstance.zone.set('Asia/Bangkok');
		expect(() => fixture.detectChanges()).toThrow(/no getIsoDay.*Fix: add getIsoDay/);
		TestBed.resetTestingModule();
		TestBed.configureTestingModule({
			providers: [provided(ownBuddhistDateAdapter()), provideDateAdapterInZone(() => ownDateAdapter())],
		});
		const other = TestBed.createComponent(CalendarHost);
		other.componentInstance.zone.set('Asia/Bangkok');
		other.componentInstance.date.set(at(2025, 6, 18));
		await settle(other);
		expect(submitted()).toBe('2025-06-18');
	});

	it('is no error in a calendar without form inputs, also on the days outside its supported dates', async () => {
		TestBed.configureTestingModule({
			providers: [
				provided(ownBuddhistDateAdapter({ supportedDates: () => ({ first: at(2025, 6, 5), last: at(2025, 6, 15) }) })),
			],
		});
		const fixture = TestBed.createComponent(CalendarHost);
		fixture.componentInstance.inputs.set(false);
		await settle(fixture);
		const open = days().filter((day) => !day.disabled);
		expect([open.length, text(open[0] ?? null), text(open.at(-1) ?? null)]).toEqual([11, '5', '15']);
		expect(new Set(days().map((day) => day.getAttribute('data-brn-calendar-day'))).size).toBe(days().length);
	});

	it('works when it is not Gregorian and has getIsoDay', async () => {
		TestBed.configureTestingModule({
			providers: [provided(ownBuddhistDateAdapter({ getIsoDay: (date) => native.getIsoDay(date) }))],
		});
		const fixture = TestBed.createComponent(CalendarHost);
		fixture.componentInstance.date.set(at(2025, 6, 18));
		await settle(fixture);
		expect(submitted()).toBe('2025-06-18');
	});

	it('works with the date picker, or is the same error', async () => {
		TestBed.configureTestingModule({ providers: [provided(ownDateAdapter())] });
		const fixture = TestBed.createComponent(DatePickerHost);
		await settle(fixture);
		expect(submitted()).toBe('2025-06-18');
		fixture.destroy();
		TestBed.resetTestingModule();
		TestBed.configureTestingModule({ providers: [provided(ownBuddhistDateAdapter())] });
		const other = TestBed.createComponent(DatePickerHost);
		expect(() => other.detectChanges()).toThrow(/no getIsoDay.*Fix: add getIsoDay/);
	});
});
