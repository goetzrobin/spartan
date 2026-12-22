import type { ValueProvider } from '@angular/core';
import { BrnCalendarSystemDateAdapter } from './calendar-system-date-adapter';
import { type BrnDateAdapter, BrnDateAdapterToken } from './date-adapter';
import { brnEthiopicCalendar } from './ethiopic-calendar';
import { BrnNativeDateAdapter } from './native-date-adapter';
import { BrnZonedDateAdapter, provideDateAdapterInZone } from './zoned-date-adapter';

export function brnEthiopicDateAdapter(civil: BrnDateAdapter<Date>): Required<BrnDateAdapter<Date>> {
	return new BrnCalendarSystemDateAdapter(civil, brnEthiopicCalendar);
}

export function provideEthiopicDateAdapter(): ValueProvider[] {
	return [
		{ provide: BrnDateAdapterToken, useValue: brnEthiopicDateAdapter(new BrnNativeDateAdapter()) },
		provideDateAdapterInZone((timeZone) => brnEthiopicDateAdapter(new BrnZonedDateAdapter(timeZone))),
	];
}
