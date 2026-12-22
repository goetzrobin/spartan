import type { ValueProvider } from '@angular/core';
import { brnBuddhistCalendar } from './buddhist-calendar';
import { BrnCalendarSystemDateAdapter } from './calendar-system-date-adapter';
import { type BrnDateAdapter, BrnDateAdapterToken } from './date-adapter';
import { BrnNativeDateAdapter } from './native-date-adapter';
import { BrnZonedDateAdapter, provideDateAdapterInZone } from './zoned-date-adapter';

export function brnBuddhistDateAdapter(civil: BrnDateAdapter<Date>): Required<BrnDateAdapter<Date>> {
	return new BrnCalendarSystemDateAdapter(civil, brnBuddhistCalendar);
}

export function provideBuddhistDateAdapter(): ValueProvider[] {
	return [
		{ provide: BrnDateAdapterToken, useValue: brnBuddhistDateAdapter(new BrnNativeDateAdapter()) },
		provideDateAdapterInZone((timeZone) => brnBuddhistDateAdapter(new BrnZonedDateAdapter(timeZone))),
	];
}
