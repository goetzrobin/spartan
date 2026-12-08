import { describe, expect, it, test } from 'vitest';
import type { BrnToggleEvent, BrnToggleState } from './brn-toggle-model';
import {
	type ColumnName,
	columns,
	columnType,
	outcomeOf,
	type Row,
	rowKind,
	rows,
} from './brn-toggle-table-fixture.test';
import { nextBrnToggleState } from './brn-toggle-update';

const table: Record<Row, Record<ColumnName, string>> = {
	unbound: {
		'inputs-bound': 'resting | {} | []',
		'pressed-input-changed/true': 'unbound | {"pressed":true,"control":"controlled"} | []',
		'pressed-input-changed/false': 'unbound | {"control":"controlled"} | []',
		'pressed-input-changed/undefined': 'unbound | {} | []',
		'default-pressed-input-changed/true': 'unbound | {"pressed":true} | []',
		'default-pressed-input-changed/false': 'unbound | {} | []',
		'disabled-input-changed/true': 'unbound | {"disabled":true} | []',
		'disabled-input-changed/false': 'unbound | {} | []',
		activated: 'unbound | {} | []',
		'program-toggle': 'unbound | {} | []',
		'change-cancelled': 'unbound | {} | []',
		'change-cancelled/stale': 'unbound | {} | []',
		'change-answered': 'unbound | {} | []',
		'change-answered/stale': 'unbound | {} | []',
		'form-value-written/true': 'unbound | {"seed":"form","pressed":true} | []',
		'form-value-written/false': 'unbound | {"seed":"form"} | []',
		'form-value-written/null': 'unbound | {"seed":"form"} | []',
		'form-disabled-changed/true': 'unbound | {"form":{"disabled":true,"change":null,"touched":null}} | []',
		'form-disabled-changed/false': 'unbound | {} | []',
		'form-change-registered': 'unbound | {"form":{"disabled":false,"change":"other-change","touched":null}} | []',
		'form-touched-registered': 'unbound | {"form":{"disabled":false,"change":null,"touched":"other-touched"}} | []',
		blurred: 'unbound | {} | []',
	},
	'unbound/controlled': {
		'inputs-bound': 'resting | {} | []',
		'pressed-input-changed/true': 'unbound | {} | []',
		'pressed-input-changed/false': 'unbound | {"pressed":false} | []',
		'pressed-input-changed/undefined': 'unbound | {"control":"uncontrolled"} | []',
		'default-pressed-input-changed/true': 'unbound | {} | []',
		'default-pressed-input-changed/false': 'unbound | {} | []',
		'disabled-input-changed/true': 'unbound | {"disabled":true} | []',
		'disabled-input-changed/false': 'unbound | {} | []',
		activated: 'unbound | {} | []',
		'program-toggle': 'unbound | {} | []',
		'change-cancelled': 'unbound | {} | []',
		'change-cancelled/stale': 'unbound | {} | []',
		'change-answered': 'unbound | {} | []',
		'change-answered/stale': 'unbound | {} | []',
		'form-value-written/true': 'unbound | {"seed":"form"} | []',
		'form-value-written/false': 'unbound | {"seed":"form"} | []',
		'form-value-written/null': 'unbound | {"seed":"form"} | []',
		'form-disabled-changed/true': 'unbound | {"form":{"disabled":true,"change":null,"touched":null}} | []',
		'form-disabled-changed/false': 'unbound | {} | []',
		'form-change-registered': 'unbound | {"form":{"disabled":false,"change":"other-change","touched":null}} | []',
		'form-touched-registered': 'unbound | {"form":{"disabled":false,"change":null,"touched":"other-touched"}} | []',
		blurred: 'unbound | {} | []',
	},
	'unbound/form-seeded': {
		'inputs-bound': 'resting | {} | []',
		'pressed-input-changed/true': 'unbound | {"control":"controlled"} | []',
		'pressed-input-changed/false': 'unbound | {"pressed":false,"control":"controlled"} | []',
		'pressed-input-changed/undefined': 'unbound | {} | []',
		'default-pressed-input-changed/true': 'unbound | {} | []',
		'default-pressed-input-changed/false': 'unbound | {} | []',
		'disabled-input-changed/true': 'unbound | {"disabled":true} | []',
		'disabled-input-changed/false': 'unbound | {} | []',
		activated: 'unbound | {} | []',
		'program-toggle': 'unbound | {} | []',
		'change-cancelled': 'unbound | {} | []',
		'change-cancelled/stale': 'unbound | {} | []',
		'change-answered': 'unbound | {} | []',
		'change-answered/stale': 'unbound | {} | []',
		'form-value-written/true': 'unbound | {} | []',
		'form-value-written/false': 'unbound | {"pressed":false} | []',
		'form-value-written/null': 'unbound | {"pressed":false} | []',
		'form-disabled-changed/true': 'unbound | {"form":{"disabled":true,"change":null,"touched":null}} | []',
		'form-disabled-changed/false': 'unbound | {} | []',
		'form-change-registered': 'unbound | {"form":{"disabled":false,"change":"other-change","touched":null}} | []',
		'form-touched-registered': 'unbound | {"form":{"disabled":false,"change":null,"touched":"other-touched"}} | []',
		blurred: 'unbound | {} | []',
	},
	resting: {
		'inputs-bound': 'resting | {} | []',
		'pressed-input-changed/true': 'resting | {"pressed":true,"control":"controlled"} | []',
		'pressed-input-changed/false': 'resting | {"control":"controlled"} | []',
		'pressed-input-changed/undefined': 'resting | {} | []',
		'default-pressed-input-changed/true': 'resting | {} | []',
		'default-pressed-input-changed/false': 'resting | {} | []',
		'disabled-input-changed/true': 'resting | {"disabled":true} | []',
		'disabled-input-changed/false': 'resting | {} | []',
		activated: 'asking | {"asks":1,"next":true} | [{"type":"ask-change","ask":1,"pressed":true}]',
		'program-toggle': 'asking | {"asks":1,"next":true} | [{"type":"ask-change","ask":1,"pressed":true}]',
		'change-cancelled': 'resting | {} | []',
		'change-cancelled/stale': 'resting | {} | []',
		'change-answered': 'resting | {} | []',
		'change-answered/stale': 'resting | {} | []',
		'form-value-written/true': 'resting | {"pressed":true} | []',
		'form-value-written/false': 'resting | {} | []',
		'form-value-written/null': 'resting | {} | []',
		'form-disabled-changed/true': 'resting | {"form":{"disabled":true,"change":null,"touched":null}} | []',
		'form-disabled-changed/false': 'resting | {} | []',
		'form-change-registered': 'resting | {"form":{"disabled":false,"change":"other-change","touched":null}} | []',
		'form-touched-registered': 'resting | {"form":{"disabled":false,"change":null,"touched":"other-touched"}} | []',
		blurred: 'resting | {} | []',
	},
	'resting/pressed': {
		'inputs-bound': 'resting | {} | []',
		'pressed-input-changed/true': 'resting | {"control":"controlled"} | []',
		'pressed-input-changed/false': 'resting | {"pressed":false,"control":"controlled"} | []',
		'pressed-input-changed/undefined': 'resting | {} | []',
		'default-pressed-input-changed/true': 'resting | {} | []',
		'default-pressed-input-changed/false': 'resting | {} | []',
		'disabled-input-changed/true': 'resting | {"disabled":true} | []',
		'disabled-input-changed/false': 'resting | {} | []',
		activated: 'asking | {"asks":1,"next":false} | [{"type":"ask-change","ask":1,"pressed":false}]',
		'program-toggle': 'asking | {"asks":1,"next":false} | [{"type":"ask-change","ask":1,"pressed":false}]',
		'change-cancelled': 'resting | {} | []',
		'change-cancelled/stale': 'resting | {} | []',
		'change-answered': 'resting | {} | []',
		'change-answered/stale': 'resting | {} | []',
		'form-value-written/true': 'resting | {} | []',
		'form-value-written/false': 'resting | {"pressed":false} | []',
		'form-value-written/null': 'resting | {"pressed":false} | []',
		'form-disabled-changed/true': 'resting | {"form":{"disabled":true,"change":null,"touched":null}} | []',
		'form-disabled-changed/false': 'resting | {} | []',
		'form-change-registered': 'resting | {"form":{"disabled":false,"change":"other-change","touched":null}} | []',
		'form-touched-registered': 'resting | {"form":{"disabled":false,"change":null,"touched":"other-touched"}} | []',
		blurred: 'resting | {} | []',
	},
	'resting/controlled': {
		'inputs-bound': 'resting | {} | []',
		'pressed-input-changed/true': 'resting | {"pressed":true} | []',
		'pressed-input-changed/false': 'resting | {} | []',
		'pressed-input-changed/undefined': 'resting | {"control":"uncontrolled"} | []',
		'default-pressed-input-changed/true': 'resting | {} | []',
		'default-pressed-input-changed/false': 'resting | {} | []',
		'disabled-input-changed/true': 'resting | {"disabled":true} | []',
		'disabled-input-changed/false': 'resting | {} | []',
		activated: 'asking | {"asks":1,"next":true} | [{"type":"ask-change","ask":1,"pressed":true}]',
		'program-toggle': 'asking | {"asks":1,"next":true} | [{"type":"ask-change","ask":1,"pressed":true}]',
		'change-cancelled': 'resting | {} | []',
		'change-cancelled/stale': 'resting | {} | []',
		'change-answered': 'resting | {} | []',
		'change-answered/stale': 'resting | {} | []',
		'form-value-written/true': 'resting | {} | []',
		'form-value-written/false': 'resting | {} | []',
		'form-value-written/null': 'resting | {} | []',
		'form-disabled-changed/true': 'resting | {"form":{"disabled":true,"change":null,"touched":null}} | []',
		'form-disabled-changed/false': 'resting | {} | []',
		'form-change-registered': 'resting | {"form":{"disabled":false,"change":"other-change","touched":null}} | []',
		'form-touched-registered': 'resting | {"form":{"disabled":false,"change":null,"touched":"other-touched"}} | []',
		blurred: 'resting | {} | []',
	},
	'resting/disabled': {
		'inputs-bound': 'resting | {} | []',
		'pressed-input-changed/true': 'resting | {"pressed":true,"control":"controlled"} | []',
		'pressed-input-changed/false': 'resting | {"control":"controlled"} | []',
		'pressed-input-changed/undefined': 'resting | {} | []',
		'default-pressed-input-changed/true': 'resting | {} | []',
		'default-pressed-input-changed/false': 'resting | {} | []',
		'disabled-input-changed/true': 'resting | {} | []',
		'disabled-input-changed/false': 'resting | {"disabled":false} | []',
		activated: 'resting | {} | []',
		'program-toggle': 'resting | {} | []',
		'change-cancelled': 'resting | {} | []',
		'change-cancelled/stale': 'resting | {} | []',
		'change-answered': 'resting | {} | []',
		'change-answered/stale': 'resting | {} | []',
		'form-value-written/true': 'resting | {"pressed":true} | []',
		'form-value-written/false': 'resting | {} | []',
		'form-value-written/null': 'resting | {} | []',
		'form-disabled-changed/true': 'resting | {"form":{"disabled":true,"change":null,"touched":null}} | []',
		'form-disabled-changed/false': 'resting | {} | []',
		'form-change-registered': 'resting | {"form":{"disabled":false,"change":"other-change","touched":null}} | []',
		'form-touched-registered': 'resting | {"form":{"disabled":false,"change":null,"touched":"other-touched"}} | []',
		blurred: 'resting | {} | []',
	},
	'resting/form-disabled': {
		'inputs-bound': 'resting | {} | []',
		'pressed-input-changed/true': 'resting | {"pressed":true,"control":"controlled"} | []',
		'pressed-input-changed/false': 'resting | {"control":"controlled"} | []',
		'pressed-input-changed/undefined': 'resting | {} | []',
		'default-pressed-input-changed/true': 'resting | {} | []',
		'default-pressed-input-changed/false': 'resting | {} | []',
		'disabled-input-changed/true': 'resting | {"disabled":true} | []',
		'disabled-input-changed/false': 'resting | {} | []',
		activated: 'resting | {} | []',
		'program-toggle': 'resting | {} | []',
		'change-cancelled': 'resting | {} | []',
		'change-cancelled/stale': 'resting | {} | []',
		'change-answered': 'resting | {} | []',
		'change-answered/stale': 'resting | {} | []',
		'form-value-written/true': 'resting | {"pressed":true} | []',
		'form-value-written/false': 'resting | {} | []',
		'form-value-written/null': 'resting | {} | []',
		'form-disabled-changed/true': 'resting | {} | []',
		'form-disabled-changed/false':
			'resting | {"form":{"disabled":false,"change":"on-change","touched":"on-touched"}} | []',
		'form-change-registered':
			'resting | {"form":{"disabled":true,"change":"other-change","touched":"on-touched"}} | []',
		'form-touched-registered':
			'resting | {"form":{"disabled":true,"change":"on-change","touched":"other-touched"}} | []',
		blurred: 'resting | {} | [{"type":"report-form-touched","to":"on-touched"}]',
	},
	'resting/form': {
		'inputs-bound': 'resting | {} | []',
		'pressed-input-changed/true': 'resting | {"pressed":true,"control":"controlled"} | []',
		'pressed-input-changed/false': 'resting | {"control":"controlled"} | []',
		'pressed-input-changed/undefined': 'resting | {} | []',
		'default-pressed-input-changed/true': 'resting | {} | []',
		'default-pressed-input-changed/false': 'resting | {} | []',
		'disabled-input-changed/true': 'resting | {"disabled":true} | []',
		'disabled-input-changed/false': 'resting | {} | []',
		activated: 'asking | {"asks":1,"next":true} | [{"type":"ask-change","ask":1,"pressed":true}]',
		'program-toggle': 'asking | {"asks":1,"next":true} | [{"type":"ask-change","ask":1,"pressed":true}]',
		'change-cancelled': 'resting | {} | []',
		'change-cancelled/stale': 'resting | {} | []',
		'change-answered': 'resting | {} | []',
		'change-answered/stale': 'resting | {} | []',
		'form-value-written/true': 'resting | {"pressed":true} | []',
		'form-value-written/false': 'resting | {} | []',
		'form-value-written/null': 'resting | {} | []',
		'form-disabled-changed/true':
			'resting | {"form":{"disabled":true,"change":"on-change","touched":"on-touched"}} | []',
		'form-disabled-changed/false': 'resting | {} | []',
		'form-change-registered':
			'resting | {"form":{"disabled":false,"change":"other-change","touched":"on-touched"}} | []',
		'form-touched-registered':
			'resting | {"form":{"disabled":false,"change":"on-change","touched":"other-touched"}} | []',
		blurred: 'resting | {} | [{"type":"report-form-touched","to":"on-touched"}]',
	},
	asking: {
		'inputs-bound': 'asking | {} | []',
		'pressed-input-changed/true': 'asking | {"pressed":true,"control":"controlled"} | []',
		'pressed-input-changed/false': 'asking | {"control":"controlled"} | []',
		'pressed-input-changed/undefined': 'asking | {} | []',
		'default-pressed-input-changed/true': 'asking | {} | []',
		'default-pressed-input-changed/false': 'asking | {} | []',
		'disabled-input-changed/true': 'asking | {"disabled":true} | []',
		'disabled-input-changed/false': 'asking | {} | []',
		activated: 'asking | {} | []',
		'program-toggle': 'asking | {} | []',
		'change-cancelled': 'resting | {} | []',
		'change-cancelled/stale': 'asking | {} | []',
		'change-answered': 'resting | {"pressed":true} | [{"type":"emit-pressed-change","pressed":true}]',
		'change-answered/stale': 'asking | {} | []',
		'form-value-written/true': 'resting | {"pressed":true} | []',
		'form-value-written/false': 'resting | {} | []',
		'form-value-written/null': 'resting | {} | []',
		'form-disabled-changed/true': 'asking | {"form":{"disabled":true,"change":null,"touched":null}} | []',
		'form-disabled-changed/false': 'asking | {} | []',
		'form-change-registered': 'asking | {"form":{"disabled":false,"change":"other-change","touched":null}} | []',
		'form-touched-registered': 'asking | {"form":{"disabled":false,"change":null,"touched":"other-touched"}} | []',
		blurred: 'asking | {} | []',
	},
	'asking/unpressing': {
		'inputs-bound': 'asking | {} | []',
		'pressed-input-changed/true': 'asking | {"control":"controlled"} | []',
		'pressed-input-changed/false': 'asking | {"pressed":false,"control":"controlled"} | []',
		'pressed-input-changed/undefined': 'asking | {} | []',
		'default-pressed-input-changed/true': 'asking | {} | []',
		'default-pressed-input-changed/false': 'asking | {} | []',
		'disabled-input-changed/true': 'asking | {"disabled":true} | []',
		'disabled-input-changed/false': 'asking | {} | []',
		activated: 'asking | {} | []',
		'program-toggle': 'asking | {} | []',
		'change-cancelled': 'resting | {} | []',
		'change-cancelled/stale': 'asking | {} | []',
		'change-answered': 'resting | {"pressed":false} | [{"type":"emit-pressed-change","pressed":false}]',
		'change-answered/stale': 'asking | {} | []',
		'form-value-written/true': 'resting | {} | []',
		'form-value-written/false': 'resting | {"pressed":false} | []',
		'form-value-written/null': 'resting | {"pressed":false} | []',
		'form-disabled-changed/true': 'asking | {"form":{"disabled":true,"change":null,"touched":null}} | []',
		'form-disabled-changed/false': 'asking | {} | []',
		'form-change-registered': 'asking | {"form":{"disabled":false,"change":"other-change","touched":null}} | []',
		'form-touched-registered': 'asking | {"form":{"disabled":false,"change":null,"touched":"other-touched"}} | []',
		blurred: 'asking | {} | []',
	},
	'asking/controlled': {
		'inputs-bound': 'asking | {} | []',
		'pressed-input-changed/true': 'asking | {"pressed":true} | []',
		'pressed-input-changed/false': 'asking | {} | []',
		'pressed-input-changed/undefined': 'asking | {"control":"uncontrolled"} | []',
		'default-pressed-input-changed/true': 'asking | {} | []',
		'default-pressed-input-changed/false': 'asking | {} | []',
		'disabled-input-changed/true': 'asking | {"disabled":true} | []',
		'disabled-input-changed/false': 'asking | {} | []',
		activated: 'asking | {} | []',
		'program-toggle': 'asking | {} | []',
		'change-cancelled': 'resting | {} | []',
		'change-cancelled/stale': 'asking | {} | []',
		'change-answered': 'resting | {} | [{"type":"emit-pressed-change","pressed":true}]',
		'change-answered/stale': 'asking | {} | []',
		'form-value-written/true': 'resting | {} | []',
		'form-value-written/false': 'resting | {} | []',
		'form-value-written/null': 'resting | {} | []',
		'form-disabled-changed/true': 'asking | {"form":{"disabled":true,"change":null,"touched":null}} | []',
		'form-disabled-changed/false': 'asking | {} | []',
		'form-change-registered': 'asking | {"form":{"disabled":false,"change":"other-change","touched":null}} | []',
		'form-touched-registered': 'asking | {"form":{"disabled":false,"change":null,"touched":"other-touched"}} | []',
		blurred: 'asking | {} | []',
	},
	'asking/form': {
		'inputs-bound': 'asking | {} | []',
		'pressed-input-changed/true': 'asking | {"pressed":true,"control":"controlled"} | []',
		'pressed-input-changed/false': 'asking | {"control":"controlled"} | []',
		'pressed-input-changed/undefined': 'asking | {} | []',
		'default-pressed-input-changed/true': 'asking | {} | []',
		'default-pressed-input-changed/false': 'asking | {} | []',
		'disabled-input-changed/true': 'asking | {"disabled":true} | []',
		'disabled-input-changed/false': 'asking | {} | []',
		activated: 'asking | {} | []',
		'program-toggle': 'asking | {} | []',
		'change-cancelled': 'resting | {} | []',
		'change-cancelled/stale': 'asking | {} | []',
		'change-answered':
			'resting | {"pressed":true} | [{"type":"emit-pressed-change","pressed":true},{"type":"report-form-change","to":"on-change","pressed":true}]',
		'change-answered/stale': 'asking | {} | []',
		'form-value-written/true': 'resting | {"pressed":true} | []',
		'form-value-written/false': 'resting | {} | []',
		'form-value-written/null': 'resting | {} | []',
		'form-disabled-changed/true':
			'asking | {"form":{"disabled":true,"change":"on-change","touched":"on-touched"}} | []',
		'form-disabled-changed/false': 'asking | {} | []',
		'form-change-registered':
			'asking | {"form":{"disabled":false,"change":"other-change","touched":"on-touched"}} | []',
		'form-touched-registered':
			'asking | {"form":{"disabled":false,"change":"on-change","touched":"other-touched"}} | []',
		blurred: 'asking | {} | [{"type":"report-form-touched","to":"on-touched"}]',
	},
	'asking/disabled': {
		'inputs-bound': 'asking | {} | []',
		'pressed-input-changed/true': 'asking | {"pressed":true,"control":"controlled"} | []',
		'pressed-input-changed/false': 'asking | {"control":"controlled"} | []',
		'pressed-input-changed/undefined': 'asking | {} | []',
		'default-pressed-input-changed/true': 'asking | {} | []',
		'default-pressed-input-changed/false': 'asking | {} | []',
		'disabled-input-changed/true': 'asking | {} | []',
		'disabled-input-changed/false': 'asking | {"disabled":false} | []',
		activated: 'asking | {} | []',
		'program-toggle': 'asking | {} | []',
		'change-cancelled': 'resting | {} | []',
		'change-cancelled/stale': 'asking | {} | []',
		'change-answered': 'resting | {} | []',
		'change-answered/stale': 'asking | {} | []',
		'form-value-written/true': 'resting | {"pressed":true} | []',
		'form-value-written/false': 'resting | {} | []',
		'form-value-written/null': 'resting | {} | []',
		'form-disabled-changed/true': 'asking | {"form":{"disabled":true,"change":null,"touched":null}} | []',
		'form-disabled-changed/false': 'asking | {} | []',
		'form-change-registered': 'asking | {"form":{"disabled":false,"change":"other-change","touched":null}} | []',
		'form-touched-registered': 'asking | {"form":{"disabled":false,"change":null,"touched":"other-touched"}} | []',
		blurred: 'asking | {} | []',
	},
};

const STATE_KINDS: Record<BrnToggleState<never, never>['kind'], true> = {
	unbound: true,
	resting: true,
	asking: true,
};

const EVENT_TYPES: Record<BrnToggleEvent<never, never>['type'], true> = {
	'inputs-bound': true,
	'pressed-input-changed': true,
	'default-pressed-input-changed': true,
	'disabled-input-changed': true,
	activated: true,
	'program-toggle': true,
	'change-cancelled': true,
	'change-answered': true,
	'form-value-written': true,
	'form-disabled-changed': true,
	'form-change-registered': true,
	'form-touched-registered': true,
	blurred: true,
};

const rowNames = Object.keys(rows) as Row[];
const columnNames = Object.keys(columns) as ColumnName[];

describe('the toggle transition table', () => {
	describe.each(rowNames)('%s', (row) => {
		test.each(columnNames)('%s', (column) => {
			const before = rows[row];
			expect(outcomeOf(before, nextBrnToggleState(before, columns[column]))).toBe(table[row][column]);
		});
	});

	it('has a row for every state kind', () => {
		expect(new Set(rowNames.map(rowKind))).toEqual(new Set(Object.keys(STATE_KINDS)));
	});

	it('has a column for every event type', () => {
		expect(new Set(columnNames.map(columnType))).toEqual(new Set(Object.keys(EVENT_TYPES)));
	});

	it('has an outcome for every pair', () => {
		for (const row of rowNames) expect(Object.keys(table[row]).sort()).toEqual([...columnNames].sort());
	});

	it('never changes the state it is given', () => {
		for (const row of rowNames) {
			const before = JSON.stringify(rows[row]);
			for (const column of columnNames) nextBrnToggleState(rows[row], columns[column]);
			expect(JSON.stringify(rows[row])).toBe(before);
		}
	});
});

describe('a change that is asked about', () => {
	it('is decided by the ask it belongs to: a late cancel of an earlier ask does not undo a later one', () => {
		const first = nextBrnToggleState(rows.resting, { type: 'activated' });
		const cancelled = nextBrnToggleState(first.state, { type: 'change-cancelled', ask: 1 });
		const second = nextBrnToggleState(cancelled.state, { type: 'program-toggle' });
		expect(second.commands).toEqual([{ type: 'ask-change', ask: 2, pressed: true }]);

		const staleAnswer = nextBrnToggleState(second.state, { type: 'change-answered', ask: 1 });
		expect(staleAnswer.state).toBe(second.state);
		const staleCancel = nextBrnToggleState(second.state, { type: 'change-cancelled', ask: 1 });
		expect(staleCancel.state).toBe(second.state);

		const answered = nextBrnToggleState(second.state, { type: 'change-answered', ask: 2 });
		expect(answered.state.kind).toBe('resting');
		expect(answered.state.pressed).toBe(true);
		expect(answered.commands).toEqual([{ type: 'emit-pressed-change', pressed: true }]);
	});

	it('reads the default only until the inputs are bound, and never over a controlled or a written value', () => {
		const seeded = nextBrnToggleState(rows.unbound, { type: 'default-pressed-input-changed', value: true });
		const bound = nextBrnToggleState(seeded.state, { type: 'inputs-bound' });
		expect(bound.state.pressed).toBe(true);
		const later = nextBrnToggleState(bound.state, { type: 'default-pressed-input-changed', value: false });
		expect(later.state).toBe(bound.state);
	});
});
