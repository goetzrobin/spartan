import { describe, expect, it, test } from 'vitest';
import { commands } from 'vitest/browser';
import {
	BRN_FORM_INITIAL,
	type BrnFormErrors,
	brnFormErrorsFor,
	type BrnFormEvent,
	type BrnFormState,
	brnFormSubmitted,
	nextBrnFormState,
} from './brn-form-model';

const ERRORS: BrnFormErrors = { email: 'Taken', tags: ['Too many', ''] };
const NEXT_ERRORS: BrnFormErrors = { name: 'Required' };

const starts = {
	idle: { kind: 'idle', errors: ERRORS, submits: 0 },
	submitted: { kind: 'submitted', errors: ERRORS, submits: 1 },
	destroyed: { kind: 'destroyed' },
} as const satisfies Record<string, BrnFormState>;
type Row = keyof typeof starts;

const columns = {
	'errors-input-changed': { type: 'errors-input-changed', errors: NEXT_ERRORS },
	'errors-input-changed/same': { type: 'errors-input-changed', errors: ERRORS },
	'error-cleared': { type: 'error-cleared', name: 'email' },
	'error-cleared/unknown': { type: 'error-cleared', name: 'phone' },
	'submit-attempted': { type: 'submit-attempted', cause: 'submit' },
	'submit-blocked': { type: 'submit-blocked' },
	'submit-passed': { type: 'submit-passed', cause: 'submit' },
	'validation-requested': { type: 'validation-requested', name: null },
	'validation-requested/named': { type: 'validation-requested', name: 'email' },
	destroyed: { type: 'destroyed' },
} as const satisfies Record<string, BrnFormEvent<string>>;
type ColumnName = keyof typeof columns;

function changes(before: BrnFormState, after: BrnFormState): Record<string, unknown> {
	const was: Record<string, unknown> = { ...before };
	return Object.fromEntries(
		Object.entries(after).filter(([key, value]) => JSON.stringify(was[key]) !== JSON.stringify(value)),
	);
}

function outcomeOf(row: Row, column: ColumnName): string {
	const step = nextBrnFormState<string>(starts[row], columns[column]);
	return [
		step.state.kind,
		step.result.decision,
		JSON.stringify(changes(starts[row], step.state)),
		JSON.stringify(step.commands),
	].join(' | ');
}

const table: Record<Row, Record<ColumnName, string>> = {
	idle: {
		'errors-input-changed': 'idle | accepted | {"errors":{"name":"Required"}} | []',
		'errors-input-changed/same': 'idle | ignored | {} | []',
		'error-cleared': 'idle | accepted | {"errors":{"tags":["Too many",""]}} | []',
		'error-cleared/unknown': 'idle | ignored | {} | []',
		'submit-attempted':
			'idle | accepted | {"submits":1} | [{"type":"validate-fields","name":null,"submit":true},{"type":"settle-submit","cause":"submit"}]',
		'submit-blocked': 'idle | ignored | {} | []',
		'submit-passed': 'submitted | accepted | {"kind":"submitted"} | [{"type":"emit-submit","cause":"submit"}]',
		'validation-requested': 'idle | accepted | {} | [{"type":"validate-fields","name":null,"submit":false}]',
		'validation-requested/named': 'idle | accepted | {} | [{"type":"validate-fields","name":"email","submit":false}]',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	submitted: {
		'errors-input-changed':
			'idle | accepted | {"kind":"idle","errors":{"name":"Required"}} | [{"type":"focus-first-invalid"}]',
		'errors-input-changed/same': 'submitted | ignored | {} | []',
		'error-cleared':
			'idle | accepted | {"kind":"idle","errors":{"tags":["Too many",""]}} | [{"type":"focus-first-invalid"}]',
		'error-cleared/unknown': 'submitted | ignored | {} | []',
		'submit-attempted':
			'submitted | accepted | {"submits":2} | [{"type":"validate-fields","name":null,"submit":true},{"type":"settle-submit","cause":"submit"}]',
		'submit-blocked': 'idle | accepted | {"kind":"idle"} | []',
		'submit-passed': 'submitted | accepted | {} | [{"type":"emit-submit","cause":"submit"}]',
		'validation-requested': 'submitted | accepted | {} | [{"type":"validate-fields","name":null,"submit":false}]',
		'validation-requested/named':
			'submitted | accepted | {} | [{"type":"validate-fields","name":"email","submit":false}]',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	destroyed: {
		'errors-input-changed': 'destroyed | ignored | {} | []',
		'errors-input-changed/same': 'destroyed | ignored | {} | []',
		'error-cleared': 'destroyed | ignored | {} | []',
		'error-cleared/unknown': 'destroyed | ignored | {} | []',
		'submit-attempted': 'destroyed | ignored | {} | []',
		'submit-blocked': 'destroyed | ignored | {} | []',
		'submit-passed': 'destroyed | ignored | {} | []',
		'validation-requested': 'destroyed | ignored | {} | []',
		'validation-requested/named': 'destroyed | ignored | {} | []',
		destroyed: 'destroyed | ignored | {} | []',
	},
};

describe('form transition table', () => {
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
		const source = await commands.readFile('field-next/src/lib/model/brn-form-model.ts');
		const pick = (union: string, discriminant: string): string[] => {
			const start = source.indexOf(`export type ${union}`);
			const block = source.slice(start, source.indexOf('\n\n', start));
			const found = [...block.matchAll(new RegExp(`\\b${discriminant}: '([^']+)'`, 'g'))].map(
				(match) => match[1] ?? '',
			);
			return [...new Set(found)].sort();
		};
		expect(Object.keys(table).sort()).toEqual(pick('BrnFormState', 'kind'));
		expect([...new Set(Object.keys(columns).map((column) => column.split('/')[0]))].sort()).toEqual(
			pick('BrnFormEvent', 'type'),
		);
		for (const row of Object.keys(table) as Row[]) expect(Object.keys(table[row])).toEqual(Object.keys(columns));
	});

	it('reads the errors of a field as a list without blanks', () => {
		expect(brnFormErrorsFor(starts.idle, 'email')).toEqual(['Taken']);
		expect(brnFormErrorsFor(starts.idle, 'tags')).toEqual(['Too many']);
		expect(brnFormErrorsFor(starts.idle, 'phone')).toEqual([]);
		expect(brnFormErrorsFor(starts.idle, null)).toEqual([]);
		expect(brnFormErrorsFor(starts.destroyed, 'email')).toEqual([]);
	});

	it('counts as submitted from the first attempt on', () => {
		expect(brnFormSubmitted(BRN_FORM_INITIAL)).toBe(false);
		expect(brnFormSubmitted(starts.submitted)).toBe(true);
	});
});
