import { brnMs } from '@spartan-ng/brain/core';
import {
	BRN_OUTSIDE_PRESS_GUARD_START,
	type BrnOutsidePressGuard,
	type BrnOutsidePressGuardCommand,
	type BrnOutsidePressGuardEvent,
	brnClosesOnOutsidePress,
	nextBrnOutsidePressGuard,
} from './brn-context-menu-guard';

type Row = 'closed/none' | 'closed/long-press' | 'open/long-press/running' | 'open/none/passed';
type Column =
	| 'open-gesture/right-click'
	| 'open-gesture/long-press'
	| 'open-gesture/keyboard'
	| 'popup-opened'
	| 'popup-closed'
	| 'window-elapsed'
	| 'window-elapsed/stale';
type Outcome = readonly [BrnOutsidePressGuard, readonly BrnOutsidePressGuardCommand[]];

const MS = brnMs(500);

const starts: { readonly [Key in Row]: BrnOutsidePressGuard } = {
	'closed/none': BRN_OUTSIDE_PRESS_GUARD_START,
	'closed/long-press': { kind: 'closed', gesture: 'long-press', opens: 0 },
	'open/long-press/running': { kind: 'open', gesture: 'long-press', window: 'running', opens: 1 },
	'open/none/passed': { kind: 'open', gesture: 'none', window: 'passed', opens: 1 },
};

const columns: { readonly [Key in Column]: BrnOutsidePressGuardEvent } = {
	'open-gesture/right-click': { type: 'open-gesture', by: 'right-click' },
	'open-gesture/long-press': { type: 'open-gesture', by: 'long-press' },
	'open-gesture/keyboard': { type: 'open-gesture', by: 'keyboard' },
	'popup-opened': { type: 'popup-opened' },
	'popup-closed': { type: 'popup-closed' },
	'window-elapsed': { type: 'window-elapsed', opens: 1 },
	'window-elapsed/stale': { type: 'window-elapsed', opens: 0 },
};

const table: { readonly [Key in Row]: { readonly [Key in Column]: Outcome } } = {
	'closed/none': {
		'open-gesture/right-click': [{ kind: 'closed', gesture: 'right-click', opens: 0 }, []],
		'open-gesture/long-press': [{ kind: 'closed', gesture: 'long-press', opens: 0 }, []],
		'open-gesture/keyboard': [{ kind: 'closed', gesture: 'keyboard', opens: 0 }, []],
		'popup-opened': [
			{ kind: 'open', gesture: 'none', window: 'running', opens: 1 },
			[{ type: 'start-timer', opens: 1, ms: MS }],
		],
		'popup-closed': [BRN_OUTSIDE_PRESS_GUARD_START, []],
		'window-elapsed': [BRN_OUTSIDE_PRESS_GUARD_START, []],
		'window-elapsed/stale': [BRN_OUTSIDE_PRESS_GUARD_START, []],
	},
	'closed/long-press': {
		'open-gesture/right-click': [{ kind: 'closed', gesture: 'right-click', opens: 0 }, []],
		'open-gesture/long-press': [{ kind: 'closed', gesture: 'long-press', opens: 0 }, []],
		'open-gesture/keyboard': [{ kind: 'closed', gesture: 'keyboard', opens: 0 }, []],
		'popup-opened': [
			{ kind: 'open', gesture: 'long-press', window: 'running', opens: 1 },
			[{ type: 'start-timer', opens: 1, ms: MS }],
		],
		'popup-closed': [{ kind: 'closed', gesture: 'long-press', opens: 0 }, []],
		'window-elapsed': [{ kind: 'closed', gesture: 'long-press', opens: 0 }, []],
		'window-elapsed/stale': [{ kind: 'closed', gesture: 'long-press', opens: 0 }, []],
	},
	'open/long-press/running': {
		'open-gesture/right-click': [{ kind: 'open', gesture: 'right-click', window: 'running', opens: 1 }, []],
		'open-gesture/long-press': [{ kind: 'open', gesture: 'long-press', window: 'running', opens: 1 }, []],
		'open-gesture/keyboard': [{ kind: 'open', gesture: 'keyboard', window: 'running', opens: 1 }, []],
		'popup-opened': [{ kind: 'open', gesture: 'long-press', window: 'running', opens: 1 }, []],
		'popup-closed': [{ kind: 'closed', gesture: 'none', opens: 1 }, []],
		'window-elapsed': [{ kind: 'open', gesture: 'long-press', window: 'passed', opens: 1 }, []],
		'window-elapsed/stale': [{ kind: 'open', gesture: 'long-press', window: 'running', opens: 1 }, []],
	},
	'open/none/passed': {
		'open-gesture/right-click': [{ kind: 'open', gesture: 'right-click', window: 'passed', opens: 1 }, []],
		'open-gesture/long-press': [{ kind: 'open', gesture: 'long-press', window: 'passed', opens: 1 }, []],
		'open-gesture/keyboard': [{ kind: 'open', gesture: 'keyboard', window: 'passed', opens: 1 }, []],
		'popup-opened': [{ kind: 'open', gesture: 'none', window: 'passed', opens: 1 }, []],
		'popup-closed': [{ kind: 'closed', gesture: 'none', opens: 1 }, []],
		'window-elapsed': [{ kind: 'open', gesture: 'none', window: 'passed', opens: 1 }, []],
		'window-elapsed/stale': [{ kind: 'open', gesture: 'none', window: 'passed', opens: 1 }, []],
	},
};

describe('the outside-press guard of a context menu', () => {
	describe.each(Object.keys(starts) as Row[])('from %s', (row) => {
		it.each(Object.keys(columns) as Column[])('%s gives the listed state and commands', (column) => {
			const step = nextBrnOutsidePressGuard(starts[row], columns[column], MS);
			expect([step.state, step.commands]).toEqual(table[row][column]);
		});
	});

	it('lets an outside press close a menu a right-click or the keyboard opened at once', () => {
		expect(brnClosesOnOutsidePress({ kind: 'open', gesture: 'right-click', window: 'running', opens: 1 })).toBe(true);
		expect(brnClosesOnOutsidePress({ kind: 'open', gesture: 'keyboard', window: 'running', opens: 1 })).toBe(true);
	});

	it('keeps a menu a long press or the program opened until the window has passed', () => {
		expect(brnClosesOnOutsidePress({ kind: 'open', gesture: 'long-press', window: 'running', opens: 1 })).toBe(false);
		expect(brnClosesOnOutsidePress({ kind: 'open', gesture: 'none', window: 'running', opens: 1 })).toBe(false);
		expect(brnClosesOnOutsidePress({ kind: 'open', gesture: 'long-press', window: 'passed', opens: 1 })).toBe(true);
		expect(brnClosesOnOutsidePress({ kind: 'open', gesture: 'none', window: 'passed', opens: 1 })).toBe(true);
	});

	it('does not hold back an outside press while closed', () => {
		expect(brnClosesOnOutsidePress(BRN_OUTSIDE_PRESS_GUARD_START)).toBe(true);
	});
});
