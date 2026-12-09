import { describe, expect, it, test } from 'vitest';
import { commands } from 'vitest/browser';
import type { BrnButtonEvent, BrnButtonInputs, BrnButtonLive, BrnButtonState } from './brn-button-model';
import { BRN_BUTTON_INITIAL_STATE } from './brn-button-model';
import { nextBrnButtonState } from './brn-button-update';

const active = (): boolean => true;
const base = BRN_BUTTON_INITIAL_STATE as BrnButtonLive;

const starts = {
	live: base,
	'live/over': { ...base, pointer: 'over' },
	'live/pressed': { ...base, pointer: 'pressed' },
	'live/focused': { ...base, focus: 'focused' },
	'live/pending': { ...base, pending: true },
	'live/source': { ...base, sources: [{ active, kind: 'disabled' }] },
	destroyed: { kind: 'destroyed' },
} satisfies Record<string, BrnButtonState>;

const ENABLED: BrnButtonInputs = { disabled: false, focusableWhenDisabled: false };
const DISABLED: BrnButtonInputs = { disabled: true, focusableWhenDisabled: false };

const columns = {
	'pending-changed': { event: { type: 'pending-changed', pending: true }, inputs: ENABLED },
	'pending-changed/off': { event: { type: 'pending-changed', pending: false }, inputs: ENABLED },
	'pointer-entered': { event: { type: 'pointer-entered', pointerType: 'mouse' }, inputs: ENABLED },
	'pointer-entered/touch': { event: { type: 'pointer-entered', pointerType: 'touch' }, inputs: ENABLED },
	'pointer-left': { event: { type: 'pointer-left' }, inputs: ENABLED },
	'pointer-pressed': { event: { type: 'pointer-pressed' }, inputs: ENABLED },
	'pointer-pressed/disabled': { event: { type: 'pointer-pressed' }, inputs: DISABLED },
	'pointer-released': { event: { type: 'pointer-released', pointerType: 'mouse' }, inputs: ENABLED },
	'pointer-released/touch': { event: { type: 'pointer-released', pointerType: 'touch' }, inputs: ENABLED },
	focused: { event: { type: 'focused', visible: false }, inputs: ENABLED },
	'focused/visible': { event: { type: 'focused', visible: true }, inputs: ENABLED },
	blurred: { event: { type: 'blurred' }, inputs: ENABLED },
	'source-registered': {
		event: { type: 'source-registered', source: { active, kind: 'announced' } },
		inputs: ENABLED,
	},
	'source-unregistered': { event: { type: 'source-unregistered', active, kinds: ['disabled'] }, inputs: ENABLED },
	'source-unregistered/other-kind': {
		event: { type: 'source-unregistered', active, kinds: ['announced'] },
		inputs: ENABLED,
	},
	destroyed: { event: { type: 'destroyed' }, inputs: ENABLED },
} satisfies Record<string, { event: BrnButtonEvent; inputs: BrnButtonInputs }>;

type Row = keyof typeof starts;
type ColumnName = keyof typeof columns;

const D = 'destroyed | accepted | []';
const I = 'destroyed | ignored | []';

const table: Record<Row, Record<ColumnName, string>> = {
	live: {
		'pending-changed': 'live away blurred pending 0 | accepted | []',
		'pending-changed/off': 'live away blurred idle 0 | ignored | []',
		'pointer-entered': 'live over blurred idle 0 | accepted | []',
		'pointer-entered/touch': 'live away blurred idle 0 | ignored | []',
		'pointer-left': 'live away blurred idle 0 | ignored | []',
		'pointer-pressed': 'live pressed blurred idle 0 | accepted | []',
		'pointer-pressed/disabled': 'live away blurred idle 0 | ignored | []',
		'pointer-released': 'live away blurred idle 0 | ignored | []',
		'pointer-released/touch': 'live away blurred idle 0 | ignored | []',
		focused: 'live away focused idle 0 | accepted | []',
		'focused/visible': 'live away focus-visible idle 0 | accepted | []',
		blurred: 'live away blurred idle 0 | ignored | []',
		'source-registered': 'live away blurred idle 1 | accepted | []',
		'source-unregistered': 'live away blurred idle 0 | ignored | []',
		'source-unregistered/other-kind': 'live away blurred idle 0 | ignored | []',
		destroyed: D,
	},
	'live/over': {
		'pending-changed': 'live over blurred pending 0 | accepted | []',
		'pending-changed/off': 'live over blurred idle 0 | ignored | []',
		'pointer-entered': 'live over blurred idle 0 | ignored | []',
		'pointer-entered/touch': 'live over blurred idle 0 | ignored | []',
		'pointer-left': 'live away blurred idle 0 | accepted | []',
		'pointer-pressed': 'live pressed blurred idle 0 | accepted | []',
		'pointer-pressed/disabled': 'live over blurred idle 0 | ignored | []',
		'pointer-released': 'live over blurred idle 0 | ignored | []',
		'pointer-released/touch': 'live over blurred idle 0 | ignored | []',
		focused: 'live over focused idle 0 | accepted | []',
		'focused/visible': 'live over focus-visible idle 0 | accepted | []',
		blurred: 'live over blurred idle 0 | ignored | []',
		'source-registered': 'live over blurred idle 1 | accepted | []',
		'source-unregistered': 'live over blurred idle 0 | ignored | []',
		'source-unregistered/other-kind': 'live over blurred idle 0 | ignored | []',
		destroyed: D,
	},
	'live/pressed': {
		'pending-changed': 'live pressed blurred pending 0 | accepted | []',
		'pending-changed/off': 'live pressed blurred idle 0 | ignored | []',
		'pointer-entered': 'live pressed blurred idle 0 | ignored | []',
		'pointer-entered/touch': 'live pressed blurred idle 0 | ignored | []',
		'pointer-left': 'live away blurred idle 0 | accepted | []',
		'pointer-pressed': 'live pressed blurred idle 0 | ignored | []',
		'pointer-pressed/disabled': 'live pressed blurred idle 0 | ignored | []',
		'pointer-released': 'live over blurred idle 0 | accepted | []',
		'pointer-released/touch': 'live away blurred idle 0 | accepted | []',
		focused: 'live pressed focused idle 0 | accepted | []',
		'focused/visible': 'live pressed focus-visible idle 0 | accepted | []',
		blurred: 'live pressed blurred idle 0 | ignored | []',
		'source-registered': 'live pressed blurred idle 1 | accepted | []',
		'source-unregistered': 'live pressed blurred idle 0 | ignored | []',
		'source-unregistered/other-kind': 'live pressed blurred idle 0 | ignored | []',
		destroyed: D,
	},
	'live/focused': {
		'pending-changed': 'live away focused pending 0 | accepted | [{"type":"announce"}]',
		'pending-changed/off': 'live away focused idle 0 | ignored | []',
		'pointer-entered': 'live over focused idle 0 | accepted | []',
		'pointer-entered/touch': 'live away focused idle 0 | ignored | []',
		'pointer-left': 'live away focused idle 0 | ignored | []',
		'pointer-pressed': 'live pressed focused idle 0 | accepted | []',
		'pointer-pressed/disabled': 'live away focused idle 0 | ignored | []',
		'pointer-released': 'live away focused idle 0 | ignored | []',
		'pointer-released/touch': 'live away focused idle 0 | ignored | []',
		focused: 'live away focused idle 0 | accepted | []',
		'focused/visible': 'live away focus-visible idle 0 | accepted | []',
		blurred: 'live away blurred idle 0 | accepted | []',
		'source-registered': 'live away focused idle 1 | accepted | []',
		'source-unregistered': 'live away focused idle 0 | ignored | []',
		'source-unregistered/other-kind': 'live away focused idle 0 | ignored | []',
		destroyed: D,
	},
	'live/pending': {
		'pending-changed': 'live away blurred pending 0 | ignored | []',
		'pending-changed/off': 'live away blurred idle 0 | accepted | []',
		'pointer-entered': 'live over blurred pending 0 | accepted | []',
		'pointer-entered/touch': 'live away blurred pending 0 | ignored | []',
		'pointer-left': 'live away blurred pending 0 | ignored | []',
		'pointer-pressed': 'live away blurred pending 0 | ignored | []',
		'pointer-pressed/disabled': 'live away blurred pending 0 | ignored | []',
		'pointer-released': 'live away blurred pending 0 | ignored | []',
		'pointer-released/touch': 'live away blurred pending 0 | ignored | []',
		focused: 'live away focused pending 0 | accepted | []',
		'focused/visible': 'live away focus-visible pending 0 | accepted | []',
		blurred: 'live away blurred pending 0 | ignored | []',
		'source-registered': 'live away blurred pending 1 | accepted | []',
		'source-unregistered': 'live away blurred pending 0 | ignored | []',
		'source-unregistered/other-kind': 'live away blurred pending 0 | ignored | []',
		destroyed: D,
	},
	'live/source': {
		'pending-changed': 'live away blurred pending 1 | accepted | []',
		'pending-changed/off': 'live away blurred idle 1 | ignored | []',
		'pointer-entered': 'live over blurred idle 1 | accepted | []',
		'pointer-entered/touch': 'live away blurred idle 1 | ignored | []',
		'pointer-left': 'live away blurred idle 1 | ignored | []',
		'pointer-pressed': 'live away blurred idle 1 | ignored | []',
		'pointer-pressed/disabled': 'live away blurred idle 1 | ignored | []',
		'pointer-released': 'live away blurred idle 1 | ignored | []',
		'pointer-released/touch': 'live away blurred idle 1 | ignored | []',
		focused: 'live away focused idle 1 | accepted | []',
		'focused/visible': 'live away focus-visible idle 1 | accepted | []',
		blurred: 'live away blurred idle 1 | ignored | []',
		'source-registered': 'live away blurred idle 2 | accepted | []',
		'source-unregistered': 'live away blurred idle 0 | accepted | []',
		'source-unregistered/other-kind': 'live away blurred idle 1 | ignored | []',
		destroyed: D,
	},
	destroyed: {
		'pending-changed': I,
		'pending-changed/off': I,
		'pointer-entered': I,
		'pointer-entered/touch': I,
		'pointer-left': I,
		'pointer-pressed': I,
		'pointer-pressed/disabled': I,
		'pointer-released': I,
		'pointer-released/touch': I,
		focused: I,
		'focused/visible': I,
		blurred: I,
		'source-registered': I,
		'source-unregistered': I,
		'source-unregistered/other-kind': I,
		destroyed: I,
	},
};

function describeState(state: BrnButtonState): string {
	switch (state.kind) {
		case 'live': {
			return [state.kind, state.pointer, state.focus, state.pending ? 'pending' : 'idle', state.sources.length].join(
				' ',
			);
		}
		case 'destroyed': {
			return state.kind;
		}
	}
}

function outcomeOf(row: Row, column: ColumnName): string {
	const { event, inputs } = columns[column];
	const step = nextBrnButtonState(starts[row], event, inputs);
	return [describeState(step.state), step.result, JSON.stringify(step.commands)].join(' | ');
}

function declared(source: string, union: string, discriminant: string): string[] {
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
		let stateKinds: string[] = [];
		let eventTypes: string[] = [];

		it('reads the declared kinds and event types', async () => {
			const source = await commands.readFile('button-next/src/lib/model/brn-button-model.ts');
			stateKinds = declared(source, 'BrnButtonState', 'kind');
			eventTypes = declared(source, 'BrnButtonEvent', 'type');
			expect(eventTypes.length).toBeGreaterThan(0);
		});

		it('has a row for every state kind', () => {
			expect([...new Set(Object.keys(table).map(typeOf))].sort()).toEqual(stateKinds);
		});

		it('has a column for every event type, and every row has every column', () => {
			expect([...new Set(Object.keys(columns).map(typeOf))].sort()).toEqual(eventTypes);
			expect(Object.entries(columns).map(([column, sent]) => [column, sent.event.type])).toEqual(
				Object.keys(columns).map((column) => [column, typeOf(column)]),
			);
			for (const row of Object.keys(table) as Row[]) expect(Object.keys(table[row])).toEqual(Object.keys(columns));
		});
	});
});
