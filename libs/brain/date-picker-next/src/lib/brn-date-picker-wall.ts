import type { BrnDateAdapter } from '@spartan-ng/brain/date-time';

export function brnSameWallTime<D>(from: BrnDateAdapter<D>, to: BrnDateAdapter<D>, date: D): D {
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
