import { By } from '@angular/platform-browser';
import { BrnFormControl } from '@spartan-ng/brain/form-control-next';
import { render } from '@testing-library/angular';
import { BrnCalendarImports, BrnCalendarRoot } from '../index';
import { at, dayButton, days, label, renderCalendar, text } from './brn-calendar-host.test';
import type { BrnCalendarMode, BrnCalendarValue } from './model/brn-calendar-selection';

const bad = new Date(Number.NaN);
const june = (day: number): Date => at(2025, 6, day);
const picked = (): HTMLButtonElement[] => days().filter((day) => day.hasAttribute('data-selected'));

function calendarOf(mode: BrnCalendarMode, value: BrnCalendarValue<Date>) {
	return renderCalendar((host) => {
		host.mode.set(mode);
		host.value.set(value);
		host.today.set(june(15));
		host.defaultFocusedDate.set(undefined);
	});
}

describe('a calendar whose value holds an invalid date', () => {
	it('gives the picked day only: one date', async () => {
		const { host } = await calendarOf('single', bad);
		dayButton(20).click();
		expect(host.details.at(-1)?.value).toEqual(june(20));
	});

	it('leaves it out of the next list', async () => {
		const { host } = await calendarOf('multiple', [bad, june(10)]);
		dayButton(20).click();
		expect(host.details.at(-1)?.value).toEqual([june(10), june(20)]);
	});

	it('extends the good end of a range', async () => {
		const { host } = await calendarOf('range', { start: june(10), end: bad });
		dayButton(20).click();
		expect(host.details.at(-1)?.value).toEqual({ start: june(10), end: june(20) });
	});

	it('shows nothing as picked once a valid date becomes invalid', async () => {
		const { host, update } = await calendarOf('single', june(10));
		expect(picked()).toHaveLength(1);
		host.value.set(bad);
		await update();
		expect(picked()).toHaveLength(0);
		expect(text(label())).toBe('June 2025');
	});
});

describe('a calendar that starts with an invalid date', () => {
	it.each<[string, BrnCalendarMode, () => BrnCalendarValue<Date>]>([
		['one date', 'single', () => new Date(Number.NaN)],
		['a list', 'multiple', () => [new Date(Number.NaN), june(10)]],
		['a range', 'range', () => ({ start: june(10), end: new Date(Number.NaN) })],
	])('is not changed, also when the app gives a new invalid date each time: %s', async (_name, mode, invalid) => {
		const { fixture, host, update } = await calendarOf(mode, invalid());
		const { injector } = fixture.debugElement.query(By.directive(BrnCalendarRoot));
		const control = injector.get(BrnFormControl);
		expect(control.dirty()).toBe(false);
		for (let turn = 0; turn < 3; turn += 1) {
			host.value.set(invalid());
			await update();
		}
		expect(control.dirty()).toBe(false);
		expect(host.details).toHaveLength(0);
		dayButton(20).click();
		await update();
		expect(host.details).toHaveLength(1);
	});
});

describe('a calendar after the app corrects an invalid value', () => {
	it.each<[string, BrnCalendarMode, BrnCalendarValue<Date>, BrnCalendarValue<Date>]>([
		['one date to none', 'single', bad, null],
		['a list to its good dates', 'multiple', [bad, june(10)], [june(10)]],
		['a range to its good end', 'range', { start: june(10), end: bad }, { start: june(10), end: null }],
	])('holds the corrected one: %s', async (_name, mode, invalid, corrected) => {
		const { fixture, host, update } = await calendarOf(mode, invalid);
		const root = fixture.debugElement.query(By.directive(BrnCalendarRoot)).injector.get(BrnCalendarRoot);
		expect(root.value()).toEqual(invalid);
		host.value.set(corrected);
		await update();
		expect(root.value()).toEqual(corrected);
	});
});

describe('a calendar after the app corrects an invalid month', () => {
	it.each(['month', 'defaultFocusedDate'] as const)('shows the corrected one: %s', async (name) => {
		const { fixture, host, update } = await renderCalendar((created) => {
			created.today.set(june(15));
			created.defaultFocusedDate.set(undefined);
		});
		host[name].set(bad);
		expect(() => fixture.detectChanges()).toThrow(new RegExp(`\`${name}\` is an invalid date`));
		host[name].set(at(2025, 9, 1));
		await update();
		expect(text(label())).toBe('September 2025');
	});
});

describe('a modifier whose dates are not there yet', () => {
	it.each([undefined, null])('marks no day: %s', async (missing) => {
		await render(
			'<div brnCalendarRoot [modifiers]="modifiers"><table brnCalendarGrid #grid="brnCalendarGrid">' +
				'@for (day of grid.weeks()[1]; track $index) {<td [brnCalendarCell]="day"><button [brnCalendarDay]="day"></button></td>}' +
				'</table></div>',
			{ imports: [...BrnCalendarImports], componentProperties: { modifiers: { booked: missing } } },
		);
		expect(days()).toHaveLength(7);
		expect(days().filter((day) => day.hasAttribute('data-modifiers'))).toHaveLength(0);
	});
});

describe('a part of the calendar with a month of its own', () => {
	it.each([
		['the grid', '<table brnCalendarGrid [month]="month"></table>'],
		['the label', '<div brnCalendarLabel [month]="month"></div>'],
		[
			'the month select',
			'<select brnCalendarMonthSelect [month]="month" #part="brnCalendarMonthSelect">{{ part.value() }}</select>',
		],
		[
			'the year select',
			'<select brnCalendarYearSelect [month]="month" #part="brnCalendarYearSelect">{{ part.value() }}</select>',
		],
	])('names the input when the month is invalid: %s', async (_name, part) => {
		const shown = (month: Date | null) =>
			render(`<div brnCalendarRoot>${part}</div>`, {
				imports: [...BrnCalendarImports],
				componentProperties: { month },
			});
		await expect(shown(bad)).rejects.toThrow(/`month` is an invalid date.*Fix: /);
	});
});
