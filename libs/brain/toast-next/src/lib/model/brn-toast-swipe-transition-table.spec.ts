import { describe, expect, it } from 'vitest';
import { type BrnToastSwipeEvent, type BrnToastSwipeState, brnToastSwipeUpdate } from './brn-toast-swipe';
import { describeSwipe, move, press, release, run, swipeContext } from './brn-toast-swipe-fixture.test';

const rows = {
	idle: () => run([]).state,
	pressed: () => run([press()]).state,
	swiping: () => run([press(), move(0, 1, 0, 1), move(0, 50, 0, 49)]).state,
	cancelled: () => run([press(), move(0, 1, 0, 1), move(0, 50, 0, 49), move(0, 38, 0, -12)], ['down']).state,
	dismissed: () => run([press(), move(0, 1, 0, 1), move(0, 50, 0, 49), release()]).state,
} satisfies Record<string, () => BrnToastSwipeState>;

const columns = {
	'pointer-pressed': press(5, 5, 3),
	'pointer-moved': move(0, 70, 0, 20),
	'pointer-moved/other': move(0, 70, 0, 20, 9),
	'pointer-released': release(),
	'pointer-released/other': release(9),
	'pointer-cancelled': { type: 'pointer-cancelled', pointerId: 1 },
	'pointer-cancelled/other': { type: 'pointer-cancelled', pointerId: 9 },
	'toast-restarted': { type: 'toast-restarted' },
} satisfies Record<string, BrnToastSwipeEvent>;

type Row = keyof typeof rows;
type Column = keyof typeof columns;

const table: Record<Row, Record<Column, string>> = {
	idle: {
		'pointer-pressed': 'tracking#3:pressed:0,0:- | []',
		'pointer-moved': 'idle | []',
		'pointer-moved/other': 'idle | []',
		'pointer-released': 'idle | []',
		'pointer-released/other': 'idle | []',
		'pointer-cancelled': 'idle | []',
		'pointer-cancelled/other': 'idle | []',
		'toast-restarted': 'idle | []',
	},
	pressed: {
		'pointer-pressed': 'tracking#3:pressed:0,0:- | []',
		'pointer-moved': 'tracking#1:moving:0,0:- | []',
		'pointer-moved/other': 'tracking#1:pressed:0,0:- | []',
		'pointer-released': 'idle | []',
		'pointer-released/other': 'tracking#1:pressed:0,0:- | []',
		'pointer-cancelled': 'idle | []',
		'pointer-cancelled/other': 'tracking#1:pressed:0,0:- | []',
		'toast-restarted': 'idle | []',
	},
	swiping: {
		'pointer-pressed': 'tracking#3:pressed:0,0:- | []',
		'pointer-moved': 'tracking#1:swiping:0,69:down | []',
		'pointer-moved/other': 'tracking#1:swiping:0,49:down | []',
		'pointer-released': 'dismissed:down:0,49 | [dismiss]',
		'pointer-released/other': 'tracking#1:swiping:0,49:down | []',
		'pointer-cancelled': 'idle | []',
		'pointer-cancelled/other': 'tracking#1:swiping:0,49:down | []',
		'toast-restarted': 'idle | []',
	},
	cancelled: {
		'pointer-pressed': 'tracking#3:pressed:0,0:- | []',
		'pointer-moved': 'tracking#1:swiping:0,69:down:cancelled | []',
		'pointer-moved/other': 'tracking#1:swiping:0,37:down:cancelled | []',
		'pointer-released': 'idle | []',
		'pointer-released/other': 'tracking#1:swiping:0,37:down:cancelled | []',
		'pointer-cancelled': 'idle | []',
		'pointer-cancelled/other': 'tracking#1:swiping:0,37:down:cancelled | []',
		'toast-restarted': 'idle | []',
	},
	dismissed: {
		'pointer-pressed': 'dismissed:down:0,49 | []',
		'pointer-moved': 'dismissed:down:0,49 | []',
		'pointer-moved/other': 'dismissed:down:0,49 | []',
		'pointer-released': 'dismissed:down:0,49 | []',
		'pointer-released/other': 'dismissed:down:0,49 | []',
		'pointer-cancelled': 'dismissed:down:0,49 | []',
		'pointer-cancelled/other': 'dismissed:down:0,49 | []',
		'toast-restarted': 'idle | []',
	},
};

describe('BrnToast swipe transition table', () => {
	it('has a row for every state kind and a column for every event type', () => {
		expect([...new Set(Object.values(rows).map((row) => row().kind))].sort()).toEqual([
			'dismissed',
			'idle',
			'tracking',
		]);
		expect([...new Set(Object.values(columns).map((event) => event.type))].sort()).toEqual([
			'pointer-cancelled',
			'pointer-moved',
			'pointer-pressed',
			'pointer-released',
			'toast-restarted',
		]);
	});

	for (const row of Object.keys(table) as Row[]) {
		for (const column of Object.keys(table[row]) as Column[]) {
			it(`${row} x ${column}`, () => {
				const step = brnToastSwipeUpdate(rows[row](), columns[column], swipeContext(['down']));
				expect(`${describeSwipe(step.state)} | [${step.commands.map((command) => command.type).join(', ')}]`).toBe(
					table[row][column],
				);
			});
		}
	}
});
