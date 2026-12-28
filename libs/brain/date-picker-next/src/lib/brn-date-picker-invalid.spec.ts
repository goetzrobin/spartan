import { signal } from '@angular/core';
import { By } from '@angular/platform-browser';
import type { BrnCalendarValue } from '@spartan-ng/brain/calendar-next';
import { BrnDateAdapterToken, BrnNativeDateAdapter } from '@spartan-ng/brain/date-time';
import { BrnFormControl } from '@spartan-ng/brain/form-control-next';
import { render } from '@testing-library/angular';
import { BrnDatePickerImports } from '../index';
import { BrnDatePicker } from './brn-date-picker';

const bad = new Date(Number.NaN);
const ok = new Date(2025, 5, 10, 9, 30);

const native = new BrnNativeDateAdapter();
const comparesInvalidAsEqual = Object.assign(Object.create(native) as BrnNativeDateAdapter, {
	isEqual: (a: Date, b: Date) => Number.isNaN(a.getTime()) || Number.isNaN(b.getTime()) || a.getTime() === b.getTime(),
});

describe.each([
	['the native adapter', native],
	['an adapter that takes an invalid date for equal to any other', comparesInvalidAsEqual],
])('a date picker after the app corrects an invalid value, %s', (_adapter, dates) => {
	it.each<[string, string, BrnCalendarValue<Date>, BrnCalendarValue<Date>]>([
		['one date to none', 'single', bad, null],
		['one date to a good one', 'single', bad, ok],
		['a list to its good dates', 'multiple', [bad, ok], [ok]],
		['a range to its good end', 'range', { start: ok, end: bad }, { start: ok, end: null }],
	])('holds the corrected one: %s', async (_name, mode, invalid, corrected) => {
		const value = signal(invalid);
		const { fixture } = await render('<div brnDatePicker [mode]="mode" [value]="value()"></div>', {
			imports: [...BrnDatePickerImports],
			providers: [{ provide: BrnDateAdapterToken, useValue: dates }],
			componentProperties: { mode, value },
		});
		const { injector } = fixture.debugElement.query(By.directive(BrnDatePicker));
		const control = injector.get<BrnFormControl<BrnCalendarValue<Date>>>(BrnFormControl);
		expect(control.value()).toEqual(invalid);
		value.set(corrected);
		await fixture.whenStable();
		expect(control.value()).toEqual(corrected);
	});
});
