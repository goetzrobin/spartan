import { describe, expect, it, test } from 'vitest';
import { commands } from 'vitest/browser';
import {
	BRN_FIELD_PRESENCE_INITIAL,
	brnFieldPresenceBehind,
	type BrnFieldPresenceEvent,
	brnFieldPresenceMessages,
	brnFieldPresencePhase,
	type BrnFieldPresenceState,
	nextBrnFieldPresenceState,
} from './brn-field-presence-model';

const MESSAGES = ['Required'] as const;

const starts = {
	detached: { kind: 'detached' },
	hidden: { kind: 'hidden', change: 2 },
	starting: { kind: 'starting', change: 2, messages: MESSAGES },
	shown: { kind: 'shown', change: 2, messages: MESSAGES },
	ending: { kind: 'ending', change: 2, messages: MESSAGES },
	destroyed: { kind: 'destroyed' },
} as const satisfies Record<string, BrnFieldPresenceState>;
type Row = keyof typeof starts;

const columns = {
	'display-changed/shown': { type: 'display-changed', shown: true, messages: ['Required'] },
	'display-changed/shown-other': { type: 'display-changed', shown: true, messages: ['Too short'] },
	'display-changed/not-shown': { type: 'display-changed', shown: false, messages: [] },
	'frame-passed': { type: 'frame-passed', change: 2 },
	'frame-passed/stale': { type: 'frame-passed', change: 1 },
	'animations-finished': { type: 'animations-finished', change: 2 },
	'animations-finished/stale': { type: 'animations-finished', change: 1 },
	destroyed: { type: 'destroyed' },
} as const satisfies Record<string, BrnFieldPresenceEvent>;
type ColumnName = keyof typeof columns;

function changes(before: BrnFieldPresenceState, after: BrnFieldPresenceState): Record<string, unknown> {
	const was: Record<string, unknown> = { ...before };
	return Object.fromEntries(
		Object.entries(after).filter(([key, value]) => JSON.stringify(was[key]) !== JSON.stringify(value)),
	);
}

function outcomeOf(row: Row, column: ColumnName): string {
	const step = nextBrnFieldPresenceState(starts[row], columns[column]);
	return [
		step.state.kind,
		step.result.decision,
		JSON.stringify(changes(starts[row], step.state)),
		JSON.stringify(step.commands),
	].join(' | ');
}

const table: Record<Row, Record<ColumnName, string>> = {
	detached: {
		'display-changed/shown': 'shown | accepted | {"kind":"shown","change":0,"messages":["Required"]} | []',
		'display-changed/shown-other': 'shown | accepted | {"kind":"shown","change":0,"messages":["Too short"]} | []',
		'display-changed/not-shown': 'hidden | accepted | {"kind":"hidden","change":0} | []',
		'frame-passed': 'detached | ignored | {} | []',
		'frame-passed/stale': 'detached | ignored | {} | []',
		'animations-finished': 'detached | ignored | {} | []',
		'animations-finished/stale': 'detached | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	hidden: {
		'display-changed/shown':
			'starting | accepted | {"kind":"starting","change":3,"messages":["Required"]} | [{"type":"await-frame","change":3}]',
		'display-changed/shown-other':
			'starting | accepted | {"kind":"starting","change":3,"messages":["Too short"]} | [{"type":"await-frame","change":3}]',
		'display-changed/not-shown': 'hidden | ignored | {} | []',
		'frame-passed': 'hidden | ignored | {} | []',
		'frame-passed/stale': 'hidden | ignored | {} | []',
		'animations-finished': 'hidden | ignored | {} | []',
		'animations-finished/stale': 'hidden | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	starting: {
		'display-changed/shown': 'starting | ignored | {} | []',
		'display-changed/shown-other': 'starting | accepted | {"messages":["Too short"]} | []',
		'display-changed/not-shown':
			'ending | accepted | {"kind":"ending","change":3} | [{"type":"await-animations","change":3}]',
		'frame-passed': 'shown | accepted | {"kind":"shown"} | []',
		'frame-passed/stale': 'starting | ignored | {} | []',
		'animations-finished': 'starting | ignored | {} | []',
		'animations-finished/stale': 'starting | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	shown: {
		'display-changed/shown': 'shown | ignored | {} | []',
		'display-changed/shown-other': 'shown | accepted | {"messages":["Too short"]} | []',
		'display-changed/not-shown':
			'ending | accepted | {"kind":"ending","change":3} | [{"type":"await-animations","change":3}]',
		'frame-passed': 'shown | ignored | {} | []',
		'frame-passed/stale': 'shown | ignored | {} | []',
		'animations-finished': 'shown | ignored | {} | []',
		'animations-finished/stale': 'shown | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	ending: {
		'display-changed/shown':
			'starting | accepted | {"kind":"starting","change":3} | [{"type":"await-frame","change":3}]',
		'display-changed/shown-other':
			'starting | accepted | {"kind":"starting","change":3,"messages":["Too short"]} | [{"type":"await-frame","change":3}]',
		'display-changed/not-shown': 'ending | ignored | {} | []',
		'frame-passed': 'ending | ignored | {} | []',
		'frame-passed/stale': 'ending | ignored | {} | []',
		'animations-finished': 'hidden | accepted | {"kind":"hidden"} | []',
		'animations-finished/stale': 'ending | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	destroyed: {
		'display-changed/shown': 'destroyed | ignored | {} | []',
		'display-changed/shown-other': 'destroyed | ignored | {} | []',
		'display-changed/not-shown': 'destroyed | ignored | {} | []',
		'frame-passed': 'destroyed | ignored | {} | []',
		'frame-passed/stale': 'destroyed | ignored | {} | []',
		'animations-finished': 'destroyed | ignored | {} | []',
		'animations-finished/stale': 'destroyed | ignored | {} | []',
		destroyed: 'destroyed | ignored | {} | []',
	},
};

describe('field presence transition table', () => {
	for (const row of Object.keys(table) as Row[]) {
		describe(row, () => {
			for (const column of Object.keys(table[row]) as ColumnName[]) {
				test(column, () => {
					expect(outcomeOf(row, column)).toBe(table[row][column]);
				});
			}
		});
	}

	it('has a row for every state kind and a column for every event type', async () => {
		const source = await commands.readFile('field-next/src/lib/model/brn-field-presence-model.ts');
		const pick = (union: string, discriminant: string): string[] => {
			const start = source.indexOf(`export type ${union}`);
			const block = source.slice(start, source.indexOf('\n\n', start));
			const found = [...block.matchAll(new RegExp(`\\b${discriminant}: '([^']+)'`, 'g'))].map(
				(match) => match[1] ?? '',
			);
			return [...new Set(found)].sort();
		};
		expect(Object.keys(table).sort()).toEqual(pick('BrnFieldPresenceState', 'kind'));
		expect([...new Set(Object.keys(columns).map((column) => column.split('/')[0]))].sort()).toEqual(
			pick('BrnFieldPresenceEvent', 'type'),
		);
		for (const row of Object.keys(table) as Row[]) expect(Object.keys(table[row])).toEqual(Object.keys(columns));
	});

	it('starts detached', () => {
		expect(BRN_FIELD_PRESENCE_INITIAL).toEqual({ kind: 'detached' });
	});

	it('reads the phase from the state kind alone', () => {
		expect((Object.keys(starts) as Row[]).map((row) => `${row}: ${brnFieldPresencePhase(starts[row])}`)).toEqual([
			'detached: hidden',
			'hidden: hidden',
			'starting: starting',
			'shown: shown',
			'ending: ending',
			'destroyed: hidden',
		]);
	});

	it('is behind the display only until it has seen that display', () => {
		const behind = (shown: boolean, messages: readonly string[]): string[] =>
			(Object.keys(starts) as Row[]).map((row) => `${row}: ${brnFieldPresenceBehind(starts[row], shown, messages)}`);
		expect(behind(true, ['Required'])).toEqual([
			'detached: true',
			'hidden: true',
			'starting: false',
			'shown: false',
			'ending: true',
			'destroyed: false',
		]);
		expect(behind(true, ['Too short'])).toEqual([
			'detached: true',
			'hidden: true',
			'starting: true',
			'shown: true',
			'ending: true',
			'destroyed: false',
		]);
		expect(behind(false, [])).toEqual([
			'detached: true',
			'hidden: false',
			'starting: true',
			'shown: true',
			'ending: false',
			'destroyed: false',
		]);
	});

	it('is not behind once it took the display it was behind', () => {
		for (const row of Object.keys(starts) as Row[]) {
			for (const [shown, messages] of [
				[true, ['Required']],
				[false, []],
			] as const) {
				const next = nextBrnFieldPresenceState(starts[row], { type: 'display-changed', shown, messages }).state;
				expect(brnFieldPresenceBehind(next, shown, messages)).toBe(false);
			}
		}
	});

	it('keeps the last messages while the part is not hidden', () => {
		expect(brnFieldPresenceMessages(starts.detached)).toEqual([]);
		expect(brnFieldPresenceMessages(starts.hidden)).toEqual([]);
		expect(brnFieldPresenceMessages(starts.starting)).toEqual(['Required']);
		expect(brnFieldPresenceMessages(starts.shown)).toEqual(['Required']);
		expect(brnFieldPresenceMessages(starts.ending)).toEqual(['Required']);
		expect(brnFieldPresenceMessages(starts.destroyed)).toEqual([]);
	});
});
