import { describe, expect, test } from 'vitest';
import { BRN_MESSAGE_SCROLLER_DEFAULT_SETTINGS } from './brn-message-scroller-model';
import { context, live, resting, type TestEvent, type TestState } from './brn-message-scroller-table-fixture.test';
import { brnMessageScrollerUpdate } from './brn-message-scroller-update';

const auto = (autoScroll: boolean) => ({ ...BRN_MESSAGE_SCROLLER_DEFAULT_SETTINGS, autoScroll });
const rest = { settings: auto(false), opening: { kind: 'pending', then: 'rest' } } as const;

const rows = {
	'anchored/follow': live({ kind: 'anchored-to-message', turn: 'b', room: 'tail-spacer', after: 'follow' }),
	'anchored/rest': live({ kind: 'anchored-to-message', turn: 'b', room: 'tail-spacer', after: 'rest' }, rest),
	'pending/follow': live(
		{ kind: 'following-bottom' },
		{ items: { count: 0, first: null }, opening: { kind: 'pending', then: 'follow' } },
	),
	'pending/rest': live({ kind: 'free-scrolling' }, { ...rest, items: { count: 0, first: null } }),
} satisfies Record<string, TestState>;

const columns = {
	'auto-scroll-off': { type: 'settings-changed', settings: auto(false), measurement: resting },
	'auto-scroll-on': { type: 'settings-changed', settings: auto(true), measurement: resting },
	'scroll-intent': { type: 'scroll-intent' },
} satisfies Record<string, TestEvent>;

const table: Record<keyof typeof rows, Record<keyof typeof columns, string>> = {
	'anchored/follow': {
		'auto-scroll-off': 'anchored-to-message after rest | then rest',
		'auto-scroll-on': 'anchored-to-message after follow | then follow',
		'scroll-intent': 'free-scrolling | then follow',
	},
	'anchored/rest': {
		'auto-scroll-off': 'anchored-to-message after rest | then rest',
		'auto-scroll-on': 'anchored-to-message after follow | then follow',
		'scroll-intent': 'free-scrolling | then rest',
	},
	'pending/follow': {
		'auto-scroll-off': 'pinned-bottom | then rest',
		'auto-scroll-on': 'following-bottom | then follow',
		'scroll-intent': 'free-scrolling | then follow',
	},
	'pending/rest': {
		'auto-scroll-off': 'free-scrolling | then rest',
		'auto-scroll-on': 'following-bottom | then follow',
		'scroll-intent': 'free-scrolling | then rest',
	},
};

function outcome(state: TestState, event: TestEvent): string {
	const next = brnMessageScrollerUpdate(state, event, context).state;
	if (next.kind === 'destroyed') return 'destroyed';
	const after = next.kind === 'anchored-to-message' ? ` after ${next.after}` : '';
	return `${next.kind}${after} | then ${next.opening.then}`;
}

describe('message scroller follow intent table', () => {
	for (const row of Object.keys(table) as (keyof typeof rows)[]) {
		for (const column of Object.keys(table[row]) as (keyof typeof columns)[]) {
			test(`${row} / ${column}`, () => {
				expect(outcome(rows[row], columns[column])).toBe(table[row][column]);
			});
		}
	}
});
