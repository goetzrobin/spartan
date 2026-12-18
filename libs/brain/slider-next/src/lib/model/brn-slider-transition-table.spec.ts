import { describe, expect, it, test } from 'vitest';
import { commands } from 'vitest/browser';
import type { BrnSliderEvent, BrnSliderState } from './brn-slider-model';
import { nextBrnSliderState } from './brn-slider-steps';
import {
	BRN_SLIDER_TABLE_COLUMNS,
	BRN_SLIDER_TABLE_CONTEXT,
	BRN_SLIDER_TABLE_STARTS,
} from './brn-slider-table-fixture.test';

type Row = keyof typeof BRN_SLIDER_TABLE_STARTS;
type ColumnName = keyof typeof BRN_SLIDER_TABLE_COLUMNS;

const table: Record<Row, Record<ColumnName, string>> = {
	live: {
		'thumb-registered': 'live | accepted | []',
		'thumb-unregistered': 'live | accepted | []',
		'label-registered': 'live | accepted | []',
		'label-unregistered': 'live | ignored | []',
		'label-clicked': 'live | ignored | []',
		'thumb-resized': 'live | accepted | []',
		'control-resized': 'live | accepted | []',
		'control-pressed':
			'live/pressed | accepted | [{"type":"focus-thumb","index":1,"visible":false},{"type":"propose-change","cause":"down","origin":"track-press","value":[20,50],"thumbIndex":1,"swapped":false},{"type":"capture-pointer","pointerId":2}]',
		'pointer-moved': 'live | ignored | []',
		'pointer-released': 'live | ignored | []',
		'pointer-cancelled': 'live | ignored | []',
		'thumb-key-pressed':
			'live | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"propose-change","value":[20,59],"cause":"key","origin":"keyboard","thumbIndex":1,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/pointer-focus':
			'live | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"refocus-thumb","index":0},{"type":"propose-change","value":[60,60],"cause":"key","origin":"keyboard","thumbIndex":0,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-input-changed':
			'live | accepted | [{"type":"propose-change","value":[25,60],"cause":"input","origin":"input-change","thumbIndex":0,"swapped":false}]',
		'thumb-disabled-changed': 'live | ignored | []',
		'thumb-focused': 'live | accepted | []',
		'thumb-blurred': 'live | ignored | []',
		'change-settled': 'live | ignored | []',
		destroyed: 'destroyed | accepted | []',
	},
	'live/pressed': {
		'thumb-registered': 'live/pressed | accepted | []',
		'thumb-unregistered': 'live/pressed | accepted | []',
		'label-registered': 'live/pressed | ignored | []',
		'label-unregistered': 'live/pressed | accepted | []',
		'label-clicked': 'live/pressed | ignored | []',
		'thumb-resized': 'live/pressed | accepted | []',
		'control-resized': 'live/pressed | accepted | []',
		'control-pressed':
			'live/pressed | accepted | [{"type":"focus-thumb","index":1,"visible":false},{"type":"propose-change","cause":"down","origin":"track-press","value":[20,50],"thumbIndex":1,"swapped":false},{"type":"capture-pointer","pointerId":2}]',
		'pointer-moved':
			'live/pressed | accepted | [{"type":"propose-change","cause":"move","origin":"drag","value":[40,60],"thumbIndex":0,"swapped":false}]',
		'pointer-released':
			'live | accepted | [{"type":"commit-change","value":[30,60],"cause":"up","origin":"drag"},{"type":"release-pointer","pointerId":1}]',
		'pointer-cancelled':
			'live | accepted | [{"type":"commit-change","value":[30,60],"cause":"cancel","origin":"drag"},{"type":"release-pointer","pointerId":1}]',
		'thumb-key-pressed':
			'live/pressed | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"propose-change","value":[20,59],"cause":"key","origin":"keyboard","thumbIndex":1,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-key-pressed/pointer-focus':
			'live/pressed | accepted | [{"type":"stop-propagation","cause":"key"},{"type":"refocus-thumb","index":0},{"type":"propose-change","value":[60,60],"cause":"key","origin":"keyboard","thumbIndex":0,"swapped":false},{"type":"prevent-default","cause":"key"}]',
		'thumb-input-changed':
			'live/pressed | accepted | [{"type":"propose-change","value":[25,60],"cause":"input","origin":"input-change","thumbIndex":0,"swapped":false}]',
		'thumb-disabled-changed': 'live/pressed | accepted | [{"type":"release-focus"}]',
		'thumb-focused': 'live/pressed | accepted | []',
		'thumb-blurred': 'live/pressed | accepted | []',
		'change-settled': 'live/pressed | accepted | []',
		destroyed: 'destroyed | accepted | []',
	},
	destroyed: {
		'thumb-registered': 'destroyed | ignored | []',
		'thumb-unregistered': 'destroyed | ignored | []',
		'label-registered': 'destroyed | ignored | []',
		'label-unregistered': 'destroyed | ignored | []',
		'label-clicked': 'destroyed | ignored | []',
		'thumb-resized': 'destroyed | ignored | []',
		'control-resized': 'destroyed | ignored | []',
		'control-pressed': 'destroyed | ignored | []',
		'pointer-moved': 'destroyed | ignored | []',
		'pointer-released': 'destroyed | ignored | []',
		'pointer-cancelled': 'destroyed | ignored | []',
		'thumb-key-pressed': 'destroyed | ignored | []',
		'thumb-key-pressed/pointer-focus': 'destroyed | ignored | []',
		'thumb-input-changed': 'destroyed | ignored | []',
		'thumb-disabled-changed': 'destroyed | ignored | []',
		'thumb-focused': 'destroyed | ignored | []',
		'thumb-blurred': 'destroyed | ignored | []',
		'change-settled': 'destroyed | ignored | []',
		destroyed: 'destroyed | ignored | []',
	},
};

function rowOf(state: BrnSliderState): string {
	switch (state.kind) {
		case 'destroyed': {
			return 'destroyed';
		}
		case 'live': {
			return state.gesture.kind === 'pressed' ? 'live/pressed' : 'live';
		}
	}
}

function outcomeOf(row: Row, column: ColumnName): string {
	const event: BrnSliderEvent<string> = BRN_SLIDER_TABLE_COLUMNS[column];
	const step = nextBrnSliderState(BRN_SLIDER_TABLE_STARTS[row], event, BRN_SLIDER_TABLE_CONTEXT);
	return [rowOf(step.state), step.result.decision, JSON.stringify(step.commands)].join(' | ');
}

function declared(source: string, union: string, discriminant: string): string[] {
	const start = source.indexOf(`export type ${union}`);
	if (start === -1) throw new Error(`${union} is not declared in brn-slider-model.ts`);
	const end = source.indexOf('\n\n', start);
	const block = source.slice(start, end === -1 ? undefined : end);
	const found = [...block.matchAll(new RegExp(`\\b${discriminant}: '([^']+)'`, 'g'))].map((match) => match[1] ?? '');
	return [...new Set(found)].sort();
}

function typeOf(name: string): string {
	return name.split('/')[0] ?? name;
}

describe('slider transition table', () => {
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
		let gestureKinds: string[] = [];
		let eventTypes: string[] = [];

		it('reads the declared kinds and event types', async () => {
			const source = await commands.readFile('slider-next/src/lib/model/brn-slider-model.ts');
			stateKinds = declared(source, 'BrnSliderState', 'kind');
			gestureKinds = declared(source, 'BrnSliderGesture', 'kind');
			eventTypes = declared(source, 'BrnSliderEvent', 'type');
			expect(eventTypes.length).toBeGreaterThan(0);
		});

		it('has a row for every state kind and every gesture kind', () => {
			expect([...new Set(Object.keys(table).map(typeOf))].sort()).toEqual(stateKinds);
			const gestures = Object.keys(table).filter((row) => row.startsWith('live')).length;
			expect(gestures).toBe(gestureKinds.length);
			expect(Object.entries(BRN_SLIDER_TABLE_STARTS).map(([row, state]) => [row, rowOf(state)])).toEqual(
				Object.keys(BRN_SLIDER_TABLE_STARTS).map((row) => [row, row]),
			);
		});

		it('has a column for every event type, and every row has every column', () => {
			expect([...new Set(Object.keys(BRN_SLIDER_TABLE_COLUMNS).map(typeOf))].sort()).toEqual(eventTypes);
			for (const row of Object.keys(table) as Row[]) {
				expect(Object.keys(table[row])).toEqual(Object.keys(BRN_SLIDER_TABLE_COLUMNS));
			}
		});
	});
});
