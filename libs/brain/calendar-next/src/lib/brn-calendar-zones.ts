import { computed, DestroyRef, inject, type Signal } from '@angular/core';
import { type BrnDateAdapter, injectDateAdapter, injectDateAdapterInZone } from '@spartan-ng/brain/date-time';
import type { BrnCalendarOwner } from './brn-calendar-token';

export interface BrnCalendarZones<D> {
	readonly dates: Signal<BrnDateAdapter<D>>;
	datesIn(zone: string | undefined): BrnDateAdapter<D>;
	watchOwner(changed: (previous: BrnDateAdapter<D>) => void): void;
}

function zoneOf<D>(own: string | undefined, owner: BrnCalendarOwner<D> | null): string | undefined {
	if (owner === null) return own;
	if (own === undefined) return owner.timeZone();
	throw new Error(
		`The calendar of a date picker has its own time zone (${own}). The date picker would show and submit another day than the calendar. ` +
			'Fix: set `timeZone` on the date picker, not on its calendar.',
	);
}

export function injectBrnCalendarZones<D>(
	own: () => string | undefined,
	owner: BrnCalendarOwner<D> | null,
): BrnCalendarZones<D> {
	const adapter = injectDateAdapter<D>();
	const inZone = injectDateAdapterInZone<D>();
	const destroyRef = inject(DestroyRef);
	const datesIn = (zone: string | undefined): BrnDateAdapter<D> => (zone === undefined ? adapter : inZone(zone));
	return {
		dates: computed(() => datesIn(zoneOf(own(), owner))),
		datesIn,
		watchOwner: (changed) => {
			if (owner !== null)
				destroyRef.onDestroy(
					owner.watchTimeZone((previous) => {
						changed(datesIn(previous));
					}),
				);
		},
	};
}
