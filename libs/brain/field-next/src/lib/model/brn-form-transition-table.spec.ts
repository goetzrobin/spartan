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

const FIELDS = [{ source: 'a', field: 'A' }] as const;

const starts = {
	idle: { kind: 'idle', errors: ERRORS, submits: 0, fields: FIELDS },
	submitted: { kind: 'submitted', errors: ERRORS, submits: 1, fields: FIELDS },
	destroyed: { kind: 'destroyed' },
} as const satisfies Record<string, BrnFormState<string>>;
type Row = keyof typeof starts;

const columns = {
	'field-registered': { type: 'field-registered', source: 'b', field: 'B' },
	'field-registered/again': { type: 'field-registered', source: 'a', field: 'A2' },
	'field-unregistered': { type: 'field-unregistered', source: 'a' },
	'field-unregistered/unknown': { type: 'field-unregistered', source: 'z' },
	'errors-input-changed': { type: 'errors-input-changed', errors: NEXT_ERRORS },
	'errors-input-changed/same': { type: 'errors-input-changed', errors: ERRORS },
	'error-cleared': { type: 'error-cleared', name: 'email' },
	'error-cleared/unknown': { type: 'error-cleared', name: 'phone' },
	'submit-attempted': { type: 'submit-attempted', cause: 'submit' },
	'submit-blocked': { type: 'submit-blocked' },
	'submit-passed': { type: 'submit-passed', cause: 'submit' },
	'reset-observed': { type: 'reset-observed' },
	'validation-requested': { type: 'validation-requested', name: null },
	'validation-requested/named': { type: 'validation-requested', name: 'email' },
	destroyed: { type: 'destroyed' },
} as const satisfies Record<string, BrnFormEvent<string, string>>;
type ColumnName = keyof typeof columns;

function changes(before: BrnFormState<string>, after: BrnFormState<string>): Record<string, unknown> {
	const was: Record<string, unknown> = { ...before };
	return Object.fromEntries(
		Object.entries(after).filter(([key, value]) => JSON.stringify(was[key]) !== JSON.stringify(value)),
	);
}

function outcomeOf(row: Row, column: ColumnName): string {
	const step = nextBrnFormState<string, string>(starts[row], columns[column]);
	return [
		step.state.kind,
		step.result.decision,
		JSON.stringify(changes(starts[row], step.state)),
		JSON.stringify(step.commands),
	].join(' | ');
}

const table: Record<Row, Record<ColumnName, string>> = {
	idle: {
		'field-registered': 'idle | accepted | {"fields":[{"source":"a","field":"A"},{"source":"b","field":"B"}]} | []',
		'field-registered/again': 'idle | accepted | {"fields":[{"source":"a","field":"A2"}]} | []',
		'field-unregistered': 'idle | accepted | {"fields":[]} | []',
		'field-unregistered/unknown': 'idle | ignored | {} | []',
		'errors-input-changed': 'idle | accepted | {"errors":{"name":"Required"}} | []',
		'errors-input-changed/same': 'idle | ignored | {} | []',
		'error-cleared': 'idle | accepted | {"errors":{"tags":["Too many",""]}} | []',
		'error-cleared/unknown': 'idle | ignored | {} | []',
		'submit-attempted':
			'idle | accepted | {"submits":1} | [{"type":"validate-fields","name":null,"submit":true,"fields":["A"]},{"type":"settle-submit","cause":"submit","fields":["A"]}]',
		'submit-blocked': 'idle | ignored | {} | []',
		'submit-passed':
			'submitted | accepted | {"kind":"submitted"} | [{"type":"emit-submit","cause":"submit","fields":["A"]}]',
		'reset-observed': 'idle | accepted | {} | [{"type":"reset-fields","fields":["A"]}]',
		'validation-requested':
			'idle | accepted | {} | [{"type":"validate-fields","name":null,"submit":false,"fields":["A"]}]',
		'validation-requested/named':
			'idle | accepted | {} | [{"type":"validate-fields","name":"email","submit":false,"fields":["A"]}]',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	submitted: {
		'field-registered':
			'submitted | accepted | {"fields":[{"source":"a","field":"A"},{"source":"b","field":"B"}]} | []',
		'field-registered/again': 'submitted | accepted | {"fields":[{"source":"a","field":"A2"}]} | []',
		'field-unregistered': 'submitted | accepted | {"fields":[]} | []',
		'field-unregistered/unknown': 'submitted | ignored | {} | []',
		'errors-input-changed':
			'idle | accepted | {"kind":"idle","errors":{"name":"Required"}} | [{"type":"focus-first-invalid","fields":["A"]}]',
		'errors-input-changed/same': 'submitted | ignored | {} | []',
		'error-cleared':
			'idle | accepted | {"kind":"idle","errors":{"tags":["Too many",""]}} | [{"type":"focus-first-invalid","fields":["A"]}]',
		'error-cleared/unknown': 'submitted | ignored | {} | []',
		'submit-attempted':
			'submitted | accepted | {"submits":2} | [{"type":"validate-fields","name":null,"submit":true,"fields":["A"]},{"type":"settle-submit","cause":"submit","fields":["A"]}]',
		'submit-blocked': 'idle | accepted | {"kind":"idle"} | []',
		'submit-passed': 'submitted | accepted | {} | [{"type":"emit-submit","cause":"submit","fields":["A"]}]',
		'reset-observed': 'idle | accepted | {"kind":"idle","submits":0} | [{"type":"reset-fields","fields":["A"]}]',
		'validation-requested':
			'submitted | accepted | {} | [{"type":"validate-fields","name":null,"submit":false,"fields":["A"]}]',
		'validation-requested/named':
			'submitted | accepted | {} | [{"type":"validate-fields","name":"email","submit":false,"fields":["A"]}]',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	destroyed: {
		'field-registered': 'destroyed | ignored | {} | []',
		'field-registered/again': 'destroyed | ignored | {} | []',
		'field-unregistered': 'destroyed | ignored | {} | []',
		'field-unregistered/unknown': 'destroyed | ignored | {} | []',
		'errors-input-changed': 'destroyed | ignored | {} | []',
		'errors-input-changed/same': 'destroyed | ignored | {} | []',
		'error-cleared': 'destroyed | ignored | {} | []',
		'error-cleared/unknown': 'destroyed | ignored | {} | []',
		'submit-attempted': 'destroyed | ignored | {} | []',
		'submit-blocked': 'destroyed | ignored | {} | []',
		'submit-passed': 'destroyed | ignored | {} | []',
		'reset-observed': 'destroyed | ignored | {} | []',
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
