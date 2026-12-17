import { describe, expect, it, test } from 'vitest';
import { commands } from 'vitest/browser';
import type { BrnButtonEvent, BrnButtonLive, BrnButtonState } from './brn-button-model';
import { BRN_BUTTON_INITIAL_STATE } from './brn-button-model';
import { nextBrnButtonState } from './brn-button-update';

const base: BrnButtonLive = BRN_BUTTON_INITIAL_STATE;
const inactive = (): boolean => false;

const starts = {
	live: base,
	'live/focused': { ...base, focus: 'focused' },
	'live/focus-visible': { ...base, focus: 'focus-visible' },
	'live/pending': { ...base, pending: true },
	'live/focus-visible-pending': { ...base, focus: 'focus-visible', pending: true },
	'live/href': { ...base, href: true },
	'live/source': { ...base, sources: [{ active: inactive, kind: 'disabled' }] },
	destroyed: { kind: 'destroyed' },
} satisfies Record<string, BrnButtonState>;

const columns = {
	'pending-changed': { type: 'pending-changed', pending: true },
	'pending-changed/off': { type: 'pending-changed', pending: false },
	focused: { type: 'focused', visible: false },
	'focused/visible': { type: 'focused', visible: true },
	blurred: { type: 'blurred' },
	'href-changed': { type: 'href-changed', href: true },
	'href-changed/removed': { type: 'href-changed', href: false },
	'source-registered': { type: 'source-registered', source: { active: inactive, kind: 'announced' } },
	'source-unregistered': { type: 'source-unregistered', active: inactive, kinds: ['disabled'] },
	'source-unregistered/other-kind': { type: 'source-unregistered', active: inactive, kinds: ['announced'] },
	destroyed: { type: 'destroyed' },
} satisfies Record<string, BrnButtonEvent>;

type Row = keyof typeof starts;
type ColumnName = keyof typeof columns;

const D = 'destroyed | accepted | []';
const I = 'destroyed | ignored | []';

const table: Record<Row, Record<ColumnName, string>> = {
	live: {
		'pending-changed': 'live blurred pending no-href 0 | accepted | []',
		'pending-changed/off': 'live blurred idle no-href 0 | ignored | []',
		focused: 'live focused idle no-href 0 | accepted | []',
		'focused/visible': 'live focus-visible idle no-href 0 | accepted | []',
		blurred: 'live blurred idle no-href 0 | ignored | []',
		'href-changed': 'live blurred idle href 0 | accepted | []',
		'href-changed/removed': 'live blurred idle no-href 0 | ignored | []',
		'source-registered': 'live blurred idle no-href 1 | accepted | []',
		'source-unregistered': 'live blurred idle no-href 0 | ignored | []',
		'source-unregistered/other-kind': 'live blurred idle no-href 0 | ignored | []',
		destroyed: D,
	},
	'live/focused': {
		'pending-changed': 'live focused pending no-href 0 | accepted | [{"type":"announce"}]',
		'pending-changed/off': 'live focused idle no-href 0 | ignored | []',
		focused: 'live focused idle no-href 0 | ignored | []',
		'focused/visible': 'live focus-visible idle no-href 0 | accepted | []',
		blurred: 'live blurred idle no-href 0 | accepted | []',
		'href-changed': 'live focused idle href 0 | accepted | []',
		'href-changed/removed': 'live focused idle no-href 0 | ignored | []',
		'source-registered': 'live focused idle no-href 1 | accepted | []',
		'source-unregistered': 'live focused idle no-href 0 | ignored | []',
		'source-unregistered/other-kind': 'live focused idle no-href 0 | ignored | []',
		destroyed: D,
	},
	'live/focus-visible': {
		'pending-changed': 'live focus-visible pending no-href 0 | accepted | [{"type":"announce"}]',
		'pending-changed/off': 'live focus-visible idle no-href 0 | ignored | []',
		focused: 'live focused idle no-href 0 | accepted | []',
		'focused/visible': 'live focus-visible idle no-href 0 | ignored | []',
		blurred: 'live blurred idle no-href 0 | accepted | []',
		'href-changed': 'live focus-visible idle href 0 | accepted | []',
		'href-changed/removed': 'live focus-visible idle no-href 0 | ignored | []',
		'source-registered': 'live focus-visible idle no-href 1 | accepted | []',
		'source-unregistered': 'live focus-visible idle no-href 0 | ignored | []',
		'source-unregistered/other-kind': 'live focus-visible idle no-href 0 | ignored | []',
		destroyed: D,
	},
	'live/pending': {
		'pending-changed': 'live blurred pending no-href 0 | ignored | []',
		'pending-changed/off': 'live blurred idle no-href 0 | accepted | []',
		focused: 'live focused pending no-href 0 | accepted | []',
		'focused/visible': 'live focus-visible pending no-href 0 | accepted | []',
		blurred: 'live blurred pending no-href 0 | ignored | []',
		'href-changed': 'live blurred pending href 0 | accepted | []',
		'href-changed/removed': 'live blurred pending no-href 0 | ignored | []',
		'source-registered': 'live blurred pending no-href 1 | accepted | []',
		'source-unregistered': 'live blurred pending no-href 0 | ignored | []',
		'source-unregistered/other-kind': 'live blurred pending no-href 0 | ignored | []',
		destroyed: D,
	},
	'live/focus-visible-pending': {
		'pending-changed': 'live focus-visible pending no-href 0 | ignored | []',
		'pending-changed/off': 'live focus-visible idle no-href 0 | accepted | [{"type":"announce"}]',
		focused: 'live focused pending no-href 0 | accepted | []',
		'focused/visible': 'live focus-visible pending no-href 0 | ignored | []',
		blurred: 'live blurred pending no-href 0 | accepted | []',
		'href-changed': 'live focus-visible pending href 0 | accepted | []',
		'href-changed/removed': 'live focus-visible pending no-href 0 | ignored | []',
		'source-registered': 'live focus-visible pending no-href 1 | accepted | []',
		'source-unregistered': 'live focus-visible pending no-href 0 | ignored | []',
		'source-unregistered/other-kind': 'live focus-visible pending no-href 0 | ignored | []',
		destroyed: D,
	},
	'live/href': {
		'pending-changed': 'live blurred pending href 0 | accepted | []',
		'pending-changed/off': 'live blurred idle href 0 | ignored | []',
		focused: 'live focused idle href 0 | accepted | []',
		'focused/visible': 'live focus-visible idle href 0 | accepted | []',
		blurred: 'live blurred idle href 0 | ignored | []',
		'href-changed': 'live blurred idle href 0 | ignored | []',
		'href-changed/removed': 'live blurred idle no-href 0 | accepted | []',
		'source-registered': 'live blurred idle href 1 | accepted | []',
		'source-unregistered': 'live blurred idle href 0 | ignored | []',
		'source-unregistered/other-kind': 'live blurred idle href 0 | ignored | []',
		destroyed: D,
	},
	'live/source': {
		'pending-changed': 'live blurred pending no-href 1 | accepted | []',
		'pending-changed/off': 'live blurred idle no-href 1 | ignored | []',
		focused: 'live focused idle no-href 1 | accepted | []',
		'focused/visible': 'live focus-visible idle no-href 1 | accepted | []',
		blurred: 'live blurred idle no-href 1 | ignored | []',
		'href-changed': 'live blurred idle href 1 | accepted | []',
		'href-changed/removed': 'live blurred idle no-href 1 | ignored | []',
		'source-registered': 'live blurred idle no-href 2 | accepted | []',
		'source-unregistered': 'live blurred idle no-href 0 | accepted | []',
		'source-unregistered/other-kind': 'live blurred idle no-href 1 | ignored | []',
		destroyed: D,
	},
	destroyed: {
		'pending-changed': I,
		'pending-changed/off': I,
		focused: I,
		'focused/visible': I,
		blurred: I,
		'href-changed': I,
		'href-changed/removed': I,
		'source-registered': I,
		'source-unregistered': I,
		'source-unregistered/other-kind': I,
		destroyed: I,
	},
};

function describeState(state: BrnButtonState): string {
	switch (state.kind) {
		case 'live': {
			return [
				state.kind,
				state.focus,
				state.pending ? 'pending' : 'idle',
				state.href ? 'href' : 'no-href',
				state.sources.length,
			].join(' ');
		}
		case 'destroyed': {
			return state.kind;
		}
	}
}

function outcomeOf(row: Row, column: ColumnName): string {
	const step = nextBrnButtonState(starts[row], columns[column]);
	return [describeState(step.state), step.result, JSON.stringify(step.commands)].join(' | ');
}

async function declared(union: string, discriminant: string): Promise<string[]> {
	const source = await commands.readFile('button-next/src/lib/model/brn-button-model.ts');
	const start = source.indexOf(`export type ${union} =`);
	if (start === -1) throw new Error(`${union} is not declared in brn-button-model.ts`);
	const end = source.indexOf('\n\n', start);
	const block = source.slice(start, end === -1 ? undefined : end);
	const found = [...block.matchAll(new RegExp(`\\b${discriminant}: '([^']+)'`, 'g'))].map((match) => match[1] ?? '');
	return [...new Set(found)].sort();
}

function typeOf(name: string): string {
	return name.split('/')[0] ?? name;
}

describe('button transition table', () => {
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
		it('reads the declared kinds and event types', async () => {
			expect(await declared('BrnButtonState', 'kind')).not.toEqual([]);
			expect(await declared('BrnButtonEvent', 'type')).not.toEqual([]);
		});

		it('has a row for every state kind', async () => {
			const stateKinds = await declared('BrnButtonState', 'kind');
			expect(stateKinds.length).toBeGreaterThan(0);
			expect([...new Set(Object.keys(table).map(typeOf))].sort()).toEqual(stateKinds);
		});

		it('has a column for every event type, and every row has every column', async () => {
			const eventTypes = await declared('BrnButtonEvent', 'type');
			expect(eventTypes.length).toBeGreaterThan(0);
			expect([...new Set(Object.keys(columns).map(typeOf))].sort()).toEqual(eventTypes);
			expect(Object.entries(columns).map(([column, sent]) => [column, sent.type])).toEqual(
				Object.keys(columns).map((column) => [column, typeOf(column)]),
			);
			for (const row of Object.keys(table) as Row[]) expect(Object.keys(table[row])).toEqual(Object.keys(columns));
		});
	});
});
