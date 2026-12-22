import { BrnNativeDateAdapter } from '@spartan-ng/brain/date-time';
import type { BrnCalendarContext } from './model/brn-calendar-model';

export const nativeDates = new BrnNativeDateAdapter();

export function nativeContext(overrides: Partial<BrnCalendarContext<Date>> = {}): BrnCalendarContext<Date> {
	return {
		dates: nativeDates,
		today: new Date(2023, 0, 1),
		defaultFocused: null,
		month: null,
		min: null,
		max: null,
		navStart: null,
		navEnd: null,
		supported: null,
		dateDisabled: () => false,
		dateHidden: () => false,
		showOutsideDays: true,
		modifiers: {},
		timeZone: null,
		weekStartsOn: 0,
		homeEndScope: 'week',
		tabStop: 'first-day',
		monthPickFocus: 'stay',
		numberOfMonths: 1,
		pagedNavigation: false,
		fixedWeeks: false,
		disableNavigation: false,
		disabled: false,
		preserveTime: false,
		readOnly: false,
		selection: { mode: 'single', value: null, required: false },
		...overrides,
	};
}
