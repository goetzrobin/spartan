import type { ValueProvider } from '@angular/core';
import { BrnCalendarSystemDateAdapter } from './calendar-system-date-adapter';
import { type BrnDateAdapter, BrnDateAdapterToken } from './date-adapter';
import { brnHijriCalendar } from './hijri-calendar';
import { BrnNativeDateAdapter } from './native-date-adapter';
import { BrnZonedDateAdapter, provideDateAdapterInZone } from './zoned-date-adapter';

export function brnHijriDateAdapter(civil: BrnDateAdapter<Date>): Required<BrnDateAdapter<Date>> {
	return new BrnCalendarSystemDateAdapter(civil, brnHijriCalendar);
}

export function provideHijriDateAdapter(): ValueProvider[] {
	return [
		{ provide: BrnDateAdapterToken, useValue: brnHijriDateAdapter(new BrnNativeDateAdapter()) },
		provideDateAdapterInZone((timeZone) => brnHijriDateAdapter(new BrnZonedDateAdapter(timeZone))),
	];
}
