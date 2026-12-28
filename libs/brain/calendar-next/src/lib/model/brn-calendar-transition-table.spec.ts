import { describe, expect, it, test } from 'vitest';
import { commands } from 'vitest/browser';
import { BRN_CALENDAR_TABLE_ACTIVE_ASKING } from './brn-calendar-table-active-asking.test';
import { BRN_CALENDAR_TABLE_ACTIVE } from './brn-calendar-table-active.test';
import { BRN_CALENDAR_TABLE_ARRIVING_ASKING } from './brn-calendar-table-arriving-asking.test';
import { BRN_CALENDAR_TABLE_ARRIVING } from './brn-calendar-table-arriving.test';
import { BRN_CALENDAR_TABLE_BEYOND_ASKING } from './brn-calendar-table-beyond-asking.test';
import { BRN_CALENDAR_TABLE_BEYOND } from './brn-calendar-table-beyond.test';
import { BRN_CALENDAR_TABLE_COLUMNS, type CalendarColumn, calendarOutcomeOf } from './brn-calendar-table-columns.test';
import { BRN_CALENDAR_TABLE_EXTEND } from './brn-calendar-table-extend.test';
import { BRN_CALENDAR_TABLE_STARTS, type CalendarRow, calendarRowOf } from './brn-calendar-table-fixture.test';
import { BRN_CALENDAR_TABLE_MONTHS_MOVING } from './brn-calendar-table-months-moving.test';
import { BRN_CALENDAR_TABLE_MONTHS } from './brn-calendar-table-months.test';
import { BRN_CALENDAR_TABLE_MOVING_ASKING } from './brn-calendar-table-moving-asking.test';
import { BRN_CALENDAR_TABLE_MOVING } from './brn-calendar-table-moving.test';
import { BRN_CALENDAR_TABLE_PRISTINE } from './brn-calendar-table-pristine.test';
import { BRN_CALENDAR_TABLE_REACH_ASKING } from './brn-calendar-table-reach-asking.test';
import { BRN_CALENDAR_TABLE_REACH_DAYS } from './brn-calendar-table-reach-days.test';
import { BRN_CALENDAR_TABLE_REACH_PICKING } from './brn-calendar-table-reach-picking.test';
import { BRN_CALENDAR_TABLE_RESTING_ASKING } from './brn-calendar-table-resting-asking.test';
import { BRN_CALENDAR_TABLE_RESTING } from './brn-calendar-table-resting.test';
import { BRN_CALENDAR_TABLE_SETTLED } from './brn-calendar-table-settled.test';
import { BRN_CALENDAR_TABLE_YEARS_MOVING } from './brn-calendar-table-years-moving.test';
import { BRN_CALENDAR_TABLE_YEARS } from './brn-calendar-table-years.test';

const reach = {
	...BRN_CALENDAR_TABLE_REACH_DAYS,
	...BRN_CALENDAR_TABLE_REACH_ASKING,
	...BRN_CALENDAR_TABLE_REACH_PICKING,
};

const settled = BRN_CALENDAR_TABLE_SETTLED;

const table: Record<CalendarRow, Record<CalendarColumn, string>> = {
	pristine: {
		...BRN_CALENDAR_TABLE_PRISTINE,
		...reach.pristine,
		...BRN_CALENDAR_TABLE_EXTEND.pristine,
		...settled.pristine,
	},
	resting: {
		...BRN_CALENDAR_TABLE_RESTING,
		...reach.resting,
		...BRN_CALENDAR_TABLE_EXTEND.resting,
		...settled.resting,
	},
	active: { ...BRN_CALENDAR_TABLE_ACTIVE, ...reach.active, ...BRN_CALENDAR_TABLE_EXTEND.active, ...settled.active },
	arriving: {
		...BRN_CALENDAR_TABLE_ARRIVING,
		...reach.arriving,
		...BRN_CALENDAR_TABLE_EXTEND.arriving,
		...settled.arriving,
	},
	beyond: { ...BRN_CALENDAR_TABLE_BEYOND, ...settled.beyond },
	moving: { ...BRN_CALENDAR_TABLE_MOVING, ...reach.moving, ...BRN_CALENDAR_TABLE_EXTEND.moving, ...settled.moving },
	'resting-asking': {
		...BRN_CALENDAR_TABLE_RESTING_ASKING,
		...reach['resting-asking'],
		...BRN_CALENDAR_TABLE_EXTEND['resting-asking'],
		...settled['resting-asking'],
	},
	'active-asking': {
		...BRN_CALENDAR_TABLE_ACTIVE_ASKING,
		...reach['active-asking'],
		...BRN_CALENDAR_TABLE_EXTEND['active-asking'],
		...settled['active-asking'],
	},
	'arriving-asking': {
		...BRN_CALENDAR_TABLE_ARRIVING_ASKING,
		...reach['arriving-asking'],
		...BRN_CALENDAR_TABLE_EXTEND['arriving-asking'],
		...settled['arriving-asking'],
	},
	'beyond-asking': { ...BRN_CALENDAR_TABLE_BEYOND_ASKING, ...settled['beyond-asking'] },
	'moving-asking': {
		...BRN_CALENDAR_TABLE_MOVING_ASKING,
		...reach['moving-asking'],
		...BRN_CALENDAR_TABLE_EXTEND['moving-asking'],
		...settled['moving-asking'],
	},
	months: { ...BRN_CALENDAR_TABLE_MONTHS, ...reach.months, ...BRN_CALENDAR_TABLE_EXTEND.months, ...settled.months },
	years: { ...BRN_CALENDAR_TABLE_YEARS, ...reach.years, ...BRN_CALENDAR_TABLE_EXTEND.years, ...settled.years },
	'months-moving': {
		...BRN_CALENDAR_TABLE_MONTHS_MOVING,
		...reach['months-moving'],
		...BRN_CALENDAR_TABLE_EXTEND['months-moving'],
		...settled['months-moving'],
	},
	'years-moving': {
		...BRN_CALENDAR_TABLE_YEARS_MOVING,
		...reach['years-moving'],
		...BRN_CALENDAR_TABLE_EXTEND['years-moving'],
		...settled['years-moving'],
	},
};

function declared(source: string, union: string, discriminant: string): string[] {
	const start = source.indexOf(`export type ${union}`);
	if (start === -1) throw new Error(`${union} is not declared in brn-calendar-model.ts`);
	const end = source.indexOf('\n\n', start);
	const block = source.slice(start, end === -1 ? undefined : end);
	const found = [...block.matchAll(new RegExp(`\\b${discriminant}: '([^']+)'`, 'g'))].map((match) => match[1] ?? '');
	return [...new Set(found)].sort();
}

function typeOf(name: string): string {
	return name.split('/')[0] ?? name;
}

describe('calendar transition table', () => {
	for (const row of Object.keys(table) as CalendarRow[]) {
		describe(row, () => {
			for (const column of Object.keys(table[row]) as CalendarColumn[]) {
				test(column, () => {
					expect(calendarOutcomeOf(row, column)).toBe(table[row][column]);
				});
			}
		});
	}

	describe('coverage', () => {
		let stateKinds: string[] = [];
		let eventTypes: string[] = [];

		it('reads the declared kinds and event types', async () => {
			const source = await commands.readFile('calendar-next/src/lib/model/brn-calendar-model.ts');
			stateKinds = declared(source, 'BrnCalendarState', 'kind');
			eventTypes = declared(source, 'BrnCalendarEvent', 'type');
			expect(stateKinds.length).toBeGreaterThan(0);
			expect(eventTypes.length).toBeGreaterThan(0);
		});

		it('has a row for every state kind', () => {
			expect(Object.keys(table).sort()).toEqual(stateKinds);
			expect(
				Object.entries(BRN_CALENDAR_TABLE_STARTS).map(([row, state]) => [
					row,
					typeOf(calendarRowOf(state).split(' ')[0] ?? ''),
				]),
			).toEqual(Object.keys(BRN_CALENDAR_TABLE_STARTS).map((row) => [row, row]));
		});

		it('has a column for every event type, and every row has every column', () => {
			expect([...new Set(Object.keys(BRN_CALENDAR_TABLE_COLUMNS).map(typeOf))].sort()).toEqual(eventTypes);
			for (const row of Object.keys(table) as CalendarRow[]) {
				expect(Object.keys(table[row])).toEqual(Object.keys(BRN_CALENDAR_TABLE_COLUMNS));
			}
		});
	});
});
