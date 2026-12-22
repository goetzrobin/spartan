import type { BrnDateAdapter } from '@spartan-ng/brain/date-time';

export function brnSameWallTime<D>(from: BrnDateAdapter<D>, to: BrnDateAdapter<D>, date: D): D {
	if (Math.abs(from.getYear(date) - to.getYear(date)) > 1) {
		throw new Error(
			`The date adapter and the one for the time zone count different years (${from.getYear(date)} and ${to.getYear(date)}). ` +
				'The picked day would become a day of another year. ' +
				'Fix: provide the adapter for a time zone with `provideDateAdapterInZone`.',
		);
	}
	return to.create({
		year: from.getYear(date),
		month: from.getMonth(date),
		day: from.getDate(date),
		hour: from.getHours(date),
		minute: from.getMinutes(date),
		second: from.getSeconds(date),
		millisecond: from.getMilliseconds(date),
	});
}

export function brnSameWallDay<D>(from: BrnDateAdapter<D>, to: BrnDateAdapter<D>, date: D): D {
	const wall = brnSameWallTime(from, to, date);
	return from.compare(date, from.startOfDay(date)) === 0 ? to.startOfDay(wall) : wall;
}

export function brnSameWallDate<D>(from: BrnDateAdapter<D>, date: D, to: BrnDateAdapter<D>, wall: D): boolean {
	return (
		from.getDate(date) === to.getDate(wall) &&
		from.getMonth(date) === to.getMonth(wall) &&
		from.getYear(date) === to.getYear(wall)
	);
}
