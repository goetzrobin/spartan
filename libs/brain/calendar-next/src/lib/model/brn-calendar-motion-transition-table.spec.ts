import {
	brnCalendarCalm,
	brnCalendarEnterMark,
	brnCalendarExitMark,
	type BrnCalendarMotionContext,
	type BrnCalendarMotionEvent,
	type BrnCalendarMotionState,
	nextBrnCalendarMotion,
} from './brn-calendar-motion-model';
import { BRN_CALENDAR_TABLE_STARTS, type CalendarRow } from './brn-calendar-table-fixture.test';

type Row = 'still' | 'sliding after' | 'sliding before';
type Column = 'after' | 'before' | 'after, not animated' | 'after, a day has the focus' | 'ended';

const on: BrnCalendarMotionContext = { animate: true, calm: true };
const states: Record<Row, BrnCalendarMotionState> = {
	still: { kind: 'still' },
	'sliding after': { kind: 'sliding', direction: 'after' },
	'sliding before': { kind: 'sliding', direction: 'before' },
};
const columns: Record<Column, { event: BrnCalendarMotionEvent; context: BrnCalendarMotionContext }> = {
	after: { event: { type: 'month-replaced', direction: 'after' }, context: on },
	before: { event: { type: 'month-replaced', direction: 'before' }, context: on },
	'after, not animated': {
		event: { type: 'month-replaced', direction: 'after' },
		context: { animate: false, calm: true },
	},
	'after, a day has the focus': {
		event: { type: 'month-replaced', direction: 'after' },
		context: { animate: true, calm: false },
	},
	ended: { event: { type: 'no-motion-left' }, context: on },
};
const table: Record<Row, Record<Column, string>> = {
	still: {
		after: 'sliding after | accepted | show-exiting-month after',
		before: 'sliding before | accepted | show-exiting-month before',
		'after, not animated': 'still | ignored | ',
		'after, a day has the focus': 'still | ignored | ',
		ended: 'still | ignored | ',
	},
	'sliding after': {
		after: 'sliding after | ignored | ',
		before: 'sliding after | ignored | ',
		'after, not animated': 'sliding after | ignored | ',
		'after, a day has the focus': 'sliding after | ignored | ',
		ended: 'still | accepted | remove-exiting-month',
	},
	'sliding before': {
		after: 'sliding before | ignored | ',
		before: 'sliding before | ignored | ',
		'after, not animated': 'sliding before | ignored | ',
		'after, a day has the focus': 'sliding before | ignored | ',
		ended: 'still | accepted | remove-exiting-month',
	},
};

const named = (state: BrnCalendarMotionState): string =>
	state.kind === 'still' ? 'still' : `sliding ${state.direction}`;

describe('the slide of a month', () => {
	for (const row of Object.keys(states) as Row[]) {
		it.each(Object.keys(columns) as Column[])(`${row}: %s`, (column) => {
			const { event, context } = columns[column];
			const step = nextBrnCalendarMotion(states[row], event, context);
			const commands = step.commands.map((command) =>
				command.type === 'show-exiting-month' ? `${command.type} ${command.direction}` : command.type,
			);
			expect([named(step.state), step.result, commands.join()].join(' | ')).toBe(table[row][column]);
		});
	}

	it('marks the month that enters and the one that leaves', () => {
		expect(Object.values(states).map(brnCalendarEnterMark)).toEqual([null, 'enter-after', 'enter-before']);
		expect([brnCalendarExitMark('after'), brnCalendarExitMark('before')]).toEqual(['exit-before', 'exit-after']);
	});

	it('runs only while no day has or takes the focus, and not when an untouched calendar follows its value', () => {
		const calm = (controlled: boolean): CalendarRow[] =>
			(Object.keys(BRN_CALENDAR_TABLE_STARTS) as CalendarRow[]).filter((row) =>
				brnCalendarCalm(BRN_CALENDAR_TABLE_STARTS[row], controlled),
			);
		expect(calm(false)).toEqual(['resting', 'resting-asking']);
		expect(calm(true)).toEqual(['pristine', 'resting', 'resting-asking']);
	});
});
