import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { BrnCalendarImports, BrnCalendarRoot } from '../index';
import { at, next, settle } from './brn-calendar-host.test';

const MONTH = new Intl.DateTimeFormat('en-US', { month: 'short' });

@Component({
	selector: 'brn-test-calendar-selects',
	imports: [BrnCalendarImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnCalendarRoot
			#calendar="brnCalendarRoot"
			[numberOfMonths]="numberOfMonths()"
			[defaultFocusedDate]="defaultFocusedDate()"
			[dateDisabled]="dateDisabled()"
			[today]="today()"
			[min]="min()"
			[max]="max()"
			[disabled]="disabled()"
		>
			<button brnCalendarNextMonth>next</button>
			@for (month of calendar.months(); track $index) {
				<select brnCalendarMonthSelect #months="brnCalendarMonthSelect" data-testid="month" [month]="month">
					@for (option of months.options(); track option.value) {
						<option [value]="option.value" [selected]="option.selected" [disabled]="option.disabled">
							{{ name(option.month) }}
						</option>
					}
				</select>
				<select
					brnCalendarYearSelect
					#years="brnCalendarYearSelect"
					data-testid="year"
					[month]="month"
					[yearsAfter]="yearsAfter()"
				>
					@for (option of years.options(); track option.value) {
						<option [value]="option.value" [selected]="option.selected" [disabled]="option.disabled">
							{{ option.value }}
						</option>
					}
				</select>
			}
		</div>
	`,
})
class BrnTestCalendarSelects {
	public readonly numberOfMonths = signal(2);
	public readonly defaultFocusedDate = signal(at(2026, 6, 10));
	public readonly today = signal(at(2025, 6, 10));
	public readonly dateDisabled = signal<((date: Date) => boolean) | undefined>(undefined);
	public readonly min = signal<Date | undefined>(undefined);
	public readonly max = signal<Date | undefined>(undefined);
	public readonly disabled = signal(false);
	public readonly yearsAfter = signal<number | undefined>(undefined);
	public readonly calendar = viewChild.required<BrnCalendarRoot<Date>>('calendar');

	protected name(month: Date): string {
		return MONTH.format(month);
	}
}

async function renderSelects(configure: (host: BrnTestCalendarSelects) => void = () => undefined) {
	const fixture = TestBed.createComponent(BrnTestCalendarSelects);
	configure(fixture.componentInstance);
	await settle(fixture);
	const host = fixture.componentInstance;
	const selects = (kind: 'month' | 'year'): HTMLSelectElement[] =>
		Array.from(document.querySelectorAll<HTMLSelectElement>(`select[data-testid="${kind}"]`));
	const select = (kind: 'month' | 'year', index: number): HTMLSelectElement => {
		const found = selects(kind)[index];
		if (found === undefined) throw new Error(`no ${kind} select at position ${index}`);
		return found;
	};
	const choose = async (kind: 'month' | 'year', index: number, value: number): Promise<void> => {
		const target = select(kind, index);
		target.value = String(value);
		target.dispatchEvent(new Event('change', { bubbles: true }));
		await settle(fixture);
	};
	const displayed = (): number[][] =>
		host
			.calendar()
			.months()
			.map((month) => [month.getFullYear(), month.getMonth()]);
	return { fixture, host, select, choose, displayed, update: () => settle(fixture) };
}

const closed = (date: Date): boolean => date.getMonth() === 8 || date.getFullYear() === 2027;

describe('BrnCalendarYearSelect (1.x BrnCalendarI18nService years)', () => {
	it('should set years to 100 years in the past and 10 years in the future relative to the current date [old-cal-20]', async () => {
		const { select } = await renderSelects((host) => {
			host.today.set(at(2025, 6, 10));
			host.defaultFocusedDate.set(at(2025, 6, 10));
			host.yearsAfter.set(10);
		});
		const years = Array.from(select('year', 0).options).map((option) => Number(option.value));
		expect(years).toHaveLength(111);
		expect(years[0]).toBe(1925);
		expect(years.at(-1)).toBe(2035);
	});
});

describe('BrnCalendarMonthSelect and BrnCalendarYearSelect (1.x BrnCalendarRange numberOfMonths)', () => {
	it('shows a month at a given offset [old-cal-28]', async () => {
		const { choose, displayed } = await renderSelects((host) => host.defaultFocusedDate.set(at(2026, 11, 10)));
		expect(displayed()).toEqual([
			[2026, 10],
			[2026, 11],
		]);
		await choose('month', 0, 4);
		expect(displayed()).toEqual([
			[2026, 4],
			[2026, 5],
		]);
	});

	it('keeps the selected month at the position of its select [old-cal-29]', async () => {
		const { choose, displayed, select } = await renderSelects((host) => host.dateDisabled.set(closed));
		await choose('month', 1, 9);
		expect(displayed()).toEqual([
			[2026, 8],
			[2026, 9],
		]);
		expect(select('month', 1).value).toBe('9');
		expect(select('month', 0).value).toBe('8');
	});

	it('does not move the displayed months when the selected month is rejected [old-cal-30]', async () => {
		const { choose, displayed, select } = await renderSelects((host) => host.dateDisabled.set(closed));
		await choose('month', 1, 8);
		expect(displayed()).toEqual([
			[2026, 5],
			[2026, 6],
		]);
		expect(select('month', 1).value).toBe('6');
		expect(select('month', 1).selectedOptions[0]?.textContent?.trim()).toBe('Jul');
	});

	it('does not move the displayed months when the selected year is rejected [old-cal-31]', async () => {
		const { choose, displayed, select } = await renderSelects((host) => {
			host.dateDisabled.set(closed);
			host.today.set(at(2026, 6, 10));
			host.yearsAfter.set(10);
		});
		await choose('year', 1, 2027);
		expect(displayed()).toEqual([
			[2026, 5],
			[2026, 6],
		]);
		expect(select('year', 1).value).toBe('2026');
	});
});

describe('BrnCalendarMonthSelect and BrnCalendarYearSelect', () => {
	it('shows the month and the year of its own grid and follows the next month button', async () => {
		const { select, update } = await renderSelects();
		expect([select('month', 0).value, select('month', 1).value]).toEqual(['5', '6']);
		expect([select('year', 0).value, select('year', 1).value]).toEqual(['2026', '2026']);
		next().click();
		await update();
		expect([select('month', 0).value, select('month', 1).value]).toEqual(['6', '7']);
		next().click();
		await update();
		expect([select('month', 0).value, select('month', 1).value]).toEqual(['7', '8']);
	});

	it('moves to the picked year and keeps the day of the focused date', async () => {
		const { choose, displayed, host } = await renderSelects();
		await choose('year', 0, 2024);
		expect(displayed()).toEqual([
			[2024, 5],
			[2024, 6],
		]);
		expect(host.calendar().focusedDate()).toEqual(at(2024, 6, 10));
	});

	it('keeps a shown year outside the span among the options', async () => {
		const { select } = await renderSelects((host) => host.defaultFocusedDate.set(at(2040, 1, 10)));
		const years = Array.from(select('year', 0).options).map((option) => Number(option.value));
		expect(years[0]).toBe(1925);
		expect(years.at(-1)).toBe(2040);
		expect(select('year', 0).value).toBe('2040');
	});

	it('disables the months and years that lie wholly outside min and max', async () => {
		const { select } = await renderSelects((host) => {
			host.yearsAfter.set(10);
			host.min.set(at(2026, 3, 15));
			host.max.set(at(2027, 2, 1));
		});
		const months = Array.from(select('month', 0).options);
		expect(months.filter((option) => option.disabled).map((option) => option.value)).toEqual(['0', '1']);
		const years = Array.from(select('year', 0).options);
		expect(years.filter((option) => !option.disabled).map((option) => option.value)).toEqual(['2026', '2027']);
	});

	it('shows the nearest month inside min and max when the picked year leaves them', async () => {
		const { choose, displayed, select } = await renderSelects((host) => {
			host.yearsAfter.set(10);
			host.min.set(at(2026, 3, 15));
			host.max.set(at(2027, 2, 1));
		});
		await choose('year', 0, 2027);
		expect(displayed()).toEqual([
			[2027, 1],
			[2027, 2],
		]);
		expect(select('year', 0).value).toBe('2027');
		expect(select('month', 0).value).toBe('1');
	});

	it('is disabled with the calendar and then ignores a change', async () => {
		const { select, choose, displayed } = await renderSelects((host) => host.disabled.set(true));
		expect(select('month', 0).disabled).toBe(true);
		expect(select('year', 0).hasAttribute('data-disabled')).toBe(true);
		await choose('month', 0, 0);
		expect(displayed()).toEqual([
			[2026, 5],
			[2026, 6],
		]);
		expect(select('month', 0).value).toBe('5');
	});
});
