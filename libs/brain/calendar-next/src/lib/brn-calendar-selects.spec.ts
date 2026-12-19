import { ChangeDetectionStrategy, Component, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { BrnCalendarImports, BrnCalendarMonthSelect, BrnCalendarRoot, BrnCalendarYearSelect } from '../index';
import { at, one, settle, ymd } from './brn-calendar-host.test';
import { BRN_CALENDAR_UTC_DATES, calendarContext, day } from './model/brn-calendar-table-fixture.test';
import { brnCalendarMonthPosition } from './model/brn-calendar-views';

@Component({
	selector: 'brn-test-calendar-stray-selects',
	imports: [BrnCalendarImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnCalendarRoot
			#calendar="brnCalendarRoot"
			[numberOfMonths]="2"
			[defaultFocusedDate]="start"
			[today]="start"
			(focusedDateChange)="focusChanges.push($event)"
			(monthChange)="monthChanges.push($event)"
		>
			<select brnCalendarMonthSelect #months="brnCalendarMonthSelect" data-testid="month" [month]="stray">
				@for (option of months.options(); track option.value) {
					<option [value]="option.value" [selected]="option.selected">{{ option.value }}</option>
				}
			</select>
			<select brnCalendarYearSelect #years="brnCalendarYearSelect" data-testid="year" [month]="stray">
				@for (option of years.options(); track option.value) {
					<option [value]="option.value" [selected]="option.selected">{{ option.value }}</option>
				}
			</select>
			<select brnCalendarMonthSelect #second="brnCalendarMonthSelect" data-testid="second" [month]="shown">
				@for (option of second.options(); track option.value) {
					<option [value]="option.value" [selected]="option.selected">{{ option.value }}</option>
				}
			</select>
		</div>
	`,
})
class BrnTestCalendarStraySelects {
	public readonly start = at(2026, 6, 10);
	public readonly stray = at(2026, 9, 1);
	public readonly shown = at(2026, 7, 1);
	public readonly focusChanges: Date[] = [];
	public readonly monthChanges: Date[] = [];
	public readonly calendar = viewChild.required<BrnCalendarRoot<Date>>('calendar');
	public readonly months = viewChild.required<BrnCalendarMonthSelect<Date>>('months');
	public readonly years = viewChild.required<BrnCalendarYearSelect<Date>>('years');
	public readonly second = viewChild.required<BrnCalendarMonthSelect<Date>>('second');
}

async function renderStray() {
	const fixture = TestBed.createComponent(BrnTestCalendarStraySelects);
	await settle(fixture);
	const host = fixture.componentInstance;
	const choose = async (testid: string, value: number): Promise<HTMLSelectElement> => {
		const select = one<HTMLSelectElement>(`select[data-testid="${testid}"]`);
		select.value = String(value);
		select.dispatchEvent(new Event('change', { bubbles: true }));
		await settle(fixture);
		return select;
	};
	const displayed = (): string[] => host.calendar().months().map(ymd);
	return { host, choose, displayed };
}

describe('brnCalendarMonthPosition', () => {
	const context = calendarContext();
	const shown = [day('2026-05-01'), day('2026-06-01')];

	it('gives the index of a month that is shown, whatever its day', () => {
		expect(brnCalendarMonthPosition(context, shown, day('2026-05-20'))).toBe(0);
		expect(brnCalendarMonthPosition(context, shown, day('2026-06-30'))).toBe(1);
	});

	it('gives null for a month that is not shown, not the first position', () => {
		expect(brnCalendarMonthPosition(context, shown, day('2026-07-01'))).toBeNull();
		expect(
			brnCalendarMonthPosition(context, shown, BRN_CALENDAR_UTC_DATES.set(day('2026-05-01'), { year: 2025 })),
		).toBeNull();
		expect(brnCalendarMonthPosition(context, [], day('2026-05-01'))).toBeNull();
	});
});

describe('BrnCalendarMonthSelect and BrnCalendarYearSelect (bound to a month that is not shown)', () => {
	it('has no position', async () => {
		const { host } = await renderStray();
		expect(host.months().position()).toBeNull();
		expect(host.years().position()).toBeNull();
		expect(host.second().position()).toBe(1);
	});

	it('sends nothing when its month is picked, and shows its own month again', async () => {
		const { host, choose, displayed } = await renderStray();
		const select = await choose('month', 0);
		expect(displayed()).toEqual([ymd(at(2026, 6, 1)), ymd(at(2026, 7, 1))]);
		expect(host.calendar().state().kind).toBe('pristine');
		expect(host.focusChanges).toEqual([]);
		expect(host.monthChanges).toEqual([]);
		expect(select.value).toBe('8');
		expect(host.months().pick(0)).toBeNull();
	});

	it('sends nothing when its year is picked, and shows its own year again', async () => {
		const { host, choose, displayed } = await renderStray();
		const select = await choose('year', 2030);
		expect(displayed()).toEqual([ymd(at(2026, 6, 1)), ymd(at(2026, 7, 1))]);
		expect(host.calendar().state().kind).toBe('pristine');
		expect(host.monthChanges).toEqual([]);
		expect(select.value).toBe('2026');
		expect(host.years().pick(2030)).toBeNull();
	});

	it('still sends from the select of a month that is shown', async () => {
		const { choose, displayed } = await renderStray();
		await choose('second', 11);
		expect(displayed()).toEqual([ymd(at(2026, 11, 1)), ymd(at(2026, 12, 1))]);
	});
});
