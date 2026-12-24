import { InjectionToken } from '@angular/core';
import type { BrnCalendarDateDisabled, BrnCalendarDateHidden } from '@spartan-ng/brain/calendar-next';
import type { BrnDatePickerFormat, BrnDatePickerParse } from './brn-date-picker-config';
import type { BrnDatePickerMode } from './brn-date-picker-selection';
import type { BrnDatePickerOutOfRange } from './model/brn-date-picker-text-model';

export interface BrnDatePickerOptions<D> {
	timeZone(): string | undefined;
	mode(): BrnDatePickerMode;
	minSelected(): number | undefined;
	maxSelected(): number | undefined;
	excludeDisabled(): boolean;
	displaySeparator(): string;
	editSeparator(): string;
	closeOnSelect(): boolean;
	openOnClick(): boolean;
	outOfRange(): BrnDatePickerOutOfRange;
	displayFormat(): BrnDatePickerFormat<D>;
	editFormat(): BrnDatePickerFormat<D>;
	parse(): BrnDatePickerParse<D>;
	min(): D | undefined;
	max(): D | undefined;
	startMonth(): D | undefined;
	endMonth(): D | undefined;
	dateDisabled(): BrnCalendarDateDisabled<D> | undefined;
	dateHidden(): BrnCalendarDateHidden<D> | undefined;
}

export const BRN_DATE_PICKER_OPTIONS = new InjectionToken<BrnDatePickerOptions<unknown>>('BrnDatePickerOptions');
