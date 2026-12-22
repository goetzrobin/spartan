import type { ValueProvider } from '@angular/core';
import { BrnCalendarSystemDateAdapter } from './calendar-system-date-adapter';
import { type BrnDateAdapter, BrnDateAdapterToken } from './date-adapter';
import { brnHebrewCalendar } from './hebrew-calendar';
import { BrnNativeDateAdapter } from './native-date-adapter';
import { BrnZonedDateAdapter, provideDateAdapterInZone } from './zoned-date-adapter';

export function brnHebrewDateAdapter(civil: BrnDateAdapter<Date>): Required<BrnDateAdapter<Date>> {
	return new BrnCalendarSystemDateAdapter(civil, brnHebrewCalendar);
}

export function provideHebrewDateAdapter(): ValueProvider[] {
	return [
		{ provide: BrnDateAdapterToken, useValue: brnHebrewDateAdapter(new BrnNativeDateAdapter()) },
		provideDateAdapterInZone((timeZone) => brnHebrewDateAdapter(new BrnZonedDateAdapter(timeZone))),
	];
}
