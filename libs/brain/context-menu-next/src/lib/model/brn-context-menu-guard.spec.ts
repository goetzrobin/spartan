import { brnMs } from '@spartan-ng/brain/core';
import {
	BRN_OUTSIDE_PRESS_UNGUARDED,
	type BrnOutsidePressGuard,
	type BrnOutsidePressGuardCommand,
	type BrnOutsidePressGuardEvent,
	brnClosesOnOutsidePress,
	nextBrnOutsidePressGuard,
} from './brn-context-menu-guard';

type Row = BrnOutsidePressGuard['kind'];
type Column = 'opened/right-click' | 'opened/long-press' | 'opened/keyboard' | 'guard-elapsed' | 'guard-elapsed/stale';
type Outcome = readonly [BrnOutsidePressGuard, readonly BrnOutsidePressGuardCommand[]];

const MS = brnMs(500);
const ON: BrnOutsidePressGuard = { kind: 'on', opens: 1 };

const starts: { readonly [Key in Row]: BrnOutsidePressGuard } = {
	off: BRN_OUTSIDE_PRESS_UNGUARDED,
	on: ON,
};

const columns: { readonly [Key in Column]: BrnOutsidePressGuardEvent } = {
	'opened/right-click': { type: 'opened', by: 'right-click' },
	'opened/long-press': { type: 'opened', by: 'long-press' },
	'opened/keyboard': { type: 'opened', by: 'keyboard' },
	'guard-elapsed': { type: 'guard-elapsed', opens: 1 },
	'guard-elapsed/stale': { type: 'guard-elapsed', opens: 0 },
};

const table: { readonly [Key in Row]: { readonly [Key in Column]: Outcome } } = {
	off: {
		'opened/right-click': [{ kind: 'off', opens: 1 }, []],
		'opened/long-press': [{ kind: 'on', opens: 1 }, [{ type: 'start-timer', opens: 1, ms: MS }]],
		'opened/keyboard': [{ kind: 'off', opens: 1 }, []],
		'guard-elapsed': [BRN_OUTSIDE_PRESS_UNGUARDED, []],
		'guard-elapsed/stale': [BRN_OUTSIDE_PRESS_UNGUARDED, []],
	},
	on: {
		'opened/right-click': [{ kind: 'off', opens: 2 }, []],
		'opened/long-press': [{ kind: 'on', opens: 2 }, [{ type: 'start-timer', opens: 2, ms: MS }]],
		'opened/keyboard': [{ kind: 'off', opens: 2 }, []],
		'guard-elapsed': [{ kind: 'off', opens: 1 }, []],
		'guard-elapsed/stale': [ON, []],
	},
};

describe('the outside-press guard of a context menu', () => {
	describe.each(Object.keys(starts) as Row[])('from %s', (row) => {
		it.each(Object.keys(columns) as Column[])('%s gives the listed state and commands', (column) => {
			const step = nextBrnOutsidePressGuard(starts[row], columns[column], MS);
			expect([step.state, step.commands]).toEqual(table[row][column]);
		});
	});

	it('lets an outside press close the menu only while the guard is off', () => {
		expect(brnClosesOnOutsidePress(starts.off)).toBe(true);
		expect(brnClosesOnOutsidePress(starts.on)).toBe(false);
	});
});
