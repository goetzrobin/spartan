import { describe, expect, it, test } from 'vitest';
import { commands } from 'vitest/browser';
import {
	BRN_LABELABLE_EMPTY,
	brnLabelableControlId,
	brnLabelableDescribedBy,
	brnLabelableInitial,
	brnLabelableLabelId,
	brnLabelableMessageIds,
	nextBrnLabelableState,
	type BrnLabelableEvent,
	type BrnLabelableState,
} from './brn-labelable-model';

const filled: BrnLabelableState = {
	scope: 'field',
	controls: [
		{ source: 'a', id: 'control-a', role: 'own' },
		{ source: 'b', id: 'control-b', role: 'own' },
	],
	label: { kind: 'registered', id: 'label-1' },
	messages: [
		{ kind: 'description', id: 'description-1' },
		{ kind: 'error', id: 'error-1', shown: true },
	],
};

const grouped: BrnLabelableState = {
	...filled,
	controls: [
		{ source: 'g', id: 'group-g', role: 'group' },
		{ source: 'a', id: 'control-a', role: 'governed' },
	],
};

const starts = {
	empty: BRN_LABELABLE_EMPTY,
	filled,
	grouped,
	'grouped/item': { ...grouped, scope: 'item' },
	'empty/item': brnLabelableInitial('item'),
} as const;
type Row = keyof typeof starts;

const columns = {
	'control-id-registered': { type: 'control-id-registered', source: 'a', id: 'control-a' },
	'control-id-registered/renamed': { type: 'control-id-registered', source: 'a', id: 'renamed' },
	'control-id-registered/other': { type: 'control-id-registered', source: 'c', id: 'control-c' },
	'grouped-control-id-registered/governed': {
		type: 'grouped-control-id-registered',
		source: 'a',
		id: 'control-a',
		role: 'governed',
	},
	'grouped-control-id-registered/group': {
		type: 'grouped-control-id-registered',
		source: 'c',
		id: 'group-c',
		role: 'group',
	},
	'control-id-unregistered': { type: 'control-id-unregistered', source: 'a' },
	'control-id-unregistered/unknown': { type: 'control-id-unregistered', source: 'z' },
	'label-registered': { type: 'label-registered', id: 'label-1' },
	'label-registered/other': { type: 'label-registered', id: 'label-2' },
	'label-unregistered': { type: 'label-unregistered', id: 'label-1' },
	'label-unregistered/other': { type: 'label-unregistered', id: 'label-2' },
	'message-registered': { type: 'message-registered', message: { kind: 'description', id: 'description-1' } },
	'message-registered/other': { type: 'message-registered', message: { kind: 'description', id: 'description-2' } },
	'message-registered/rematched': {
		type: 'message-registered',
		message: { kind: 'error', id: 'error-1', shown: false },
	},
	'message-unregistered': { type: 'message-unregistered', id: 'description-1' },
	'message-unregistered/unknown': { type: 'message-unregistered', id: 'description-9' },
} as const satisfies Record<string, BrnLabelableEvent>;
type ColumnName = keyof typeof columns;

function outcomeOf(row: Row, column: ColumnName): string {
	const step = nextBrnLabelableState(starts[row], columns[column]);
	return [
		step.result.decision,
		brnLabelableControlId(step.state) ?? '-',
		brnLabelableLabelId(step.state) ?? '-',
		brnLabelableDescribedBy(null, [], brnLabelableMessageIds(step.state)) ?? '-',
		step.state.controls.length,
	].join(' | ');
}

const table: Record<Row, Record<ColumnName, string>> = {
	empty: {
		'control-id-registered': 'accepted | control-a | - | - | 1',
		'control-id-registered/renamed': 'accepted | renamed | - | - | 1',
		'control-id-registered/other': 'accepted | control-c | - | - | 1',
		'grouped-control-id-registered/governed': 'accepted | - | - | - | 1',
		'grouped-control-id-registered/group': 'accepted | - | - | - | 1',
		'control-id-unregistered': 'ignored | - | - | - | 0',
		'control-id-unregistered/unknown': 'ignored | - | - | - | 0',
		'label-registered': 'accepted | - | label-1 | - | 0',
		'label-registered/other': 'accepted | - | label-2 | - | 0',
		'label-unregistered': 'ignored | - | - | - | 0',
		'label-unregistered/other': 'ignored | - | - | - | 0',
		'message-registered': 'accepted | - | - | description-1 | 0',
		'message-registered/other': 'accepted | - | - | description-2 | 0',
		'message-registered/rematched': 'accepted | - | - | - | 0',
		'message-unregistered': 'ignored | - | - | - | 0',
		'message-unregistered/unknown': 'ignored | - | - | - | 0',
	},
	filled: {
		'control-id-registered': 'ignored | control-a | label-1 | description-1 error-1 | 2',
		'control-id-registered/renamed': 'accepted | renamed | label-1 | description-1 error-1 | 2',
		'control-id-registered/other': 'accepted | control-a | label-1 | description-1 error-1 | 3',
		'grouped-control-id-registered/governed': 'accepted | control-b | label-1 | description-1 error-1 | 2',
		'grouped-control-id-registered/group': 'accepted | control-a | label-1 | description-1 error-1 | 3',
		'control-id-unregistered': 'accepted | control-b | label-1 | description-1 error-1 | 1',
		'control-id-unregistered/unknown': 'ignored | control-a | label-1 | description-1 error-1 | 2',
		'label-registered': 'ignored | control-a | label-1 | description-1 error-1 | 2',
		'label-registered/other': 'accepted | control-a | label-2 | description-1 error-1 | 2',
		'label-unregistered': 'accepted | control-a | - | description-1 error-1 | 2',
		'label-unregistered/other': 'ignored | control-a | label-1 | description-1 error-1 | 2',
		'message-registered': 'ignored | control-a | label-1 | description-1 error-1 | 2',
		'message-registered/other': 'accepted | control-a | label-1 | description-1 error-1 description-2 | 2',
		'message-registered/rematched': 'accepted | control-a | label-1 | description-1 | 2',
		'message-unregistered': 'accepted | control-a | label-1 | error-1 | 2',
		'message-unregistered/unknown': 'ignored | control-a | label-1 | description-1 error-1 | 2',
	},
	grouped: {
		'control-id-registered': 'accepted | control-a | label-1 | description-1 error-1 | 2',
		'control-id-registered/renamed': 'accepted | renamed | label-1 | description-1 error-1 | 2',
		'control-id-registered/other': 'accepted | control-c | label-1 | description-1 error-1 | 3',
		'grouped-control-id-registered/governed': 'ignored | - | label-1 | description-1 error-1 | 2',
		'grouped-control-id-registered/group': 'accepted | - | label-1 | description-1 error-1 | 3',
		'control-id-unregistered': 'accepted | - | label-1 | description-1 error-1 | 1',
		'control-id-unregistered/unknown': 'ignored | - | label-1 | description-1 error-1 | 2',
		'label-registered': 'ignored | - | label-1 | description-1 error-1 | 2',
		'label-registered/other': 'accepted | - | label-2 | description-1 error-1 | 2',
		'label-unregistered': 'accepted | - | - | description-1 error-1 | 2',
		'label-unregistered/other': 'ignored | - | label-1 | description-1 error-1 | 2',
		'message-registered': 'ignored | - | label-1 | description-1 error-1 | 2',
		'message-registered/other': 'accepted | - | label-1 | description-1 error-1 description-2 | 2',
		'message-registered/rematched': 'accepted | - | label-1 | description-1 | 2',
		'message-unregistered': 'accepted | - | label-1 | error-1 | 2',
		'message-unregistered/unknown': 'ignored | - | label-1 | description-1 error-1 | 2',
	},
	'grouped/item': {
		'control-id-registered': 'accepted | control-a | label-1 | description-1 error-1 | 2',
		'control-id-registered/renamed': 'accepted | renamed | label-1 | description-1 error-1 | 2',
		'control-id-registered/other': 'accepted | control-a | label-1 | description-1 error-1 | 3',
		'grouped-control-id-registered/governed': 'ignored | control-a | label-1 | description-1 error-1 | 2',
		'grouped-control-id-registered/group': 'accepted | control-a | label-1 | description-1 error-1 | 3',
		'control-id-unregistered': 'accepted | - | label-1 | description-1 error-1 | 1',
		'control-id-unregistered/unknown': 'ignored | control-a | label-1 | description-1 error-1 | 2',
		'label-registered': 'ignored | control-a | label-1 | description-1 error-1 | 2',
		'label-registered/other': 'accepted | control-a | label-2 | description-1 error-1 | 2',
		'label-unregistered': 'accepted | control-a | - | description-1 error-1 | 2',
		'label-unregistered/other': 'ignored | control-a | label-1 | description-1 error-1 | 2',
		'message-registered': 'ignored | control-a | label-1 | description-1 error-1 | 2',
		'message-registered/other': 'accepted | control-a | label-1 | description-1 error-1 description-2 | 2',
		'message-registered/rematched': 'accepted | control-a | label-1 | description-1 | 2',
		'message-unregistered': 'accepted | control-a | label-1 | error-1 | 2',
		'message-unregistered/unknown': 'ignored | control-a | label-1 | description-1 error-1 | 2',
	},
	'empty/item': {
		'control-id-registered': 'accepted | control-a | - | - | 1',
		'control-id-registered/renamed': 'accepted | renamed | - | - | 1',
		'control-id-registered/other': 'accepted | control-c | - | - | 1',
		'grouped-control-id-registered/governed': 'accepted | control-a | - | - | 1',
		'grouped-control-id-registered/group': 'accepted | - | - | - | 1',
		'control-id-unregistered': 'ignored | - | - | - | 0',
		'control-id-unregistered/unknown': 'ignored | - | - | - | 0',
		'label-registered': 'accepted | - | label-1 | - | 0',
		'label-registered/other': 'accepted | - | label-2 | - | 0',
		'label-unregistered': 'ignored | - | - | - | 0',
		'label-unregistered/other': 'ignored | - | - | - | 0',
		'message-registered': 'accepted | - | - | description-1 | 0',
		'message-registered/other': 'accepted | - | - | description-2 | 0',
		'message-registered/rematched': 'accepted | - | - | - | 0',
		'message-unregistered': 'ignored | - | - | - | 0',
		'message-unregistered/unknown': 'ignored | - | - | - | 0',
	},
};

describe('labelable transition table', () => {
	for (const row of Object.keys(table) as Row[]) {
		describe(row, () => {
			for (const column of Object.keys(table[row]) as ColumnName[]) {
				test(column, () => {
					expect(outcomeOf(row, column)).toBe(table[row][column]);
				});
			}
		});
	}

	it('has a column for every event type, and every row has every column', async () => {
		const source = await commands.readFile('field-next/src/lib/model/brn-labelable-model.ts');
		const start = source.indexOf('export type BrnLabelableEvent');
		const block = source.slice(start, source.indexOf('\n\n', start));
		const declared = [...new Set([...block.matchAll(/\btype: '([^']+)'/g)].map((match) => match[1] ?? ''))].sort();
		expect([...new Set(Object.keys(columns).map((column) => column.split('/')[0]))].sort()).toEqual(declared);
		for (const row of Object.keys(table) as Row[]) expect(Object.keys(table[row])).toEqual(Object.keys(columns));
	});

	it('puts the ids of the consumer first, then the inherited ones, each once', () => {
		const shown = brnLabelableMessageIds(filled);
		expect(brnLabelableDescribedBy('own error-1', ['outer'], shown)).toBe('own error-1 outer description-1');
		const hidden: BrnLabelableState = {
			...filled,
			messages: filled.messages.map((message) => (message.kind === 'error' ? { ...message, shown: false } : message)),
		};
		expect(brnLabelableMessageIds(hidden)).toEqual(['description-1']);
	});
});
