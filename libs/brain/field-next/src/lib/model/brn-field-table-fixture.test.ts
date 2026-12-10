import { brnMs } from '@spartan-ng/brain/core';
import { brnInitialFieldState } from './brn-field-initial';
import type {
	BrnFieldContext,
	BrnFieldEvent,
	BrnFieldIdle,
	BrnFieldLive,
	BrnFieldNative,
	BrnFieldRegistered,
	BrnFieldSnapshot,
	BrnFieldState,
} from './brn-field-model';
import { nextBrnFieldState } from './brn-field-steps';
import { BRN_FIELD_NO_FLAGS } from './brn-field-validity';

export type TestState = BrnFieldState<string>;
export type TestLive = BrnFieldLive<string>;
export type TestEvent = BrnFieldEvent<string>;

export const HANDLE = 'input';
export const SOURCE = 'control-1';
export const OTHER_SOURCE = 'control-2';
export const UNKNOWN_SOURCE = 'control-3';
export const DEBOUNCE = brnMs(300);
const NO_DEBOUNCE = brnMs(0);
const STALE_ID = 99;

export const context: BrnFieldContext = {
	native: 'validated',
	trigger: { kind: 'mode', mode: 'onSubmit' },
	debounce: NO_DEBOUNCE,
};

export function onlyFocused(field: BrnFieldSnapshot): boolean {
	return field.invalid && field.focused;
}
export const ignoring: BrnFieldContext = { ...context, native: 'ignored' };

export const present: BrnFieldNative = { present: true, flags: BRN_FIELD_NO_FLAGS, message: '', target: '' };
export const missing: BrnFieldNative = {
	present: true,
	flags: { ...BRN_FIELD_NO_FLAGS, valueMissing: true },
	message: 'Fill out this field',
	target: '',
};
export const mismatched: BrnFieldNative = {
	present: true,
	flags: { ...BRN_FIELD_NO_FLAGS, typeMismatch: true },
	message: 'Enter an email',
	target: '',
};

const FORM_CONTROL = { name: 'form-control' } as const;
const SWAPPED_CONTROL = { name: 'swapped-control' } as const;
const SWAPPED_FORM = { name: 'swapped-form' } as const;

const EARLIER = {
	entry: {
		kind: 'registered',
		source: OTHER_SOURCE,
		formsBy: OTHER_SOURCE,
		name: 'backup',
		handle: 'other-input',
		disabled: false,
		invalid: true,
	},
	seen: 'kept',
	filled: true,
} as const;

const INSTALLED = { kind: 'installed', message: 'Taken', displaced: 'external', target: '' } as const;

const initial = brnInitialFieldState<string>();
if (initial.kind !== 'idle') throw new Error('the initial field state is idle');

const REGISTERED: BrnFieldRegistered<string> = {
	kind: 'registered',
	source: SOURCE,
	formsBy: SOURCE,
	name: 'email',
	handle: HANDLE,
	disabled: false,
	invalid: false,
};

export const idle: BrnFieldIdle<string> = {
	...initial,
	control: REGISTERED,
	initialValue: { kind: 'captured', value: '' },
	seen: '',
	commits: 1,
};

const invalid: BrnFieldIdle<string> = {
	...idle,
	modeInput: 'onBlur',
	touched: true,
	required: 'enforced',
	validity: { kind: 'invalid', flags: missing.flags, errors: [{ key: 'valueMissing', message: missing.message }] },
};

const formsSource = {
	kind: 'forms',
	by: SOURCE,
	status: 'invalid',
	touched: false,
	dirty: false,
	submitted: false,
	filled: false,
	matched: null,
	tracksSubmit: true,
	errors: [{ key: 'required', message: '' }],
	control: FORM_CONTROL,
	form: null,
} as const;

const forms: BrnFieldIdle<string> = { ...idle, modeInput: 'onBlur', source: formsSource };

export const starts = {
	idle,
	'idle/onBlur': { ...idle, modeInput: 'onBlur' },
	'idle/onChange': { ...idle, modeInput: 'onChange' },
	'idle/onChange/debounced': { ...idle, modeInput: 'onChange', debounceInput: DEBOUNCE },
	'idle/rule': { ...idle, showsInput: onlyFocused },
	'idle/settling': { ...idle, modeInput: 'onBlur', touched: true, blur: { kind: 'settling', value: 'b ' } },
	'idle/invalid': invalid,
	'idle/custom': {
		...invalid,
		modeInput: null,
		reveal: { kind: 'revealed', by: 'submit' },
		validity: {
			kind: 'invalid',
			flags: { ...BRN_FIELD_NO_FLAGS, customError: true },
			errors: [{ key: 'customError', message: 'Taken' }],
		},
		custom: { kind: 'installed', message: 'Taken', displaced: '', target: '' },
	},
	'idle/forced': { ...idle, forced: [OTHER_SOURCE] },
	'idle/stacked': { ...idle, earlier: [EARLIER] },
	'idle/forms/stacked': { ...forms, earlier: [EARLIER] },
	'idle/forms/stacked/nested': {
		...forms,
		control: { ...REGISTERED, formsBy: OTHER_SOURCE },
		earlier: [EARLIER],
		source: { ...formsSource, by: OTHER_SOURCE },
	},
	'idle/focused-early': { ...idle, focus: { kind: 'focused', source: UNKNOWN_SOURCE } },
	'idle/stacked/earlier-focused': { ...idle, earlier: [EARLIER], focus: { kind: 'focused', source: OTHER_SOURCE } },
	'idle/forms/stacked/earlier-focused': {
		...forms,
		earlier: [EARLIER],
		focus: { kind: 'focused', source: OTHER_SOURCE },
	},
	'idle/stacked/disabled': {
		...idle,
		focus: { kind: 'focused', source: SOURCE },
		earlier: [{ ...EARLIER, entry: { ...EARLIER.entry, disabled: true } }],
	},
	'idle/forms': forms,
	'idle/forms/other': {
		...forms,
		touched: true,
		dirty: true,
		filled: true,
		control: { kind: 'none' },
		source: { ...formsSource, by: OTHER_SOURCE, touched: true, dirty: true, filled: true },
	},
	'idle/forms/nested': {
		...forms,
		reveal: { kind: 'revealed', by: 'submit' },
		control: { ...REGISTERED, formsBy: OTHER_SOURCE },
		source: { ...formsSource, by: OTHER_SOURCE },
	},
	'idle/forms/touched': {
		...forms,
		touched: true,
		source: { ...formsSource, touched: true },
	},
	'idle/forms/untracked': { ...forms, source: { ...formsSource, tracksSubmit: false } },
	'idle/forms/revealed': {
		...forms,
		touched: true,
		reveal: { kind: 'revealed', by: 'submit' },
		source: { ...formsSource, touched: true },
	},
	debouncing: { ...idle, kind: 'debouncing', modeInput: 'onChange', debounceInput: DEBOUNCE, awaited: 'a' },
	committing: { ...idle, kind: 'committing', touched: true },
	validating: { ...idle, kind: 'validating', id: 1, candidate: 'a', deferred: false, shown: 'pending' },
	'validating/previous': {
		...idle,
		kind: 'validating',
		id: 1,
		candidate: 'a',
		deferred: false,
		shown: 'previous',
		validity: {
			kind: 'invalid',
			flags: { ...BRN_FIELD_NO_FLAGS, customError: true },
			errors: [{ key: 'customError', message: 'Taken' }],
		},
	},
	'validating/deferred': {
		...idle,
		kind: 'validating',
		id: 1,
		candidate: 'a',
		deferred: true,
		shown: 'pending',
		value: 'a',
		validity: { kind: 'pending' },
	},
	destroyed: { kind: 'destroyed' },
} as const satisfies Record<string, TestState>;

export type Row = keyof typeof starts;

export const columns = {
	'name-input-changed': { type: 'name-input-changed', name: 'user' },
	'disabled-input-changed': { type: 'disabled-input-changed', disabled: true },
	'invalid-input-changed': { type: 'invalid-input-changed', invalid: true },
	'touched-input-changed': { type: 'touched-input-changed', touched: true },
	'dirty-input-changed': { type: 'dirty-input-changed', dirty: true },
	'validation-mode-input-changed': { type: 'validation-mode-input-changed', mode: 'onChange' },
	'validation-mode-input-changed/onBlur': { type: 'validation-mode-input-changed', mode: 'onBlur' },
	'validation-mode-input-changed/unset': { type: 'validation-mode-input-changed', mode: null },
	'show-errors-input-changed': { type: 'show-errors-input-changed', shows: onlyFocused },
	'show-errors-input-changed/unset': { type: 'show-errors-input-changed', shows: null },
	'debounce-input-changed': { type: 'debounce-input-changed', debounce: DEBOUNCE },
	'debounce-input-changed/unset': { type: 'debounce-input-changed', debounce: null },
	'fieldset-disabled-changed': { type: 'fieldset-disabled-changed', disabled: true },
	'fieldset-disabled-changed/off': { type: 'fieldset-disabled-changed', disabled: false },
	'form-errors-changed': { type: 'form-errors-changed', errors: ['Taken'] },
	'form-errors-changed/none': { type: 'form-errors-changed', errors: [] },
	'form-trigger-changed': { type: 'form-trigger-changed', trigger: { kind: 'mode', mode: 'onBlur' } },
	'form-trigger-changed/unset': { type: 'form-trigger-changed', trigger: null },
	'control-registered': {
		type: 'control-registered',
		source: SOURCE,
		formsBy: SOURCE,
		role: 'own',
		name: 'email',
		value: 'b',
		filled: true,
		disabled: false,
		invalid: false,
		handle: HANDLE,
	},
	'control-registered/other': {
		type: 'control-registered',
		source: OTHER_SOURCE,
		formsBy: OTHER_SOURCE,
		role: 'own',
		name: null,
		value: 'b',
		filled: true,
		disabled: true,
		invalid: true,
		handle: HANDLE,
	},
	'control-registered/governed': {
		type: 'control-registered',
		source: OTHER_SOURCE,
		formsBy: OTHER_SOURCE,
		role: 'governed',
		name: null,
		value: 'b',
		filled: true,
		disabled: false,
		invalid: false,
		handle: HANDLE,
	},
	'control-registered/nested': {
		type: 'control-registered',
		source: SOURCE,
		formsBy: OTHER_SOURCE,
		role: 'own',
		name: 'email',
		value: 'b',
		filled: true,
		disabled: false,
		invalid: false,
		handle: HANDLE,
	},
	'control-unregistered': { type: 'control-unregistered', source: SOURCE },
	'control-unregistered/other': { type: 'control-unregistered', source: OTHER_SOURCE },
	'control-unregistered/unknown': { type: 'control-unregistered', source: UNKNOWN_SOURCE },
	'control-renamed': { type: 'control-renamed', source: SOURCE, name: 'mail' },
	'control-renamed/other': { type: 'control-renamed', source: OTHER_SOURCE, name: 'mail' },
	'control-renamed/other/same': { type: 'control-renamed', source: OTHER_SOURCE, name: 'backup' },
	'control-disabled-changed': { type: 'control-disabled-changed', source: SOURCE, disabled: true },
	'control-disabled-changed/other': { type: 'control-disabled-changed', source: OTHER_SOURCE, disabled: true },
	'control-invalid-changed': { type: 'control-invalid-changed', source: SOURCE, invalid: true },
	'control-invalid-changed/other': { type: 'control-invalid-changed', source: OTHER_SOURCE, invalid: true },
	'control-invalid-changed/other-cleared': { type: 'control-invalid-changed', source: OTHER_SOURCE, invalid: false },
	'control-focused': { type: 'control-focused', source: SOURCE, role: 'own' },
	'control-focused/other': { type: 'control-focused', source: OTHER_SOURCE, role: 'own' },
	'control-focused/unknown': { type: 'control-focused', source: UNKNOWN_SOURCE, role: 'own' },
	'control-focused/governed': { type: 'control-focused', source: SOURCE, role: 'governed' },
	'control-focus-released': { type: 'control-focus-released', source: SOURCE, role: 'own' },
	'control-focus-released/other': { type: 'control-focus-released', source: OTHER_SOURCE, role: 'own' },
	'control-focus-released/governed': {
		type: 'control-focus-released',
		source: SOURCE,
		role: 'governed',
	},
	'control-blurred': { type: 'control-blurred', source: SOURCE, role: 'own', value: 'b' },
	'control-blurred/other': { type: 'control-blurred', source: OTHER_SOURCE, role: 'own', value: 'b' },
	'control-blurred/unknown': { type: 'control-blurred', source: UNKNOWN_SOURCE, role: 'own', value: 'b' },
	'control-blurred/governed': { type: 'control-blurred', source: SOURCE, role: 'governed', value: 'b' },
	'render-passed': { type: 'render-passed', value: 'b' },
	'render-passed/same': { type: 'render-passed', value: 'b ' },
	'control-value-observed': { type: 'control-value-observed', source: SOURCE, value: 'b', filled: true },
	'control-value-observed/same': { type: 'control-value-observed', source: SOURCE, value: '', filled: false },
	'control-value-observed/other': {
		type: 'control-value-observed',
		source: OTHER_SOURCE,
		value: 'b',
		filled: true,
	},
	'control-value-observed/other/same': {
		type: 'control-value-observed',
		source: OTHER_SOURCE,
		value: 'kept',
		filled: true,
	},
	'control-value-dismissed': { type: 'control-value-dismissed', source: SOURCE, value: 'b' },
	'control-value-dismissed/other': { type: 'control-value-dismissed', source: OTHER_SOURCE, value: 'b' },
	'control-value-dismissed/unknown': { type: 'control-value-dismissed', source: UNKNOWN_SOURCE, value: 'b' },
	'control-value-changed': { type: 'control-value-changed', source: SOURCE, value: 'b', filled: true },
	'control-value-changed/emptied': { type: 'control-value-changed', source: SOURCE, value: '', filled: false },
	'control-value-changed/other': { type: 'control-value-changed', source: OTHER_SOURCE, value: 'b', filled: true },
	'control-value-changed/other/emptied': {
		type: 'control-value-changed',
		source: OTHER_SOURCE,
		value: '',
		filled: false,
	},
	'control-value-changed/unknown': { type: 'control-value-changed', source: UNKNOWN_SOURCE, value: 'b', filled: true },
	'control-committed': { type: 'control-committed', source: SOURCE, value: 'b', deferred: false },
	'control-committed/deferred': { type: 'control-committed', source: SOURCE, value: 'b', deferred: true },
	'control-committed/other': { type: 'control-committed', source: OTHER_SOURCE, value: 'b', deferred: false },
	'control-committed/unknown': { type: 'control-committed', source: UNKNOWN_SOURCE, value: 'b', deferred: false },
	'forms-observed': {
		type: 'forms-observed',
		source: SOURCE,
		facts: {
			status: 'invalid',
			touched: true,
			dirty: true,
			submitted: false,
			filled: false,
			matched: null,
			tracksSubmit: true,
			errors: [{ key: 'required', message: '' }],
			control: FORM_CONTROL,
			form: null,
		},
	},
	'forms-observed/valid': {
		type: 'forms-observed',
		source: SOURCE,
		facts: {
			status: 'valid',
			touched: true,
			dirty: true,
			submitted: false,
			filled: false,
			matched: null,
			tracksSubmit: true,
			errors: [],
			control: FORM_CONTROL,
			form: null,
		},
	},
	'forms-observed/disabled': {
		type: 'forms-observed',
		source: SOURCE,
		facts: {
			status: 'disabled',
			touched: false,
			dirty: false,
			submitted: false,
			filled: false,
			matched: null,
			tracksSubmit: true,
			errors: [],
			control: FORM_CONTROL,
			form: null,
		},
	},
	'forms-observed/other': {
		type: 'forms-observed',
		source: OTHER_SOURCE,
		facts: {
			status: 'valid',
			touched: true,
			dirty: true,
			submitted: false,
			filled: false,
			matched: null,
			tracksSubmit: true,
			errors: [],
			control: FORM_CONTROL,
			form: null,
		},
	},
	'forms-observed/pristine': {
		type: 'forms-observed',
		source: SOURCE,
		facts: {
			status: 'invalid',
			touched: false,
			dirty: false,
			submitted: false,
			filled: false,
			matched: null,
			tracksSubmit: true,
			errors: [{ key: 'required', message: '' }],
			control: FORM_CONTROL,
			form: null,
		},
	},
	'forms-observed/swapped': {
		type: 'forms-observed',
		source: SOURCE,
		facts: {
			status: 'invalid',
			touched: false,
			dirty: false,
			submitted: false,
			filled: false,
			matched: null,
			tracksSubmit: true,
			errors: [{ key: 'required', message: '' }],
			control: SWAPPED_CONTROL,
			form: null,
		},
	},
	'forms-observed/form-swapped': {
		type: 'forms-observed',
		source: SOURCE,
		facts: {
			status: 'invalid',
			touched: false,
			dirty: false,
			submitted: false,
			filled: false,
			matched: null,
			tracksSubmit: true,
			errors: [{ key: 'required', message: '' }],
			control: FORM_CONTROL,
			form: SWAPPED_FORM,
		},
	},
	'forms-released': { type: 'forms-released', source: SOURCE },
	'forms-released/other': { type: 'forms-released', source: OTHER_SOURCE },
	'form-submitted': { type: 'form-submitted', value: 'b' },
	'form-submit-observed': { type: 'form-submit-observed', source: SOURCE },
	'form-submit-observed/other': { type: 'form-submit-observed', source: OTHER_SOURCE },
	'form-reset': { type: 'form-reset', value: '', filled: false },
	'forms-reset': { type: 'forms-reset', source: SOURCE },
	'forms-reset/other': { type: 'forms-reset', source: OTHER_SOURCE },
	'validation-requested': { type: 'validation-requested', value: 'b' },
	'validate-called': { type: 'validate-called', value: 'b' },
	'custom-validity-inspected': {
		type: 'custom-validity-inspected',
		custom: INSTALLED,
		present: true,
		message: 'Taken',
		then: { kind: 'read', id: 1, value: 'b', phase: 'commit' },
	},
	'custom-validity-inspected/replaced': {
		type: 'custom-validity-inspected',
		custom: INSTALLED,
		present: true,
		message: 'external',
		then: { kind: 'none' },
	},
	'custom-validity-inspected/stale': {
		type: 'custom-validity-inspected',
		custom: INSTALLED,
		present: true,
		message: 'Taken',
		then: { kind: 'read', id: 99, value: 'b', phase: 'commit' },
	},
	'wait-elapsed': { type: 'wait-elapsed' },
	'submit-wait-ended': { type: 'submit-wait-ended', value: 'c' },
	'validity-read': { type: 'validity-read', id: 1, value: 'b', phase: 'commit', native: present },
	'validity-read/missing': { type: 'validity-read', id: 1, value: '', phase: 'commit', native: missing },
	'validity-read/mismatched': { type: 'validity-read', id: 1, value: 'b', phase: 'commit', native: mismatched },
	'validity-read/revalidate': { type: 'validity-read', id: 1, value: 'b', phase: 'revalidate', native: present },
	'validity-read/revalidate/missing': { type: 'validity-read', id: 1, value: '', phase: 'revalidate', native: missing },
	'validity-read/revalidate/mismatched': {
		type: 'validity-read',
		id: 1,
		value: 'b',
		phase: 'revalidate',
		native: { ...mismatched, flags: { ...mismatched.flags, valueMissing: true } },
	},
	'validity-read/resolved': { type: 'validity-read', id: 1, value: 'b', phase: 'resolved', native: present },
	'validity-read/stale': { type: 'validity-read', id: STALE_ID, value: 'b', phase: 'commit', native: present },
	'validator-deferred': { type: 'validator-deferred', id: 1, native: present },
	'validator-deferred/stale': { type: 'validator-deferred', id: STALE_ID, native: present },
	'validator-returned': { type: 'validator-returned', id: 1, errors: [], native: present },
	'validator-returned/errors': { type: 'validator-returned', id: 1, errors: ['Taken', 'Too short'], native: present },
	'validator-returned/stale': { type: 'validator-returned', id: STALE_ID, errors: ['Taken'], native: present },
	'validator-failed': { type: 'validator-failed', id: 1 },
	'validator-failed/stale': { type: 'validator-failed', id: STALE_ID },
	destroyed: { type: 'destroyed' },
} as const satisfies Record<string, TestEvent>;

export type ColumnName = keyof typeof columns;

function earlierFocused(state: TestLive): boolean {
	return state.focus.kind === 'focused' && state.focus.source !== SOURCE;
}

function featureOf(state: TestLive): string | null {
	switch (state.kind) {
		case 'debouncing':
		case 'committing': {
			return null;
		}
		case 'validating': {
			if (state.deferred) return 'deferred';
			return state.shown === 'previous' ? 'previous' : null;
		}
		case 'idle': {
			if (state.source.kind === 'forms') {
				if (state.earlier.length > 0) {
					if (state.source.by !== SOURCE) return 'forms/stacked/nested';
					return earlierFocused(state) ? 'forms/stacked/earlier-focused' : 'forms/stacked';
				}
				if (state.source.by !== SOURCE) return state.control.kind === 'registered' ? 'forms/nested' : 'forms/other';
				if (!state.source.tracksSubmit) return 'forms/untracked';
				if (state.reveal.kind === 'revealed') return 'forms/revealed';
				return state.source.touched ? 'forms/touched' : 'forms';
			}
			if (state.earlier.length > 0) {
				if (state.earlier.some(({ entry }) => entry.disabled)) return 'stacked/disabled';
				return earlierFocused(state) ? 'stacked/earlier-focused' : 'stacked';
			}
			if (state.focus.kind === 'focused' && state.focus.source === UNKNOWN_SOURCE) return 'focused-early';
			if (state.custom.kind === 'installed') return 'custom';
			if (state.validity.kind === 'invalid') return 'invalid';
			if (state.blur.kind === 'settling') return 'settling';
			if (state.showsInput !== null) return 'rule';
			if (state.modeInput === 'onChange') return state.debounceInput === null ? 'onChange' : 'onChange/debounced';
			if (state.modeInput === 'onBlur') return 'onBlur';
			return state.forced.length > 0 ? 'forced' : null;
		}
	}
}

export function rowOf(state: TestState): string {
	switch (state.kind) {
		case 'destroyed': {
			return state.kind;
		}
		case 'idle':
		case 'debouncing':
		case 'committing':
		case 'validating': {
			const feature = featureOf(state);
			return feature === null ? state.kind : `${state.kind}/${feature}`;
		}
	}
}

function named(_key: string, value: unknown): unknown {
	return typeof value === 'function' ? `rule:${value.name}` : value;
}

function changes(before: TestState, after: TestState): Record<string, unknown> {
	if (after.kind === 'destroyed') return before.kind === 'destroyed' ? {} : { ...after };
	const was: Record<string, unknown> = { ...before };
	return Object.fromEntries(
		Object.entries(after).filter(([key, value]) => JSON.stringify(was[key], named) !== JSON.stringify(value, named)),
	);
}

export function outcomeOf(
	row: Row,
	column: ColumnName,
	under: BrnFieldContext = context,
	before: TestState = starts[row],
): string {
	const step = nextBrnFieldState(before, columns[column] as TestEvent, under);
	return [
		rowOf(step.state),
		step.result.decision,
		JSON.stringify(changes(before, step.state), named),
		JSON.stringify(step.commands),
	].join(' | ');
}
