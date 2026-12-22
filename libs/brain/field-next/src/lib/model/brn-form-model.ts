import type { BrnDecision } from '@spartan-ng/brain/core';
import type { BrnFieldTrigger } from './brn-field-basics';

export type BrnFormDecision = BrnDecision;

export type BrnFormErrors = Readonly<Record<string, string | readonly string[]>>;

export interface BrnFormField<Field> {
	readonly source: string;
	readonly name: string | null;
	readonly field: Field;
}

export type BrnFormReset = { readonly kind: 'none' } | { readonly kind: 'awaiting-render' };

export interface BrnFormSettings<Field> {
	readonly errors: BrnFormErrors;
	readonly fields: readonly BrnFormField<Field>[];
	readonly reset: BrnFormReset;
	readonly preventsDefault: boolean;
	readonly trigger: BrnFieldTrigger | null;
}

export type BrnFormState<Field> =
	| ({ readonly kind: 'idle' } & BrnFormSettings<Field>)
	| ({ readonly kind: 'submitted' } & BrnFormSettings<Field>)
	| { readonly kind: 'destroyed' };

export type BrnFormEvent<Cause, Field> =
	| { readonly type: 'field-registered'; readonly source: string; readonly name: string | null; readonly field: Field }
	| { readonly type: 'field-renamed'; readonly source: string; readonly name: string | null }
	| { readonly type: 'field-unregistered'; readonly source: string }
	| { readonly type: 'errors-input-changed'; readonly errors: BrnFormErrors }
	| { readonly type: 'prevents-default-input-changed'; readonly prevents: boolean }
	| { readonly type: 'trigger-changed'; readonly trigger: BrnFieldTrigger | null }
	| { readonly type: 'error-cleared'; readonly name: string }
	| { readonly type: 'submit-attempted'; readonly cause: Cause }
	| { readonly type: 'fields-settled'; readonly cause: Cause; readonly blocked: readonly Field[] }
	| { readonly type: 'invalid-read'; readonly blocked: readonly Field[] }
	| { readonly type: 'reset-observed' }
	| { readonly type: 'render-passed' }
	| { readonly type: 'validation-requested'; readonly name: string | null }
	| { readonly type: 'destroyed' };

export type BrnFormOutsideEvent<Cause, Field> = Extract<
	BrnFormEvent<Cause, Field>,
	{
		readonly type:
			'field-registered' | 'field-renamed' | 'field-unregistered' | 'error-cleared' | 'validation-requested';
	}
>;

export type BrnFormCommand<Cause, Field> =
	| { readonly type: 'validate-field'; readonly submit: boolean; readonly field: Field }
	| { readonly type: 'settle-submit'; readonly cause: Cause; readonly fields: readonly Field[] }
	| {
			readonly type: 'emit-submit';
			readonly cause: Cause;
			readonly fields: readonly Field[];
			readonly preventDefault: boolean;
	  }
	| { readonly type: 'prevent-submit'; readonly cause: Cause }
	| { readonly type: 'read-invalid'; readonly fields: readonly Field[] }
	| { readonly type: 'focus-field'; readonly field: Field }
	| { readonly type: 'await-render' }
	| { readonly type: 'reset-fields'; readonly fields: readonly Field[] }
	| { readonly type: 'notify-errors'; readonly field: Field; readonly errors: readonly string[] }
	| { readonly type: 'notify-trigger'; readonly fields: readonly Field[]; readonly trigger: BrnFieldTrigger | null };

export interface BrnFormResult {
	readonly decision: BrnFormDecision;
}

export interface BrnFormStep<Cause, Field> {
	readonly state: BrnFormState<Field>;
	readonly commands: readonly BrnFormCommand<Cause, Field>[];
	readonly result: BrnFormResult;
}

export const BRN_FORM_NO_ERRORS: BrnFormErrors = {};

export const BRN_FORM_INITIAL: BrnFormState<never> = {
	kind: 'idle',
	errors: BRN_FORM_NO_ERRORS,
	fields: [],
	reset: { kind: 'none' },
	preventsDefault: true,
	trigger: null,
};

const ACCEPTED: BrnFormResult = { decision: 'accepted' };
const IGNORED: BrnFormResult = { decision: 'ignored' };
const NO_MESSAGES: readonly string[] = [];

function stay<Cause, Field>(state: BrnFormState<Field>): BrnFormStep<Cause, Field> {
	return { state, commands: [], result: IGNORED };
}

function without(errors: BrnFormErrors, name: string): BrnFormErrors {
	return Object.fromEntries(Object.entries(errors).filter(([key]) => key !== name));
}

function registered<Field>(
	fields: readonly BrnFormField<Field>[],
	entry: BrnFormField<Field>,
): readonly BrnFormField<Field>[] {
	if (!fields.some((field) => field.source === entry.source)) return [...fields, entry];
	return fields.map((field) => (field.source === entry.source ? entry : field));
}

function named<Field>(fields: readonly BrnFormField<Field>[], name: string | null): readonly Field[] {
	return fields.filter((entry) => name === null || entry.name === name).map((entry) => entry.field);
}

function messagesOf(errors: BrnFormErrors, name: string | null): readonly string[] {
	if (name === null || !Object.hasOwn(errors, name)) return NO_MESSAGES;
	const error = errors[name];
	if (error === undefined) return NO_MESSAGES;
	return (typeof error === 'string' ? [error] : error).filter((message) => message.length > 0);
}

function errorsTold<Cause, Field>(
	fields: readonly BrnFormField<Field>[],
	errors: BrnFormErrors,
): readonly BrnFormCommand<Cause, Field>[] {
	return fields.map((entry) => ({ type: 'notify-errors', field: entry.field, errors: messagesOf(errors, entry.name) }));
}

function focusFirst<Cause, Field>(blocked: readonly Field[]): readonly BrnFormCommand<Cause, Field>[] {
	const [first] = blocked;
	return first === undefined ? [] : [{ type: 'focus-field', field: first }];
}

function validateEach<Cause, Field>(
	fields: readonly Field[],
	submit: boolean,
): readonly BrnFormCommand<Cause, Field>[] {
	return fields.map((field) => ({ type: 'validate-field', submit, field }));
}

function live<Cause, Field>(
	state: Exclude<BrnFormState<Field>, { readonly kind: 'destroyed' }>,
	event: BrnFormEvent<Cause, Field>,
): BrnFormStep<Cause, Field> {
	const fields = state.fields.map((entry) => entry.field);
	const refocus: readonly BrnFormCommand<Cause, Field>[] =
		state.kind === 'submitted' ? [{ type: 'read-invalid', fields }] : [];
	switch (event.type) {
		case 'field-registered': {
			const entry = { source: event.source, name: event.name, field: event.field };
			return {
				state: { ...state, fields: registered(state.fields, entry) },
				commands: [
					...errorsTold<Cause, Field>([entry], state.errors),
					{ type: 'notify-trigger', fields: [event.field], trigger: state.trigger },
				],
				result: ACCEPTED,
			};
		}
		case 'field-renamed': {
			const known = state.fields.find((field) => field.source === event.source);
			if (known === undefined || known.name === event.name) return stay(state);
			const entry = { ...known, name: event.name };
			return {
				state: { ...state, fields: registered(state.fields, entry) },
				commands: errorsTold<Cause, Field>([entry], state.errors),
				result: ACCEPTED,
			};
		}
		case 'field-unregistered': {
			if (!state.fields.some((field) => field.source === event.source)) return stay(state);
			return {
				state: { ...state, fields: state.fields.filter((field) => field.source !== event.source) },
				commands: [],
				result: ACCEPTED,
			};
		}
		case 'errors-input-changed': {
			if (state.errors === event.errors) return stay(state);
			return {
				state: { ...state, kind: 'idle', errors: event.errors },
				commands: [...errorsTold<Cause, Field>(state.fields, event.errors), ...refocus],
				result: ACCEPTED,
			};
		}
		case 'prevents-default-input-changed': {
			if (state.preventsDefault === event.prevents) return stay(state);
			return { state: { ...state, preventsDefault: event.prevents }, commands: [], result: ACCEPTED };
		}
		case 'trigger-changed': {
			if (state.trigger === event.trigger) return stay(state);
			return {
				state: { ...state, trigger: event.trigger },
				commands: [{ type: 'notify-trigger', fields, trigger: event.trigger }],
				result: ACCEPTED,
			};
		}
		case 'error-cleared': {
			if (!Object.hasOwn(state.errors, event.name)) return stay(state);
			const errors = without(state.errors, event.name);
			const matching = state.fields.filter((entry) => entry.name === event.name);
			return {
				state: { ...state, kind: 'idle', errors },
				commands: [...errorsTold<Cause, Field>(matching, errors), ...refocus],
				result: ACCEPTED,
			};
		}
		case 'submit-attempted': {
			return {
				state,
				commands: [...validateEach<Cause, Field>(fields, true), { type: 'settle-submit', cause: event.cause, fields }],
				result: ACCEPTED,
			};
		}
		case 'fields-settled': {
			if (event.blocked.length === 0) {
				return {
					state: { ...state, kind: 'submitted' },
					commands: [{ type: 'emit-submit', cause: event.cause, fields, preventDefault: state.preventsDefault }],
					result: ACCEPTED,
				};
			}
			return {
				state: { ...state, kind: 'idle' },
				commands: [{ type: 'prevent-submit', cause: event.cause }, ...focusFirst<Cause, Field>(event.blocked)],
				result: ACCEPTED,
			};
		}
		case 'invalid-read': {
			const focus = focusFirst<Cause, Field>(event.blocked);
			return focus.length === 0 ? stay(state) : { state, commands: focus, result: ACCEPTED };
		}
		case 'reset-observed': {
			return {
				state: { ...state, kind: 'idle', reset: { kind: 'awaiting-render' } },
				commands: [{ type: 'await-render' }],
				result: ACCEPTED,
			};
		}
		case 'render-passed': {
			if (state.reset.kind === 'none') return stay(state);
			return {
				state: { ...state, reset: { kind: 'none' } },
				commands: [{ type: 'reset-fields', fields }],
				result: ACCEPTED,
			};
		}
		case 'validation-requested': {
			const requested = named(state.fields, event.name);
			if (requested.length === 0) return stay(state);
			return { state, commands: validateEach(requested, false), result: ACCEPTED };
		}
		case 'destroyed': {
			return { state: { kind: 'destroyed' }, commands: [], result: ACCEPTED };
		}
	}
}

export function nextBrnFormState<Cause, Field>(
	state: BrnFormState<Field>,
	event: BrnFormEvent<Cause, Field>,
): BrnFormStep<Cause, Field> {
	switch (state.kind) {
		case 'idle':
		case 'submitted': {
			return live(state, event);
		}
		case 'destroyed': {
			return stay(state);
		}
	}
}

export function brnFormErrorsFor(state: BrnFormState<unknown>, name: string | null): readonly string[] {
	switch (state.kind) {
		case 'destroyed': {
			return NO_MESSAGES;
		}
		case 'idle':
		case 'submitted': {
			return messagesOf(state.errors, name);
		}
	}
}
