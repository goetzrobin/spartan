import { InjectionToken, type ValueProvider, inject } from '@angular/core';
import { brnIsoDay } from '@spartan-ng/brain/core/pure';
import { type BrnDateAdapter, BrnDateAdapterToken, type BrnDateUnits, type BrnDuration } from './date-adapter';
import { BrnNativeDateAdapter } from './native-date-adapter';
import { BrnUtcDateAdapter } from './utc-date-adapter';

interface BrnWallTime {
	readonly year: number;
	readonly month: number;
	readonly day: number;
	readonly hour: number;
	readonly minute: number;
	readonly second: number;
	readonly millisecond: number;
}

const INVALID_WALL: BrnWallTime = Object.freeze({
	year: Number.NaN,
	month: Number.NaN,
	day: Number.NaN,
	hour: Number.NaN,
	minute: Number.NaN,
	second: Number.NaN,
	millisecond: Number.NaN,
});

const DAY_MS = 24 * 60 * 60 * 1000;
const SECOND_MS = 1000;
const MINUTE_MS = 60 * SECOND_MS;
const HOUR_MS = 60 * MINUTE_MS;

function utcOf(wall: BrnWallTime): number {
	const date = new Date(0);
	date.setUTCFullYear(wall.year, wall.month, wall.day);
	date.setUTCHours(wall.hour, wall.minute, wall.second, wall.millisecond);
	return date.getTime();
}

export class BrnZonedDateAdapter implements BrnDateAdapter<Date> {
	public readonly timeZone: string;
	private readonly _format: Intl.DateTimeFormat;

	constructor(timeZone: string) {
		this.timeZone = timeZone;
		this._format = new Intl.DateTimeFormat('en-US', {
			timeZone,
			hourCycle: 'h23',
			era: 'short',
			year: 'numeric',
			month: 'numeric',
			day: 'numeric',
			hour: 'numeric',
			minute: 'numeric',
			second: 'numeric',
		});
	}

	create(values: BrnDateUnits): Date {
		return this._fromWall(this._withUnits(this._wall(Date.now()), values));
	}

	now(): Date {
		return new Date(Date.now());
	}

	set(date: Date, values: BrnDateUnits): Date {
		return this._fromWall(this._withUnits(this._wall(date.getTime()), values), this._offset(date.getTime()));
	}

	add(date: Date, duration: BrnDuration): Date {
		return this._shift(date, duration, 1);
	}

	subtract(date: Date, duration: BrnDuration): Date {
		return this._shift(date, duration, -1);
	}

	compare(a: Date, b: Date): number {
		const diff = a.getTime() - b.getTime();
		if (diff === 0) return 0;
		return diff > 0 ? 1 : -1;
	}

	isEqual(a: Date, b: Date): boolean {
		return a.getTime() === b.getTime();
	}

	isBefore(a: Date, b: Date): boolean {
		return a.getTime() < b.getTime();
	}

	isAfter(a: Date, b: Date): boolean {
		return a.getTime() > b.getTime();
	}

	isSameDay(a: Date, b: Date): boolean {
		return this.isSameMonth(a, b) && this.getDate(a) === this.getDate(b);
	}

	isSameMonth(a: Date, b: Date): boolean {
		return this.isSameYear(a, b) && this.getMonth(a) === this.getMonth(b);
	}

	isSameYear(a: Date, b: Date): boolean {
		return this.getYear(a) === this.getYear(b);
	}

	getYear(date: Date): number {
		return this._wall(date.getTime()).year;
	}

	getMonth(date: Date): number {
		return this._wall(date.getTime()).month;
	}
	monthsInYear(_date: Date): number {
		return 12;
	}

	getIsoDay(date: Date): string | null {
		if (Number.isNaN(date.getTime())) return null;
		const wall = this._wall(date.getTime());
		return brnIsoDay(wall.year, wall.month + 1, wall.day);
	}

	supportedDates(): null {
		return null;
	}

	getDate(date: Date): number {
		return this._wall(date.getTime()).day;
	}

	getDay(date: Date): number {
		const wall = this._wall(date.getTime());
		return new Date(utcOf({ ...wall, hour: 0, minute: 0, second: 0, millisecond: 0 })).getUTCDay();
	}

	getHours(date: Date): number {
		return this._wall(date.getTime()).hour;
	}

	getMinutes(date: Date): number {
		return this._wall(date.getTime()).minute;
	}

	getSeconds(date: Date): number {
		return this._wall(date.getTime()).second;
	}

	getMilliseconds(date: Date): number {
		return this._wall(date.getTime()).millisecond;
	}

	getTime(date: Date): number {
		return date.getTime();
	}

	startOfMonth(date: Date): Date {
		const wall = this._wall(date.getTime());
		return this._startOf({ ...wall, day: 1 });
	}

	endOfMonth(date: Date): Date {
		const wall = this._wall(date.getTime());
		return new Date(this._startOf({ ...wall, month: wall.month + 1, day: 1 }).getTime() - 1);
	}

	startOfDay(date: Date): Date {
		return this._startOf(this._wall(date.getTime()));
	}

	endOfDay(date: Date): Date {
		const wall = this._wall(date.getTime());
		return new Date(this._startOf({ ...wall, day: wall.day + 1 }).getTime() - 1);
	}

	private _startOf(wall: BrnWallTime): Date {
		return this._fromWall({ ...wall, hour: 0, minute: 0, second: 0, millisecond: 0 });
	}

	private _shift(date: Date, duration: BrnDuration, sign: 1 | -1): Date {
		const elapsed =
			(duration.hours ?? 0) * HOUR_MS +
			(duration.minutes ?? 0) * MINUTE_MS +
			(duration.seconds ?? 0) * SECOND_MS +
			(duration.milliseconds ?? 0);
		const calendar = (duration.years ?? 0) !== 0 || (duration.months ?? 0) !== 0 || (duration.days ?? 0) !== 0;
		if (!calendar) return new Date(date.getTime() + sign * elapsed);
		const wall = this._wall(date.getTime());
		const moved = this._fromWall(
			{
				...wall,
				year: wall.year + sign * (duration.years ?? 0),
				month: wall.month + sign * (duration.months ?? 0),
				day: wall.day + sign * (duration.days ?? 0),
			},
			this._offset(date.getTime()),
		);
		return new Date(moved.getTime() + sign * elapsed);
	}

	private _withUnits(wall: BrnWallTime, values: BrnDateUnits): BrnWallTime {
		return {
			year: values.year ?? wall.year,
			month: values.month ?? wall.month,
			day: values.day ?? wall.day,
			hour: values.hour ?? wall.hour,
			minute: values.minute ?? wall.minute,
			second: values.second ?? wall.second,
			millisecond: values.millisecond ?? wall.millisecond,
		};
	}

	private _wall(time: number): BrnWallTime {
		if (Number.isNaN(time)) return INVALID_WALL;
		const parts = this._format.formatToParts(new Date(time));
		const part = (type: Intl.DateTimeFormatPartTypes): number =>
			Number(parts.find((each) => each.type === type)?.value ?? 0);
		const era = parts.find((each) => each.type === 'era')?.value;
		const year = part('year');
		return {
			year: era === 'BC' ? 1 - year : year,
			month: part('month') - 1,
			day: part('day'),
			hour: part('hour'),
			minute: part('minute'),
			second: part('second'),
			millisecond: ((time % SECOND_MS) + SECOND_MS) % SECOND_MS,
		};
	}

	private _offset(time: number): number {
		return utcOf(this._wall(time)) - time;
	}

	private _fromWall(wall: BrnWallTime, preferred: number | null = null): Date {
		const local = utcOf(wall);
		const before = this._offset(local - DAY_MS);
		const after = this._offset(local + DAY_MS);
		const matches = [local - before, local - after]
			.filter((time) => utcOf(this._wall(time)) === local)
			.sort((a, b) => a - b);
		const kept = preferred === null ? undefined : matches.find((time) => time === local - preferred);
		return new Date(kept ?? matches[0] ?? local - before);
	}
}

export function provideZonedDateAdapter(timeZone: string): ValueProvider {
	return { provide: BrnDateAdapterToken, useValue: new BrnZonedDateAdapter(timeZone) };
}

export type BrnDateAdapterInZone<T> = (timeZone: string) => BrnDateAdapter<T>;

const zonedDateAdapterInZone: BrnDateAdapterInZone<Date> = (timeZone: string) => new BrnZonedDateAdapter(timeZone);

export const BrnDateAdapterInZoneToken = new InjectionToken<BrnDateAdapterInZone<unknown>>(
	'BrnDateAdapterInZoneToken',
	{
		providedIn: 'root',
		factory: () => zonedDateAdapterInZone,
	},
);

function worksOnDate(adapter: unknown): boolean {
	return (
		adapter === null ||
		adapter instanceof BrnNativeDateAdapter ||
		adapter instanceof BrnUtcDateAdapter ||
		adapter instanceof BrnZonedDateAdapter
	);
}

export function injectDateAdapterInZone<T>(): BrnDateAdapterInZone<T> {
	const inZone = inject(BrnDateAdapterInZoneToken) as BrnDateAdapterInZone<T>;
	if (inZone !== zonedDateAdapterInZone || worksOnDate(inject(BrnDateAdapterToken, { optional: true }))) return inZone;
	return (timeZone: string): BrnDateAdapter<T> => {
		throw new Error(
			`A time zone (${timeZone}) needs a date adapter in that zone: the provided date adapter does not work on Date, so provide one with provideDateAdapterInZone.`,
		);
	};
}

export function provideDateAdapterInZone<T>(inZone: BrnDateAdapterInZone<T>): ValueProvider {
	return { provide: BrnDateAdapterInZoneToken, useValue: inZone };
}
