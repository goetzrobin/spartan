import { describe, expect, it, test } from 'vitest';
import { commands } from 'vitest/browser';
import {
	BRN_FIELD_PRESENCE_INITIAL,
	type BrnFieldPresenceContext,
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

const SHOWN: BrnFieldPresenceContext = { shown: true, messages: ['Required'] };
const SHOWN_OTHER: BrnFieldPresenceContext = { shown: true, messages: ['Too short'] };
const NOT_SHOWN: BrnFieldPresenceContext = { shown: false, messages: [] };

const columns = {
	'view-checked/shown': [{ type: 'view-checked' }, SHOWN],
	'view-checked/shown-other': [{ type: 'view-checked' }, SHOWN_OTHER],
	'view-checked/not-shown': [{ type: 'view-checked' }, NOT_SHOWN],
	'frame-passed': [{ type: 'frame-passed', change: 2 }, SHOWN],
	'frame-passed/stale': [{ type: 'frame-passed', change: 1 }, SHOWN],
	'animations-finished': [{ type: 'animations-finished', change: 2 }, NOT_SHOWN],
	'animations-finished/stale': [{ type: 'animations-finished', change: 1 }, NOT_SHOWN],
	destroyed: [{ type: 'destroyed' }, NOT_SHOWN],
} as const satisfies Record<string, readonly [BrnFieldPresenceEvent, BrnFieldPresenceContext]>;
type ColumnName = keyof typeof columns;

function changes(before: BrnFieldPresenceState, after: BrnFieldPresenceState): Record<string, unknown> {
	const was: Record<string, unknown> = { ...before };
	return Object.fromEntries(
		Object.entries(after).filter(([key, value]) => JSON.stringify(was[key]) !== JSON.stringify(value)),
	);
}

function outcomeOf(row: Row, column: ColumnName): string {
	const [event, context] = columns[column];
	const step = nextBrnFieldPresenceState(starts[row], event, context);
	return [
		step.state.kind,
		step.result.decision,
		JSON.stringify(changes(starts[row], step.state)),
		JSON.stringify(step.commands),
	].join(' | ');
}

const table: Record<Row, Record<ColumnName, string>> = {
	detached: {
		'view-checked/shown': 'shown | accepted | {"kind":"shown","change":0,"messages":["Required"]} | []',
		'view-checked/shown-other': 'shown | accepted | {"kind":"shown","change":0,"messages":["Too short"]} | []',
		'view-checked/not-shown': 'hidden | accepted | {"kind":"hidden","change":0} | []',
		'frame-passed': 'detached | ignored | {} | []',
		'frame-passed/stale': 'detached | ignored | {} | []',
		'animations-finished': 'detached | ignored | {} | []',
		'animations-finished/stale': 'detached | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	hidden: {
		'view-checked/shown':
			'starting | accepted | {"kind":"starting","change":3,"messages":["Required"]} | [{"type":"await-frame","change":3}]',
		'view-checked/shown-other':
			'starting | accepted | {"kind":"starting","change":3,"messages":["Too short"]} | [{"type":"await-frame","change":3}]',
		'view-checked/not-shown': 'hidden | ignored | {} | []',
		'frame-passed': 'hidden | ignored | {} | []',
		'frame-passed/stale': 'hidden | ignored | {} | []',
		'animations-finished': 'hidden | ignored | {} | []',
		'animations-finished/stale': 'hidden | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	starting: {
		'view-checked/shown': 'starting | ignored | {} | []',
		'view-checked/shown-other': 'starting | accepted | {"messages":["Too short"]} | []',
		'view-checked/not-shown':
			'ending | accepted | {"kind":"ending","change":3} | [{"type":"await-animations","change":3}]',
		'frame-passed': 'shown | accepted | {"kind":"shown"} | []',
		'frame-passed/stale': 'starting | ignored | {} | []',
		'animations-finished': 'starting | ignored | {} | []',
		'animations-finished/stale': 'starting | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	shown: {
		'view-checked/shown': 'shown | ignored | {} | []',
		'view-checked/shown-other': 'shown | accepted | {"messages":["Too short"]} | []',
		'view-checked/not-shown':
			'ending | accepted | {"kind":"ending","change":3} | [{"type":"await-animations","change":3}]',
		'frame-passed': 'shown | ignored | {} | []',
		'frame-passed/stale': 'shown | ignored | {} | []',
		'animations-finished': 'shown | ignored | {} | []',
		'animations-finished/stale': 'shown | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	ending: {
		'view-checked/shown': 'starting | accepted | {"kind":"starting","change":3} | [{"type":"await-frame","change":3}]',
		'view-checked/shown-other':
			'starting | accepted | {"kind":"starting","change":3,"messages":["Too short"]} | [{"type":"await-frame","change":3}]',
		'view-checked/not-shown': 'ending | ignored | {} | []',
		'frame-passed': 'ending | ignored | {} | []',
		'frame-passed/stale': 'ending | ignored | {} | []',
		'animations-finished': 'hidden | accepted | {"kind":"hidden"} | []',
		'animations-finished/stale': 'ending | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	destroyed: {
		'view-checked/shown': 'destroyed | ignored | {} | []',
		'view-checked/shown-other': 'destroyed | ignored | {} | []',
		'view-checked/not-shown': 'destroyed | ignored | {} | []',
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

	it('reads the phase from its kind and the display the field gives it, before the view was checked', () => {
		const phases = (context: BrnFieldPresenceContext): string[] =>
			(Object.keys(starts) as Row[]).map((row) => `${row}: ${brnFieldPresencePhase(starts[row], context)}`);
		expect(phases(SHOWN)).toEqual([
			'detached: shown',
			'hidden: starting',
			'starting: starting',
			'shown: shown',
			'ending: starting',
			'destroyed: hidden',
		]);
		expect(phases(NOT_SHOWN)).toEqual([
			'detached: hidden',
			'hidden: hidden',
			'starting: ending',
			'shown: ending',
			'ending: ending',
			'destroyed: hidden',
		]);
	});

	it('reads the phase the check settles in as the phase it showed before the check', () => {
		for (const row of Object.keys(starts) as Row[]) {
			for (const context of [SHOWN, NOT_SHOWN]) {
				const next = nextBrnFieldPresenceState(starts[row], { type: 'view-checked' }, context).state;
				expect(brnFieldPresencePhase(next, context)).toBe(brnFieldPresencePhase(starts[row], context));
			}
		}
	});

	it('shows the messages of the field while shown and keeps the last ones while ending', () => {
		expect(brnFieldPresenceMessages(starts.hidden, SHOWN_OTHER)).toEqual(['Too short']);
		expect(brnFieldPresenceMessages(starts.shown, SHOWN_OTHER)).toEqual(['Too short']);
		expect(brnFieldPresenceMessages(starts.shown, NOT_SHOWN)).toEqual(['Required']);
		expect(brnFieldPresenceMessages(starts.ending, NOT_SHOWN)).toEqual(['Required']);
		expect(brnFieldPresenceMessages(starts.hidden, NOT_SHOWN)).toEqual([]);
		expect(brnFieldPresenceMessages(starts.detached, NOT_SHOWN)).toEqual([]);
		expect(brnFieldPresenceMessages(starts.destroyed, NOT_SHOWN)).toEqual([]);
	});
});
