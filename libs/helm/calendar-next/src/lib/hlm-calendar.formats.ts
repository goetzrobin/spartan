import { computed, type Signal } from '@angular/core';
import type { HlmCalendarTextSettings } from './hlm-calendar.token';

const UTC = 'UTC';

export interface HlmCalendarFormats {
	readonly caption: Intl.DateTimeFormat;
	readonly month: Intl.DateTimeFormat;
	readonly long: Intl.DateTimeFormat;
	readonly header: Intl.DateTimeFormat;
	readonly day: Intl.DateTimeFormat;
}

export function hlmCalendarFormats(settings: HlmCalendarTextSettings): Signal<HlmCalendarFormats> {
	return computed(() => {
		const locale = settings.locale();
		return {
			caption: new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric', timeZone: UTC }),
			month: new Intl.DateTimeFormat(locale, { month: 'short', timeZone: UTC }),
			long: new Intl.DateTimeFormat(locale, { weekday: 'long', timeZone: UTC }),
			header: new Intl.DateTimeFormat(locale, {
				weekday: settings.weekdayFormat() === 'narrow' ? 'narrow' : 'short',
				timeZone: UTC,
			}),
			day: new Intl.DateTimeFormat(locale, { dateStyle: 'full', timeZone: UTC }),
		};
	});
}
