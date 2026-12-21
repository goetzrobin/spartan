import { describe, expect, it, test } from 'vitest';
import {
	BRN_FORM_CONTROL_NO_MEMBER,
	type BrnFormControlMemberEvent,
	type BrnFormControlMemberState,
	type BrnHiddenInputFacts,
	brnFormControlMemberInput,
	brnFormControlMemberShape,
	brnHiddenInputType,
	nextBrnFormControlMember,
} from './brn-form-control-member';

type State = BrnFormControlMemberState<string>;
type Event = BrnFormControlMemberEvent<string>;

const rows: Record<'none' | 'registered' | 'registered/grown', State> = {
	none: BRN_FORM_CONTROL_NO_MEMBER,
	registered: { kind: 'registered', input: 'a', shape: 'collapsed' },
	'registered/grown': { kind: 'registered', input: 'a', shape: 'grown' },
};

const columns: Record<string, Event> = {
	'member-registered': { type: 'member-registered', input: 'a', role: 'hidden-value', owner: 'own-control' },
	'member-registered/other': { type: 'member-registered', input: 'b', role: 'hidden-value', owner: 'own-control' },
	'member-registered/native': { type: 'member-registered', input: 'b', role: 'native', owner: 'own-control' },
	'member-registered/nested': { type: 'member-registered', input: 'b', role: 'hidden-value', owner: 'nested-control' },
	'member-registered/nested-native': { type: 'member-registered', input: 'b', role: 'native', owner: 'nested-control' },
	'member-unregistered': { type: 'member-unregistered', input: 'a' },
	'member-unregistered/other': { type: 'member-unregistered', input: 'b' },
	'invalid-reported': { type: 'invalid-reported', input: 'a' },
	'invalid-reported/other': { type: 'invalid-reported', input: 'b' },
};

function describeState(state: State): string {
	return state.kind === 'none' ? 'none' : `registered ${state.input} ${state.shape}`;
}

const table: Record<keyof typeof rows, Record<keyof typeof columns, string>> = {
	none: {
		'member-registered': 'registered a collapsed',
		'member-registered/other': 'registered b collapsed',
		'member-registered/native': 'same',
		'member-registered/nested': 'same',
		'member-registered/nested-native': 'same',
		'member-unregistered': 'same',
		'member-unregistered/other': 'same',
		'invalid-reported': 'same',
		'invalid-reported/other': 'same',
	},
	registered: {
		'member-registered': 'registered a collapsed',
		'member-registered/other': 'registered b collapsed',
		'member-registered/native': 'same',
		'member-registered/nested': 'same',
		'member-registered/nested-native': 'same',
		'member-unregistered': 'none',
		'member-unregistered/other': 'same',
		'invalid-reported': 'registered a grown',
		'invalid-reported/other': 'same',
	},
	'registered/grown': {
		'member-registered': 'registered a collapsed',
		'member-registered/other': 'registered b collapsed',
		'member-registered/native': 'same',
		'member-registered/nested': 'same',
		'member-registered/nested-native': 'same',
		'member-unregistered': 'none',
		'member-unregistered/other': 'same',
		'invalid-reported': 'registered a grown',
		'invalid-reported/other': 'same',
	},
};

describe('form control member transition table', () => {
	for (const row of Object.keys(rows) as (keyof typeof rows)[]) {
		describe(row, () => {
			for (const column of Object.keys(columns)) {
				test(column, () => {
					const start = rows[row];
					const next = nextBrnFormControlMember(start, columns[column] as Event);
					expect(next.commands).toEqual([]);
					expect(next.state === start ? 'same' : describeState(next.state)).toBe(table[row][column]);
				});
			}
		});
	}
});

describe('form control member derived values', () => {
	it('names the registered input and its shape, and collapses any other input', () => {
		expect(brnFormControlMemberInput(rows.none)).toBeNull();
		expect(brnFormControlMemberInput(rows['registered/grown'])).toBe('a');
		expect(brnFormControlMemberShape(rows['registered/grown'], 'a')).toBe('grown');
		expect(brnFormControlMemberShape(rows['registered/grown'], 'b')).toBe('collapsed');
		expect(brnFormControlMemberShape(rows.none, 'a')).toBe('collapsed');
	});
});

describe('hidden input type', () => {
	const none: BrnHiddenInputFacts = {
		inField: false,
		named: false,
		autoCompleted: false,
		required: false,
		focusable: false,
	};

	it('is hidden when the control takes no part in a form', () => {
		expect(brnHiddenInputType(none)).toBe('hidden');
	});

	for (const fact of ['inField', 'named', 'autoCompleted', 'required', 'focusable'] as const) {
		it(`is a text input when ${fact} holds`, () => {
			expect(brnHiddenInputType({ ...none, [fact]: true })).toBeNull();
		});
	}
});
