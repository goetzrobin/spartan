import { describe, expect, it } from 'vitest';
import type { BrnFieldFormsFacts } from './brn-field-model';
import { brnFieldFormsClaimable } from './brn-field-reads';
import { nextBrnFieldState } from './brn-field-steps';
import {
	type ColumnName,
	columns,
	context,
	idle,
	OTHER_SOURCE,
	type Row,
	SOURCE,
	starts,
	type TestEvent,
	type TestState,
} from './brn-field-table-fixture.test';

const PROBE: BrnFieldFormsFacts = {
	status: 'valid',
	touched: true,
	dirty: true,
	submitted: false,
	filled: true,
	matched: null,
	tracksSubmit: true,
	errors: [],
	control: { name: 'probe' },
	form: null,
};
const THIRD = 'control-3';
const BINDINGS = [SOURCE, OTHER_SOURCE, THIRD] as const;

function accepted(state: TestState, binding: string): boolean {
	return (
		nextBrnFieldState(state, { type: 'forms-observed', source: binding, facts: PROBE }, context).result.decision ===
		'accepted'
	);
}

const unregistered = { ...idle, control: { kind: 'none' } } as const;
const held = { ...starts['idle/forms'], control: { kind: 'none' } } as const;
const nested = { ...starts['idle/forms/other'], control: { ...idle.control, formsBy: OTHER_SOURCE } } as const;

describe('who may claim the forms source of a field', () => {
	it('is the binding of the registered control, and no other', () => {
		expect(brnFieldFormsClaimable(idle, SOURCE)).toBe(true);
		expect(brnFieldFormsClaimable(idle, OTHER_SOURCE)).toBe(false);
		expect(brnFieldFormsClaimable(starts['idle/forms'], SOURCE)).toBe(true);
		expect(brnFieldFormsClaimable(starts['idle/forms'], OTHER_SOURCE)).toBe(false);
	});

	it('is any binding while no control is registered and the source is native', () => {
		for (const binding of BINDINGS) expect(brnFieldFormsClaimable(unregistered, binding)).toBe(true);
	});

	it('is only the holder while no control is registered and a binding holds the source', () => {
		expect(brnFieldFormsClaimable(held, SOURCE)).toBe(true);
		expect(brnFieldFormsClaimable(held, OTHER_SOURCE)).toBe(false);
		expect(brnFieldFormsClaimable(starts['idle/forms/other'], OTHER_SOURCE)).toBe(true);
		expect(brnFieldFormsClaimable(starts['idle/forms/other'], SOURCE)).toBe(false);
	});

	it('is the outer binding that owns the forms identity of a registered inner control', () => {
		expect(brnFieldFormsClaimable(nested, OTHER_SOURCE)).toBe(true);
		expect(brnFieldFormsClaimable(nested, SOURCE)).toBe(false);
		expect(brnFieldFormsClaimable({ ...nested, source: { kind: 'native' } }, OTHER_SOURCE)).toBe(true);
	});

	it('is nobody once the field is destroyed', () => {
		for (const binding of BINDINGS) expect(brnFieldFormsClaimable(starts.destroyed, binding)).toBe(false);
	});

	it('is exactly who the field accepts a forms observation from, in every row of its table', () => {
		const rows: readonly TestState[] = [
			...(Object.keys(starts) as Row[]).map((row) => starts[row]),
			unregistered,
			held,
			nested,
			{ ...nested, source: { kind: 'native' } },
		];
		for (const state of rows) {
			for (const binding of BINDINGS) expect(accepted(state, binding)).toBe(brnFieldFormsClaimable(state, binding));
		}
	});
});

function listedOnce(state: TestState): boolean {
	if (state.kind === 'destroyed') return true;
	const sources = [
		...state.earlier.map(({ entry }) => entry.source),
		...(state.control.kind === 'registered' ? [state.control.source] : []),
	];
	return (
		new Set(sources).size === sources.length && (state.control.kind === 'registered' || state.earlier.length === 0)
	);
}

function heldByItsControl(state: TestState): boolean {
	if (state.kind === 'destroyed' || state.control.kind === 'none' || state.source.kind === 'native') return true;
	return state.source.by === state.control.formsBy;
}

describe('a field with a registered control and a forms source', () => {
	it('always has the source held by the binding that owns the control, in every row and after every event', () => {
		for (const row of Object.keys(starts) as Row[]) {
			const start: TestState = starts[row];
			expect(heldByItsControl(start)).toBe(true);
			for (const column of Object.keys(columns) as ColumnName[]) {
				const next = nextBrnFieldState(start, columns[column] as TestEvent, context).state;
				expect(heldByItsControl(next), `${row} × ${column}`).toBe(true);
				expect(listedOnce(next), `${row} × ${column}`).toBe(true);
			}
		}
	});
});
