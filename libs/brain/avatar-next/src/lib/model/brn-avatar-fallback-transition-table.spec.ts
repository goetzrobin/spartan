import { brnMs } from '@spartan-ng/brain/core';
import { describe, expect, it, test } from 'vitest';
import { commands } from 'vitest/browser';
import { brnAvatarFallbackDue, brnAvatarFallbackShown } from './brn-avatar-derived';
import {
	BRN_AVATAR_FALLBACK_INITIAL_STATE,
	brnAvatarFallbackDelayEnded,
	type BrnAvatarFallbackEvent,
	type BrnAvatarFallbackState,
	nextBrnAvatarFallbackState,
} from './brn-avatar-fallback-model';
import type { BrnAvatarState } from './brn-avatar-model';

type Row = BrnAvatarFallbackState['kind'];
type ColumnName = 'delay-input-changed/none' | 'delay-input-changed/some' | 'delay-elapsed';

const starts: Record<Row, BrnAvatarFallbackState> = {
	unset: { kind: 'unset' },
	waiting: { kind: 'waiting' },
	elapsed: { kind: 'elapsed' },
};

const columns: Record<ColumnName, BrnAvatarFallbackEvent> = {
	'delay-input-changed/none': { type: 'delay-input-changed', delay: brnMs(0) },
	'delay-input-changed/some': { type: 'delay-input-changed', delay: brnMs(100) },
	'delay-elapsed': { type: 'delay-elapsed' },
};

const START = '{"type":"start-delay","delay":100}';
const CANCEL = '{"type":"cancel-delay"}';

const table: Record<Row, Record<ColumnName, string>> = {
	unset: {
		'delay-input-changed/none': 'elapsed | []',
		'delay-input-changed/some': `waiting | [${START}]`,
		'delay-elapsed': 'unset | []',
	},
	waiting: {
		'delay-input-changed/none': `elapsed | [${CANCEL}]`,
		'delay-input-changed/some': `waiting | [${CANCEL},${START}]`,
		'delay-elapsed': 'elapsed | []',
	},
	elapsed: {
		'delay-input-changed/none': 'elapsed | []',
		'delay-input-changed/some': 'elapsed | []',
		'delay-elapsed': 'elapsed | []',
	},
};

function outcomeOf(row: Row, column: ColumnName): string {
	const step = nextBrnAvatarFallbackState(starts[row], columns[column]);
	return `${step.state.kind} | ${JSON.stringify(step.commands)}`;
}

function declared(modelSource: string, union: string, discriminant: string): string[] {
	const start = modelSource.indexOf(`export type ${union}`);
	if (start === -1) throw new Error(`${union} is not declared in brn-avatar-fallback-model.ts`);
	const end = modelSource.indexOf('\n\n', start);
	const block = modelSource.slice(start, end === -1 ? undefined : end);
	const found = [...block.matchAll(new RegExp(`\\b${discriminant}: '([^']+)'`, 'g'))].map((match) => match[1] ?? '');
	return [...new Set(found)].sort();
}

function typeOf(column: string): string {
	return column.split('/')[0] ?? column;
}

describe('avatar fallback transition table', () => {
	for (const row of Object.keys(table) as Row[]) {
		describe(row, () => {
			for (const column of Object.keys(table[row]) as ColumnName[]) {
				test(column, () => {
					expect(outcomeOf(row, column)).toBe(table[row][column]);
				});
			}
		});
	}

	describe('coverage', () => {
		let stateKinds: string[] = [];
		let eventTypes: string[] = [];

		it('reads the declared kinds and event types', async () => {
			const source = await commands.readFile('avatar-next/src/lib/model/brn-avatar-fallback-model.ts');
			stateKinds = declared(source, 'BrnAvatarFallbackState', 'kind');
			eventTypes = declared(source, 'BrnAvatarFallbackEvent', 'type');
			expect(eventTypes.length).toBeGreaterThan(0);
		});

		it('has a row for every state kind', () => {
			expect(Object.keys(table).sort()).toEqual(stateKinds);
		});

		it('has a column for every event type, and every row has every column', () => {
			expect([...new Set(Object.keys(columns).map(typeOf))].sort()).toEqual(eventTypes);
			expect(Object.entries(columns).map(([column, event]) => [column, event.type])).toEqual(
				Object.keys(columns).map((column) => [column, typeOf(column)]),
			);
			for (const row of Object.keys(table) as Row[]) expect(Object.keys(table[row])).toEqual(Object.keys(columns));
		});
	});
});

function after(...events: readonly BrnAvatarFallbackEvent[]): BrnAvatarFallbackState {
	return events.reduce(
		(state, event) => nextBrnAvatarFallbackState(state, event).state,
		BRN_AVATAR_FALLBACK_INITIAL_STATE,
	);
}

const NONE = columns['delay-input-changed/none'];
const SOME = columns['delay-input-changed/some'];
const ERRORED: BrnAvatarState<string> = { kind: 'error', image: 'img' };

describe('avatar fallback delay', () => {
	test('shows the fallback when the delay has elapsed [av-5]', () => {
		expect(brnAvatarFallbackShown(ERRORED, after(SOME))).toBe(false);
		expect(brnAvatarFallbackShown(ERRORED, after(SOME, { type: 'delay-elapsed' }))).toBe(true);
	});

	test('shows the fallback immediately when delay is 0 [av-6]', () => {
		expect(brnAvatarFallbackShown(ERRORED, after(NONE))).toBe(true);
		expect(nextBrnAvatarFallbackState(BRN_AVATAR_FALLBACK_INITIAL_STATE, NONE).commands).toEqual([]);
	});

	test('shows the fallback when delay changes to 0 [av-7]', () => {
		expect(brnAvatarFallbackShown(ERRORED, after(SOME, NONE))).toBe(true);
	});

	test('keeps the fallback visible when delay changes from undefined to a number [av-8]', () => {
		expect(brnAvatarFallbackShown(ERRORED, after(NONE, SOME))).toBe(true);
		expect(nextBrnAvatarFallbackState(after(NONE), SOME).commands).toEqual([]);
	});

	test('keeps the fallback visible across a number -> undefined -> number delay change [av-9]', () => {
		expect(brnAvatarFallbackShown(ERRORED, after(SOME))).toBe(false);
		expect(brnAvatarFallbackShown(ERRORED, after(SOME, NONE))).toBe(true);
		expect(brnAvatarFallbackShown(ERRORED, after(SOME, NONE, SOME))).toBe(true);
	});

	test('settles at once when the delay cannot be awaited: a refused delay shows the fallback', () => {
		expect(brnAvatarFallbackDelayEnded('refused')).toEqual(columns['delay-elapsed']);
		expect(brnAvatarFallbackDelayEnded('completed')).toEqual(columns['delay-elapsed']);
		expect(nextBrnAvatarFallbackState(starts.waiting, brnAvatarFallbackDelayEnded('refused')).state).toEqual({
			kind: 'elapsed',
		});
	});

	test('a fallback whose delay was never set is due at once', () => {
		expect(brnAvatarFallbackDue(BRN_AVATAR_FALLBACK_INITIAL_STATE)).toBe(true);
	});

	test('a loaded image hides the fallback whatever its delay state', () => {
		for (const row of Object.keys(starts) as Row[]) {
			expect(brnAvatarFallbackShown({ kind: 'loaded', image: 'img', entrance: 'settled' }, starts[row])).toBe(false);
			expect(brnAvatarFallbackShown({ kind: 'loaded', image: 'img', entrance: 'starting' }, starts[row])).toBe(false);
		}
	});
});
