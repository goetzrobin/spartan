import { describe, expect, test } from 'vitest';
import type { BrnFormControlContext, BrnFormControlUpstream } from './brn-form-control-model';
import { nextBrnFormControlState } from './brn-form-control-steps';
import {
	type ColumnName,
	columns,
	type Row,
	rowOf,
	starts,
	type TestEvent,
} from './brn-form-control-table-fixture.test';
import { brnHeldOr } from './brn-form-control-views';

const upstreams = {
	'held/off': { held: { kind: 'upstream', value: false }, disabled: false },
	'held/on': { held: { kind: 'upstream', value: true }, disabled: false },
	disabled: { held: { kind: 'own' }, disabled: true },
} satisfies Record<string, BrnFormControlUpstream<boolean>>;

type Upstream = keyof typeof upstreams;

const rows = ['ready', 'ready/form', 'ready/announcing', 'ready/focused'] satisfies Row[];
const sent = [
	'change-proposed',
	'change-proposed/same',
	'change-announced',
	'change-canceled',
	'focused',
	'blurred',
	'form-value-written',
] satisfies ColumnName[];

type TableRow = (typeof rows)[number];
type TableColumn = (typeof sent)[number];

function outcomeOf(upstream: Upstream, row: TableRow, column: TableColumn): string {
	const context: BrnFormControlContext<boolean> = { equal: (a, b) => a === b, upstream: upstreams[upstream] };
	const before = starts[row];
	const step = nextBrnFormControlState(before, columns[column] as TestEvent, context);
	const value = step.state.kind === 'ready' ? step.state.value : null;
	return [rowOf(step.state), step.result.decision, `value ${String(value)}`, JSON.stringify(step.commands)].join(' | ');
}

const ANNOUNCE = '[{"type":"announce-change","id":1,"value":true,"cause":"click"}]';
const APPLY = '[{"type":"emit-change","value":true},{"type":"relay-change","value":true,"cause":"click"}]';
const APPLY_FORM = `[{"type":"report-change","listener":"onChange","value":true},${APPLY.slice(1)}`;

const table: Record<Upstream, Record<TableRow, Record<TableColumn, string>>> = {
	'held/off': {
		ready: {
			'change-proposed': `ready/announcing | accepted | value false | ${ANNOUNCE}`,
			'change-proposed/same': 'ready | ignored | value false | []',
			'change-announced': 'ready | ignored | value false | []',
			'change-canceled': 'ready | ignored | value false | []',
			focused: 'ready/focused | accepted | value false | []',
			blurred: 'ready | ignored | value false | []',
			'form-value-written': 'ready | accepted | value true | [{"type":"relay-value","value":true}]',
		},
		'ready/form': {
			'change-proposed': `ready/form/announcing | accepted | value false | ${ANNOUNCE}`,
			'change-proposed/same': 'ready/form | ignored | value false | []',
			'change-announced': 'ready/form | ignored | value false | []',
			'change-canceled': 'ready/form | ignored | value false | []',
			focused: 'ready/form/focused | accepted | value false | []',
			blurred: 'ready/form | ignored | value false | []',
			'form-value-written': 'ready/form | accepted | value true | [{"type":"relay-value","value":true}]',
		},
		'ready/announcing': {
			'change-proposed': 'ready/queued | accepted | value false | []',
			'change-proposed/same': 'ready/queued | accepted | value false | []',
			'change-announced': `ready | accepted | value false | ${APPLY}`,
			'change-canceled': 'ready | accepted | value false | []',
			focused: 'ready/focused | accepted | value false | []',
			blurred: 'ready/announcing | ignored | value false | []',
			'form-value-written': 'ready/announcing | accepted | value true | [{"type":"relay-value","value":true}]',
		},
		'ready/focused': {
			'change-proposed': `ready/focused | accepted | value false | ${ANNOUNCE}`,
			'change-proposed/same': 'ready/focused | ignored | value false | []',
			'change-announced': 'ready/focused | ignored | value false | []',
			'change-canceled': 'ready/focused | ignored | value false | []',
			focused: 'ready/focused | accepted | value false | []',
			blurred: 'ready | accepted | value false | [{"type":"emit-touched"}]',
			'form-value-written': 'ready/focused | accepted | value true | [{"type":"relay-value","value":true}]',
		},
	},
	'held/on': {
		ready: {
			'change-proposed': 'ready | ignored | value false | []',
			'change-proposed/same':
				'ready/announcing | accepted | value false | [{"type":"announce-change","id":1,"value":false,"cause":null}]',
			'change-announced': 'ready | ignored | value false | []',
			'change-canceled': 'ready | ignored | value false | []',
			focused: 'ready/focused | accepted | value false | []',
			blurred: 'ready | ignored | value false | []',
			'form-value-written': 'ready | accepted | value true | [{"type":"relay-value","value":true}]',
		},
		'ready/form': {
			'change-proposed': 'ready/form | ignored | value false | []',
			'change-proposed/same':
				'ready/form/announcing | accepted | value false | [{"type":"announce-change","id":1,"value":false,"cause":null}]',
			'change-announced': 'ready/form | ignored | value false | []',
			'change-canceled': 'ready/form | ignored | value false | []',
			focused: 'ready/form/focused | accepted | value false | []',
			blurred: 'ready/form | ignored | value false | []',
			'form-value-written': 'ready/form | accepted | value true | [{"type":"relay-value","value":true}]',
		},
		'ready/announcing': {
			'change-proposed': 'ready/queued | accepted | value false | []',
			'change-proposed/same': 'ready/queued | accepted | value false | []',
			'change-announced': `ready | accepted | value false | ${APPLY}`,
			'change-canceled': 'ready | accepted | value false | []',
			focused: 'ready/focused | accepted | value false | []',
			blurred: 'ready/announcing | ignored | value false | []',
			'form-value-written': 'ready/announcing | accepted | value true | [{"type":"relay-value","value":true}]',
		},
		'ready/focused': {
			'change-proposed': 'ready/focused | ignored | value false | []',
			'change-proposed/same':
				'ready/focused | accepted | value false | [{"type":"announce-change","id":1,"value":false,"cause":null}]',
			'change-announced': 'ready/focused | ignored | value false | []',
			'change-canceled': 'ready/focused | ignored | value false | []',
			focused: 'ready/focused | accepted | value false | []',
			blurred: 'ready | accepted | value false | [{"type":"emit-touched"}]',
			'form-value-written': 'ready/focused | accepted | value true | [{"type":"relay-value","value":true}]',
		},
	},
	disabled: {
		ready: {
			'change-proposed': 'ready | ignored | value false | []',
			'change-proposed/same': 'ready | ignored | value false | []',
			'change-announced': 'ready | ignored | value false | []',
			'change-canceled': 'ready | ignored | value false | []',
			focused: 'ready | ignored | value false | []',
			blurred: 'ready | ignored | value false | []',
			'form-value-written': 'ready | accepted | value true | [{"type":"relay-value","value":true}]',
		},
		'ready/form': {
			'change-proposed': 'ready/form | ignored | value false | []',
			'change-proposed/same': 'ready/form | ignored | value false | []',
			'change-announced': 'ready/form | ignored | value false | []',
			'change-canceled': 'ready/form | ignored | value false | []',
			focused: 'ready/form | ignored | value false | []',
			blurred: 'ready/form | ignored | value false | []',
			'form-value-written': 'ready/form | accepted | value true | [{"type":"relay-value","value":true}]',
		},
		'ready/announcing': {
			'change-proposed': 'ready/announcing | ignored | value false | []',
			'change-proposed/same': 'ready/announcing | ignored | value false | []',
			'change-announced': `ready | accepted | value true | ${APPLY.slice(0, -1)},{"type":"relay-value","value":true}]`,
			'change-canceled': 'ready | accepted | value false | []',
			focused: 'ready/announcing | ignored | value false | []',
			blurred: 'ready/announcing | ignored | value false | []',
			'form-value-written': 'ready/announcing | accepted | value true | [{"type":"relay-value","value":true}]',
		},
		'ready/focused': {
			'change-proposed': 'ready/focused | ignored | value false | []',
			'change-proposed/same': 'ready/focused | ignored | value false | []',
			'change-announced': 'ready/focused | ignored | value false | []',
			'change-canceled': 'ready/focused | ignored | value false | []',
			focused: 'ready/focused | ignored | value false | []',
			blurred: 'ready | accepted | value false | [{"type":"emit-touched"}]',
			'form-value-written': 'ready/focused | accepted | value true | [{"type":"relay-value","value":true}]',
		},
	},
};

describe('form control with an upstream', () => {
	for (const upstream of Object.keys(table) as Upstream[]) {
		describe(upstream, () => {
			for (const row of rows) {
				describe(row, () => {
					for (const column of sent) {
						test(column, () => {
							expect(outcomeOf(upstream, row, column)).toBe(table[upstream][row][column]);
						});
					}
				});
			}
		});
	}

	test('a held control reports the change to its form and relays it, and keeps its own value', () => {
		const context: BrnFormControlContext<boolean> = { equal: (a, b) => a === b, upstream: upstreams['held/off'] };
		const proposed = nextBrnFormControlState(starts['ready/form'], columns['change-proposed'], context);
		const settled = nextBrnFormControlState(proposed.state, columns['change-announced'], context);
		expect(settled.state).toMatchObject({ value: false, pending: { kind: 'none' } });
		expect(JSON.stringify(settled.commands)).toBe(APPLY_FORM);
	});

	test('the shown value is the held one', () => {
		expect(brnHeldOr({ kind: 'upstream', value: true }, false)).toBe(true);
		expect(brnHeldOr({ kind: 'own' }, false)).toBe(false);
	});
});
