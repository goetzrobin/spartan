import { describe, expect, it, test } from 'vitest';
import { commands } from 'vitest/browser';
import {
	BRN_FIELD_CHANGE_INITIAL,
	type BrnFieldChangeEvent,
	type BrnFieldChangeState,
	nextBrnFieldChangeState,
} from './brn-field-change-model';

const starts = {
	idle: { kind: 'idle', changes: 1 },
	announcing: { kind: 'announcing', changes: 1, value: 'a' },
	canceled: { kind: 'canceled', changes: 1, value: 'a' },
	destroyed: { kind: 'destroyed' },
} as const satisfies Record<string, BrnFieldChangeState<string>>;
type Row = keyof typeof starts;

const columns = {
	'input-observed': { type: 'input-observed', value: 'ab', cause: 'input' },
	'change-canceled': { type: 'change-canceled', id: 1 },
	'change-canceled/stale': { type: 'change-canceled', id: 7 },
	'change-announced': { type: 'change-announced', id: 1, prevented: false },
	'change-announced/prevented': { type: 'change-announced', id: 1, prevented: true },
	'change-announced/stale': { type: 'change-announced', id: 7, prevented: false },
	destroyed: { type: 'destroyed' },
} as const satisfies Record<string, BrnFieldChangeEvent<string, string>>;
type ColumnName = keyof typeof columns;

function outcomeOf(row: Row, column: ColumnName): string {
	const step = nextBrnFieldChangeState<string, string>(starts[row], columns[column]);
	return [step.state.kind, step.result.decision, JSON.stringify(step.state), JSON.stringify(step.commands)].join(' | ');
}

const table: Record<Row, Record<ColumnName, string>> = {
	idle: {
		'input-observed':
			'announcing | accepted | {"kind":"announcing","changes":2,"value":"ab"} | [{"type":"announce-change","id":2,"value":"ab","cause":"input"}]',
		'change-canceled': 'idle | ignored | {"kind":"idle","changes":1} | []',
		'change-canceled/stale': 'idle | ignored | {"kind":"idle","changes":1} | []',
		'change-announced': 'idle | ignored | {"kind":"idle","changes":1} | []',
		'change-announced/prevented': 'idle | ignored | {"kind":"idle","changes":1} | []',
		'change-announced/stale': 'idle | ignored | {"kind":"idle","changes":1} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	announcing: {
		'input-observed':
			'announcing | accepted | {"kind":"announcing","changes":2,"value":"ab"} | [{"type":"announce-change","id":2,"value":"ab","cause":"input"}]',
		'change-canceled': 'canceled | accepted | {"kind":"canceled","changes":1,"value":"a"} | []',
		'change-canceled/stale': 'announcing | ignored | {"kind":"announcing","changes":1,"value":"a"} | []',
		'change-announced': 'idle | accepted | {"kind":"idle","changes":1} | [{"type":"report-change","value":"a"}]',
		'change-announced/prevented':
			'idle | accepted | {"kind":"idle","changes":1} | [{"type":"report-dismissed","value":"a"}]',
		'change-announced/stale': 'announcing | ignored | {"kind":"announcing","changes":1,"value":"a"} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	canceled: {
		'input-observed':
			'announcing | accepted | {"kind":"announcing","changes":2,"value":"ab"} | [{"type":"announce-change","id":2,"value":"ab","cause":"input"}]',
		'change-canceled': 'canceled | ignored | {"kind":"canceled","changes":1,"value":"a"} | []',
		'change-canceled/stale': 'canceled | ignored | {"kind":"canceled","changes":1,"value":"a"} | []',
		'change-announced': 'idle | accepted | {"kind":"idle","changes":1} | [{"type":"report-dismissed","value":"a"}]',
		'change-announced/prevented':
			'idle | accepted | {"kind":"idle","changes":1} | [{"type":"report-dismissed","value":"a"}]',
		'change-announced/stale': 'canceled | ignored | {"kind":"canceled","changes":1,"value":"a"} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	destroyed: {
		'input-observed': 'destroyed | ignored | {"kind":"destroyed"} | []',
		'change-canceled': 'destroyed | ignored | {"kind":"destroyed"} | []',
		'change-canceled/stale': 'destroyed | ignored | {"kind":"destroyed"} | []',
		'change-announced': 'destroyed | ignored | {"kind":"destroyed"} | []',
		'change-announced/prevented': 'destroyed | ignored | {"kind":"destroyed"} | []',
		'change-announced/stale': 'destroyed | ignored | {"kind":"destroyed"} | []',
		destroyed: 'destroyed | ignored | {"kind":"destroyed"} | []',
	},
};

describe('field control change transition table', () => {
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
		const source = await commands.readFile('field-next/src/lib/model/brn-field-change-model.ts');
		const pick = (union: string, discriminant: string): string[] => {
			const start = source.indexOf(`export type ${union}`);
			const block = source.slice(start, source.indexOf('\n\n', start));
			const found = [...block.matchAll(new RegExp(`\\b${discriminant}: '([^']+)'`, 'g'))].map(
				(match) => match[1] ?? '',
			);
			return [...new Set(found)].sort();
		};
		expect(Object.keys(table).sort()).toEqual(pick('BrnFieldChangeState', 'kind'));
		expect([...new Set(Object.keys(columns).map((column) => column.split('/')[0]))].sort()).toEqual(
			pick('BrnFieldChangeEvent', 'type'),
		);
		for (const row of Object.keys(table) as Row[]) expect(Object.keys(table[row])).toEqual(Object.keys(columns));
	});

	it('announces each input once and tells the field only after the announcement ended', () => {
		const observed = nextBrnFieldChangeState<string, string>(BRN_FIELD_CHANGE_INITIAL, columns['input-observed']);
		expect(observed.commands).toEqual([{ type: 'announce-change', id: 1, value: 'ab', cause: 'input' }]);
		const canceled = nextBrnFieldChangeState<string, string>(observed.state, columns['change-canceled']);
		const ended = nextBrnFieldChangeState<string, string>(canceled.state, columns['change-announced']);
		expect(ended.commands).toEqual([{ type: 'report-dismissed', value: 'ab' }]);
		const late = nextBrnFieldChangeState<string, string>(ended.state, columns['change-canceled']);
		expect(late.result.decision).toBe('ignored');
	});
});
