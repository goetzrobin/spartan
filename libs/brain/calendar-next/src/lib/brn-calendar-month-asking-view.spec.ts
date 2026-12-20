import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnCalendarImports } from '../index';
import { at, one, settle, tabbable, text, ymd } from './brn-calendar-host.test';

@Component({
	selector: 'brn-test-calendar-held-views',
	imports: [BrnCalendarImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnCalendarRoot
			#calendar="brnCalendarRoot"
			[defaultFocusedDate]="start"
			[today]="start"
			[month]="month()"
			(focusedDateChange)="focusChanges.push($event)"
			(monthChange)="monthChanged($event)"
		>
			<button brnCalendarViewTrigger="months" data-testid="to-months">months</button>
			@switch (calendar.view()) {
				@case ('months') {
					@for (cell of calendar.viewCells(); track cell.value) {
						<button [brnCalendarMonthCell]="cell">m{{ cell.value }}</button>
					}
				}
				@case ('years') {}
				@case ('days') {
					@for (month of calendar.months(); track month.getTime()) {
						<h2 brnCalendarLabel [month]="month">{{ month.getFullYear() }}-{{ month.getMonth() + 1 }}</h2>
					}
					<table brnCalendarGrid #grid="brnCalendarGrid">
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
			}
		</div>
	`,
})
class BrnTestCalendarHeldViews {
	public readonly start = at(2023, 1, 20);
	public readonly month = signal<Date | undefined>(at(2023, 1, 1));
	public readonly answer = signal<'asked' | 'none' | 'march'>('asked');
	public readonly focusChanges: Date[] = [];
	public readonly monthChanges: Date[] = [];

	protected monthChanged(month: Date): void {
		this.monthChanges.push(month);
		switch (this.answer()) {
			case 'asked': {
				this.month.set(month);
				return;
			}
			case 'march': {
				this.month.set(at(2023, 3, 1));
				return;
			}
			case 'none': {
				return;
			}
		}
	}
}

const cell = (value: number): HTMLButtonElement =>
	one<HTMLButtonElement>(`[data-brn-calendar-view="months"][data-brn-calendar-cell="2023-${value - 1}-1"]`);

async function pressMonth(answer: 'asked' | 'none' | 'march') {
	const fixture = TestBed.createComponent(BrnTestCalendarHeldViews);
	fixture.componentInstance.answer.set(answer);
	await settle(fixture);
	one('[data-testid="to-months"]').click();
	await settle(fixture);
	cell(5).focus();
	await settle(fixture);
	cell(5).click();
	await settle(fixture);
	return { host: fixture.componentInstance, update: () => settle(fixture) };
}

describe('BrnCalendarRoot under a held month: a month cell pressed in the months view', () => {
	it('focuses the day in the asked month and announces it once the parent writes the month back', async () => {
		const { host } = await pressMonth('asked');
		expect(host.monthChanges.map(ymd)).toEqual(['2023-5-1']);
		expect(host.focusChanges.map(ymd)).toEqual(['2023-5-20']);
		expect(text(one('[brnCalendarLabel]'))).toBe('2023-5');
		expect(document.activeElement).toBe(tabbable());
		expect(text(tabbable())).toBe('20');
	});

	it('focuses the day it still shows while the parent does not answer, then moves to the asked day', async () => {
		const { host, update } = await pressMonth('none');
		expect(host.monthChanges.map(ymd)).toEqual(['2023-5-1']);
		expect(host.focusChanges.map(ymd)).toEqual([]);
		expect(text(one('[brnCalendarLabel]'))).toBe('2023-1');
		expect(text(tabbable())).toBe('20');
		expect(document.activeElement).toBe(tabbable());
		expect(document.activeElement).not.toBe(document.body);
		host.month.set(at(2023, 5, 1));
		await update();
		expect(host.focusChanges.map(ymd)).toEqual(['2023-5-20']);
		expect(text(one('[brnCalendarLabel]'))).toBe('2023-5');
		expect(document.activeElement).toBe(tabbable());
	});

	it('focuses the tab stop of the month the parent writes instead and announces that day', async () => {
		const { host } = await pressMonth('march');
		expect(host.monthChanges.map(ymd)).toEqual(['2023-5-1']);
		expect(host.focusChanges.map(ymd)).toEqual(['2023-3-20']);
		expect(text(one('[brnCalendarLabel]'))).toBe('2023-3');
		expect(document.activeElement).toBe(tabbable());
		expect(text(tabbable())).toBe('20');
	});
});
