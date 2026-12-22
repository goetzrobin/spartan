import { describe, expect, it, test } from 'vitest';
import { commands } from 'vitest/browser';
import {
	type BrnFormErrors,
	brnFormErrorsFor,
	type BrnFormEvent,
	type BrnFormState,
	nextBrnFormState,
} from './brn-form-model';

const ERRORS: BrnFormErrors = { email: 'Taken', tags: ['Too many', ''] };
const NEXT_ERRORS: BrnFormErrors = { name: 'Required' };

const ON_BLUR = { kind: 'mode', mode: 'onBlur' } as const;

const FIELDS = [{ source: 'a', name: 'email', field: 'A' }] as const;

const starts = {
	idle: { kind: 'idle', errors: ERRORS, fields: FIELDS, reset: { kind: 'none' }, preventsDefault: true, trigger: null },
	'idle/resetting': {
		kind: 'idle',
		errors: ERRORS,
		fields: FIELDS,
		reset: { kind: 'awaiting-render' },
		preventsDefault: true,
		trigger: null,
	},
	'idle/allowing': {
		kind: 'idle',
		errors: ERRORS,
		fields: FIELDS,
		reset: { kind: 'none' },
		preventsDefault: false,
		trigger: null,
	},
	submitted: {
		kind: 'submitted',
		errors: ERRORS,
		fields: FIELDS,
		reset: { kind: 'none' },
		preventsDefault: true,
		trigger: null,
	},
	'submitted/resetting': {
		kind: 'submitted',
		errors: ERRORS,
		fields: FIELDS,
		reset: { kind: 'awaiting-render' },
		preventsDefault: true,
		trigger: null,
	},
	destroyed: { kind: 'destroyed' },
} as const satisfies Record<string, BrnFormState<string>>;
type Row = keyof typeof starts;

const columns = {
	'field-registered': { type: 'field-registered', source: 'b', name: 'name', field: 'B' },
	'field-registered/again': { type: 'field-registered', source: 'a', name: 'email', field: 'A2' },
	'field-renamed': { type: 'field-renamed', source: 'a', name: 'address' },
	'field-renamed/same': { type: 'field-renamed', source: 'a', name: 'email' },
	'field-renamed/unknown': { type: 'field-renamed', source: 'z', name: 'address' },
	'field-unregistered': { type: 'field-unregistered', source: 'a' },
	'field-unregistered/unknown': { type: 'field-unregistered', source: 'z' },
	'errors-input-changed': { type: 'errors-input-changed', errors: NEXT_ERRORS },
	'errors-input-changed/same': { type: 'errors-input-changed', errors: ERRORS },
	'prevents-default-input-changed': { type: 'prevents-default-input-changed', prevents: false },
	'prevents-default-input-changed/same': { type: 'prevents-default-input-changed', prevents: true },
	'trigger-changed': { type: 'trigger-changed', trigger: ON_BLUR },
	'trigger-changed/unset': { type: 'trigger-changed', trigger: null },
	'error-cleared': { type: 'error-cleared', name: 'email' },
	'error-cleared/unknown': { type: 'error-cleared', name: 'phone' },
	'submit-attempted': { type: 'submit-attempted', cause: 'submit' },
	'fields-settled': { type: 'fields-settled', cause: 'submit', blocked: ['A'] },
	'fields-settled/passed': { type: 'fields-settled', cause: 'submit', blocked: [] },
	'invalid-read': { type: 'invalid-read', blocked: ['A'] },
	'invalid-read/none': { type: 'invalid-read', blocked: [] },
	'reset-observed': { type: 'reset-observed' },
	'render-passed': { type: 'render-passed' },
	'validation-requested': { type: 'validation-requested', name: null },
	'validation-requested/named': { type: 'validation-requested', name: 'email' },
	'validation-requested/unknown': { type: 'validation-requested', name: 'phone' },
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
		'field-registered':
			'idle | accepted | {"fields":[{"source":"a","name":"email","field":"A"},{"source":"b","name":"name","field":"B"}]} | [{"type":"notify-errors","field":"B","errors":[]},{"type":"notify-trigger","fields":["B"],"trigger":null}]',
		'field-registered/again':
			'idle | accepted | {"fields":[{"source":"a","name":"email","field":"A2"}]} | [{"type":"notify-errors","field":"A2","errors":["Taken"]},{"type":"notify-trigger","fields":["A2"],"trigger":null}]',
		'field-renamed':
			'idle | accepted | {"fields":[{"source":"a","name":"address","field":"A"}]} | [{"type":"notify-errors","field":"A","errors":[]}]',
		'field-renamed/same': 'idle | ignored | {} | []',
		'field-renamed/unknown': 'idle | ignored | {} | []',
		'field-unregistered': 'idle | accepted | {"fields":[]} | []',
		'field-unregistered/unknown': 'idle | ignored | {} | []',
		'errors-input-changed':
			'idle | accepted | {"errors":{"name":"Required"}} | [{"type":"notify-errors","field":"A","errors":[]}]',
		'errors-input-changed/same': 'idle | ignored | {} | []',
		'prevents-default-input-changed': 'idle | accepted | {"preventsDefault":false} | []',
		'prevents-default-input-changed/same': 'idle | ignored | {} | []',
		'trigger-changed':
			'idle | accepted | {"trigger":{"kind":"mode","mode":"onBlur"}} | [{"type":"notify-trigger","fields":["A"],"trigger":{"kind":"mode","mode":"onBlur"}}]',
		'trigger-changed/unset': 'idle | ignored | {} | []',
		'error-cleared':
			'idle | accepted | {"errors":{"tags":["Too many",""]}} | [{"type":"notify-errors","field":"A","errors":[]}]',
		'error-cleared/unknown': 'idle | ignored | {} | []',
		'submit-attempted':
			'idle | accepted | {} | [{"type":"validate-field","submit":true,"field":"A"},{"type":"settle-submit","cause":"submit","fields":["A"]}]',
		'fields-settled':
			'idle | accepted | {} | [{"type":"prevent-submit","cause":"submit"},{"type":"focus-field","field":"A"}]',
		'fields-settled/passed':
			'submitted | accepted | {"kind":"submitted"} | [{"type":"emit-submit","cause":"submit","fields":["A"],"preventDefault":true}]',
		'invalid-read': 'idle | accepted | {} | [{"type":"focus-field","field":"A"}]',
		'invalid-read/none': 'idle | ignored | {} | []',
		'reset-observed': 'idle | accepted | {"reset":{"kind":"awaiting-render"}} | [{"type":"await-render"}]',
		'render-passed': 'idle | ignored | {} | []',
		'validation-requested': 'idle | accepted | {} | [{"type":"validate-field","submit":false,"field":"A"}]',
		'validation-requested/named': 'idle | accepted | {} | [{"type":"validate-field","submit":false,"field":"A"}]',
		'validation-requested/unknown': 'idle | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'idle/resetting': {
		'field-registered':
			'idle | accepted | {"fields":[{"source":"a","name":"email","field":"A"},{"source":"b","name":"name","field":"B"}]} | [{"type":"notify-errors","field":"B","errors":[]},{"type":"notify-trigger","fields":["B"],"trigger":null}]',
		'field-registered/again':
			'idle | accepted | {"fields":[{"source":"a","name":"email","field":"A2"}]} | [{"type":"notify-errors","field":"A2","errors":["Taken"]},{"type":"notify-trigger","fields":["A2"],"trigger":null}]',
		'field-renamed':
			'idle | accepted | {"fields":[{"source":"a","name":"address","field":"A"}]} | [{"type":"notify-errors","field":"A","errors":[]}]',
		'field-renamed/same': 'idle | ignored | {} | []',
		'field-renamed/unknown': 'idle | ignored | {} | []',
		'field-unregistered': 'idle | accepted | {"fields":[]} | []',
		'field-unregistered/unknown': 'idle | ignored | {} | []',
		'errors-input-changed':
			'idle | accepted | {"errors":{"name":"Required"}} | [{"type":"notify-errors","field":"A","errors":[]}]',
		'errors-input-changed/same': 'idle | ignored | {} | []',
		'prevents-default-input-changed': 'idle | accepted | {"preventsDefault":false} | []',
		'prevents-default-input-changed/same': 'idle | ignored | {} | []',
		'trigger-changed':
			'idle | accepted | {"trigger":{"kind":"mode","mode":"onBlur"}} | [{"type":"notify-trigger","fields":["A"],"trigger":{"kind":"mode","mode":"onBlur"}}]',
		'trigger-changed/unset': 'idle | ignored | {} | []',
		'error-cleared':
			'idle | accepted | {"errors":{"tags":["Too many",""]}} | [{"type":"notify-errors","field":"A","errors":[]}]',
		'error-cleared/unknown': 'idle | ignored | {} | []',
		'submit-attempted':
			'idle | accepted | {} | [{"type":"validate-field","submit":true,"field":"A"},{"type":"settle-submit","cause":"submit","fields":["A"]}]',
		'fields-settled':
			'idle | accepted | {} | [{"type":"prevent-submit","cause":"submit"},{"type":"focus-field","field":"A"}]',
		'fields-settled/passed':
			'submitted | accepted | {"kind":"submitted"} | [{"type":"emit-submit","cause":"submit","fields":["A"],"preventDefault":true}]',
		'invalid-read': 'idle | accepted | {} | [{"type":"focus-field","field":"A"}]',
		'invalid-read/none': 'idle | ignored | {} | []',
		'reset-observed': 'idle | accepted | {} | [{"type":"await-render"}]',
		'render-passed': 'idle | accepted | {"reset":{"kind":"none"}} | [{"type":"reset-fields","fields":["A"]}]',
		'validation-requested': 'idle | accepted | {} | [{"type":"validate-field","submit":false,"field":"A"}]',
		'validation-requested/named': 'idle | accepted | {} | [{"type":"validate-field","submit":false,"field":"A"}]',
		'validation-requested/unknown': 'idle | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'idle/allowing': {
		'field-registered':
			'idle | accepted | {"fields":[{"source":"a","name":"email","field":"A"},{"source":"b","name":"name","field":"B"}]} | [{"type":"notify-errors","field":"B","errors":[]},{"type":"notify-trigger","fields":["B"],"trigger":null}]',
		'field-registered/again':
			'idle | accepted | {"fields":[{"source":"a","name":"email","field":"A2"}]} | [{"type":"notify-errors","field":"A2","errors":["Taken"]},{"type":"notify-trigger","fields":["A2"],"trigger":null}]',
		'field-renamed':
			'idle | accepted | {"fields":[{"source":"a","name":"address","field":"A"}]} | [{"type":"notify-errors","field":"A","errors":[]}]',
		'field-renamed/same': 'idle | ignored | {} | []',
		'field-renamed/unknown': 'idle | ignored | {} | []',
		'field-unregistered': 'idle | accepted | {"fields":[]} | []',
		'field-unregistered/unknown': 'idle | ignored | {} | []',
		'errors-input-changed':
			'idle | accepted | {"errors":{"name":"Required"}} | [{"type":"notify-errors","field":"A","errors":[]}]',
		'errors-input-changed/same': 'idle | ignored | {} | []',
		'prevents-default-input-changed': 'idle | ignored | {} | []',
		'prevents-default-input-changed/same': 'idle | accepted | {"preventsDefault":true} | []',
		'trigger-changed':
			'idle | accepted | {"trigger":{"kind":"mode","mode":"onBlur"}} | [{"type":"notify-trigger","fields":["A"],"trigger":{"kind":"mode","mode":"onBlur"}}]',
		'trigger-changed/unset': 'idle | ignored | {} | []',
		'error-cleared':
			'idle | accepted | {"errors":{"tags":["Too many",""]}} | [{"type":"notify-errors","field":"A","errors":[]}]',
		'error-cleared/unknown': 'idle | ignored | {} | []',
		'submit-attempted':
			'idle | accepted | {} | [{"type":"validate-field","submit":true,"field":"A"},{"type":"settle-submit","cause":"submit","fields":["A"]}]',
		'fields-settled':
			'idle | accepted | {} | [{"type":"prevent-submit","cause":"submit"},{"type":"focus-field","field":"A"}]',
		'fields-settled/passed':
			'submitted | accepted | {"kind":"submitted"} | [{"type":"emit-submit","cause":"submit","fields":["A"],"preventDefault":false}]',
		'invalid-read': 'idle | accepted | {} | [{"type":"focus-field","field":"A"}]',
		'invalid-read/none': 'idle | ignored | {} | []',
		'reset-observed': 'idle | accepted | {"reset":{"kind":"awaiting-render"}} | [{"type":"await-render"}]',
		'render-passed': 'idle | ignored | {} | []',
		'validation-requested': 'idle | accepted | {} | [{"type":"validate-field","submit":false,"field":"A"}]',
		'validation-requested/named': 'idle | accepted | {} | [{"type":"validate-field","submit":false,"field":"A"}]',
		'validation-requested/unknown': 'idle | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	submitted: {
		'field-registered':
			'submitted | accepted | {"fields":[{"source":"a","name":"email","field":"A"},{"source":"b","name":"name","field":"B"}]} | [{"type":"notify-errors","field":"B","errors":[]},{"type":"notify-trigger","fields":["B"],"trigger":null}]',
		'field-registered/again':
			'submitted | accepted | {"fields":[{"source":"a","name":"email","field":"A2"}]} | [{"type":"notify-errors","field":"A2","errors":["Taken"]},{"type":"notify-trigger","fields":["A2"],"trigger":null}]',
		'field-renamed':
			'submitted | accepted | {"fields":[{"source":"a","name":"address","field":"A"}]} | [{"type":"notify-errors","field":"A","errors":[]}]',
		'field-renamed/same': 'submitted | ignored | {} | []',
		'field-renamed/unknown': 'submitted | ignored | {} | []',
		'field-unregistered': 'submitted | accepted | {"fields":[]} | []',
		'field-unregistered/unknown': 'submitted | ignored | {} | []',
		'errors-input-changed':
			'idle | accepted | {"kind":"idle","errors":{"name":"Required"}} | [{"type":"notify-errors","field":"A","errors":[]},{"type":"read-invalid","fields":["A"]}]',
		'errors-input-changed/same': 'submitted | ignored | {} | []',
		'prevents-default-input-changed': 'submitted | accepted | {"preventsDefault":false} | []',
		'prevents-default-input-changed/same': 'submitted | ignored | {} | []',
		'trigger-changed':
			'submitted | accepted | {"trigger":{"kind":"mode","mode":"onBlur"}} | [{"type":"notify-trigger","fields":["A"],"trigger":{"kind":"mode","mode":"onBlur"}}]',
		'trigger-changed/unset': 'submitted | ignored | {} | []',
		'error-cleared':
			'idle | accepted | {"kind":"idle","errors":{"tags":["Too many",""]}} | [{"type":"notify-errors","field":"A","errors":[]},{"type":"read-invalid","fields":["A"]}]',
		'error-cleared/unknown': 'submitted | ignored | {} | []',
		'submit-attempted':
			'submitted | accepted | {} | [{"type":"validate-field","submit":true,"field":"A"},{"type":"settle-submit","cause":"submit","fields":["A"]}]',
		'fields-settled':
			'idle | accepted | {"kind":"idle"} | [{"type":"prevent-submit","cause":"submit"},{"type":"focus-field","field":"A"}]',
		'fields-settled/passed':
			'submitted | accepted | {} | [{"type":"emit-submit","cause":"submit","fields":["A"],"preventDefault":true}]',
		'invalid-read': 'submitted | accepted | {} | [{"type":"focus-field","field":"A"}]',
		'invalid-read/none': 'submitted | ignored | {} | []',
		'reset-observed':
			'idle | accepted | {"kind":"idle","reset":{"kind":"awaiting-render"}} | [{"type":"await-render"}]',
		'render-passed': 'submitted | ignored | {} | []',
		'validation-requested': 'submitted | accepted | {} | [{"type":"validate-field","submit":false,"field":"A"}]',
		'validation-requested/named': 'submitted | accepted | {} | [{"type":"validate-field","submit":false,"field":"A"}]',
		'validation-requested/unknown': 'submitted | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'submitted/resetting': {
		'field-registered':
			'submitted | accepted | {"fields":[{"source":"a","name":"email","field":"A"},{"source":"b","name":"name","field":"B"}]} | [{"type":"notify-errors","field":"B","errors":[]},{"type":"notify-trigger","fields":["B"],"trigger":null}]',
		'field-registered/again':
			'submitted | accepted | {"fields":[{"source":"a","name":"email","field":"A2"}]} | [{"type":"notify-errors","field":"A2","errors":["Taken"]},{"type":"notify-trigger","fields":["A2"],"trigger":null}]',
		'field-renamed':
			'submitted | accepted | {"fields":[{"source":"a","name":"address","field":"A"}]} | [{"type":"notify-errors","field":"A","errors":[]}]',
		'field-renamed/same': 'submitted | ignored | {} | []',
		'field-renamed/unknown': 'submitted | ignored | {} | []',
		'field-unregistered': 'submitted | accepted | {"fields":[]} | []',
		'field-unregistered/unknown': 'submitted | ignored | {} | []',
		'errors-input-changed':
			'idle | accepted | {"kind":"idle","errors":{"name":"Required"}} | [{"type":"notify-errors","field":"A","errors":[]},{"type":"read-invalid","fields":["A"]}]',
		'errors-input-changed/same': 'submitted | ignored | {} | []',
		'prevents-default-input-changed': 'submitted | accepted | {"preventsDefault":false} | []',
		'prevents-default-input-changed/same': 'submitted | ignored | {} | []',
		'trigger-changed':
			'submitted | accepted | {"trigger":{"kind":"mode","mode":"onBlur"}} | [{"type":"notify-trigger","fields":["A"],"trigger":{"kind":"mode","mode":"onBlur"}}]',
		'trigger-changed/unset': 'submitted | ignored | {} | []',
		'error-cleared':
			'idle | accepted | {"kind":"idle","errors":{"tags":["Too many",""]}} | [{"type":"notify-errors","field":"A","errors":[]},{"type":"read-invalid","fields":["A"]}]',
		'error-cleared/unknown': 'submitted | ignored | {} | []',
		'submit-attempted':
			'submitted | accepted | {} | [{"type":"validate-field","submit":true,"field":"A"},{"type":"settle-submit","cause":"submit","fields":["A"]}]',
		'fields-settled':
			'idle | accepted | {"kind":"idle"} | [{"type":"prevent-submit","cause":"submit"},{"type":"focus-field","field":"A"}]',
		'fields-settled/passed':
			'submitted | accepted | {} | [{"type":"emit-submit","cause":"submit","fields":["A"],"preventDefault":true}]',
		'invalid-read': 'submitted | accepted | {} | [{"type":"focus-field","field":"A"}]',
		'invalid-read/none': 'submitted | ignored | {} | []',
		'reset-observed': 'idle | accepted | {"kind":"idle"} | [{"type":"await-render"}]',
		'render-passed': 'submitted | accepted | {"reset":{"kind":"none"}} | [{"type":"reset-fields","fields":["A"]}]',
		'validation-requested': 'submitted | accepted | {} | [{"type":"validate-field","submit":false,"field":"A"}]',
		'validation-requested/named': 'submitted | accepted | {} | [{"type":"validate-field","submit":false,"field":"A"}]',
		'validation-requested/unknown': 'submitted | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	destroyed: {
		'field-registered': 'destroyed | ignored | {} | []',
		'field-registered/again': 'destroyed | ignored | {} | []',
		'field-renamed': 'destroyed | ignored | {} | []',
		'field-renamed/same': 'destroyed | ignored | {} | []',
		'field-renamed/unknown': 'destroyed | ignored | {} | []',
		'field-unregistered': 'destroyed | ignored | {} | []',
		'field-unregistered/unknown': 'destroyed | ignored | {} | []',
		'errors-input-changed': 'destroyed | ignored | {} | []',
		'errors-input-changed/same': 'destroyed | ignored | {} | []',
		'prevents-default-input-changed': 'destroyed | ignored | {} | []',
		'prevents-default-input-changed/same': 'destroyed | ignored | {} | []',
		'trigger-changed': 'destroyed | ignored | {} | []',
		'trigger-changed/unset': 'destroyed | ignored | {} | []',
		'error-cleared': 'destroyed | ignored | {} | []',
		'error-cleared/unknown': 'destroyed | ignored | {} | []',
		'submit-attempted': 'destroyed | ignored | {} | []',
		'fields-settled': 'destroyed | ignored | {} | []',
		'fields-settled/passed': 'destroyed | ignored | {} | []',
		'invalid-read': 'destroyed | ignored | {} | []',
		'invalid-read/none': 'destroyed | ignored | {} | []',
		'reset-observed': 'destroyed | ignored | {} | []',
		'render-passed': 'destroyed | ignored | {} | []',
		'validation-requested': 'destroyed | ignored | {} | []',
		'validation-requested/named': 'destroyed | ignored | {} | []',
		'validation-requested/unknown': 'destroyed | ignored | {} | []',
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
		expect([...new Set(Object.keys(table).map((row) => row.split('/')[0]))].sort()).toEqual(
			pick('BrnFormState', 'kind'),
		);
		expect([...new Set(Object.keys(columns).map((column) => column.split('/')[0]))].sort()).toEqual(
			pick('BrnFormEvent', 'type'),
		);
		for (const row of Object.keys(table) as Row[]) expect(Object.keys(table[row])).toEqual(Object.keys(columns));
	});

	it('asks every field on its own, in order, before it settles the submit', () => {
		const second = { source: 'b', name: 'name', field: 'B' };
		const step = nextBrnFormState<string, string>(
			{ ...starts.idle, fields: [...FIELDS, second] },
			columns['submit-attempted'],
		);
		expect(step.commands).toEqual([
			{ type: 'validate-field', submit: true, field: 'A' },
			{ type: 'validate-field', submit: true, field: 'B' },
			{ type: 'settle-submit', cause: 'submit', fields: ['A', 'B'] },
		]);
	});

	it('reads the errors of a field as a list without blanks', () => {
		expect(brnFormErrorsFor(starts.idle, 'email')).toEqual(['Taken']);
		expect(brnFormErrorsFor(starts.idle, 'tags')).toEqual(['Too many']);
		expect(brnFormErrorsFor(starts.idle, 'phone')).toEqual([]);
		expect(brnFormErrorsFor(starts.idle, null)).toEqual([]);
		expect(brnFormErrorsFor(starts.destroyed, 'email')).toEqual([]);
	});
});
