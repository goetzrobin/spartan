export type BrnFormDecision = 'accepted' | 'ignored';

export type BrnFormErrors = Readonly<Record<string, string | readonly string[]>>;

export interface BrnFormField<Field> {
	readonly source: string;
	readonly field: Field;
}

export interface BrnFormSettings<Field> {
	readonly errors: BrnFormErrors;
	readonly submits: number;
	readonly fields: readonly BrnFormField<Field>[];
	readonly resetting: boolean;
}

export type BrnFormState<Field> =
	| ({ readonly kind: 'idle' } & BrnFormSettings<Field>)
	| ({ readonly kind: 'submitted' } & BrnFormSettings<Field>)
	| { readonly kind: 'destroyed' };

export type BrnFormEvent<Cause, Field> =
	| { readonly type: 'field-registered'; readonly source: string; readonly field: Field }
	| { readonly type: 'field-unregistered'; readonly source: string }
	| { readonly type: 'errors-input-changed'; readonly errors: BrnFormErrors }
	| { readonly type: 'error-cleared'; readonly name: string }
	| { readonly type: 'submit-attempted'; readonly cause: Cause }
	| { readonly type: 'fields-settled'; readonly cause: Cause; readonly blocked: readonly Field[] }
	| { readonly type: 'reset-observed' }
	| { readonly type: 'render-passed' }
	| { readonly type: 'validation-requested'; readonly name: string | null }
	| { readonly type: 'destroyed' };

export type BrnFormOutsideEvent<Cause, Field> = Extract<
	BrnFormEvent<Cause, Field>,
	{ readonly type: 'field-registered' | 'field-unregistered' | 'error-cleared' | 'validation-requested' }
>;

export type BrnFormCommand<Cause, Field> =
	| {
			readonly type: 'validate-fields';
			readonly name: string | null;
			readonly submit: boolean;
			readonly fields: readonly Field[];
	  }
	| { readonly type: 'settle-submit'; readonly cause: Cause; readonly fields: readonly Field[] }
	| { readonly type: 'emit-submit'; readonly cause: Cause; readonly fields: readonly Field[] }
	| { readonly type: 'prevent-submit'; readonly cause: Cause }
	| { readonly type: 'focus-first-invalid'; readonly fields: readonly Field[] }
	| { readonly type: 'await-render' }
	| { readonly type: 'reset-fields'; readonly fields: readonly Field[] };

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
	submits: 0,
	fields: [],
	resetting: false,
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

function live<Cause, Field>(
	state: Exclude<BrnFormState<Field>, { readonly kind: 'destroyed' }>,
	event: BrnFormEvent<Cause, Field>,
): BrnFormStep<Cause, Field> {
	const fields = state.fields.map((entry) => entry.field);
	const refocus: readonly BrnFormCommand<Cause, Field>[] =
		state.kind === 'submitted' ? [{ type: 'focus-first-invalid', fields }] : [];
	switch (event.type) {
		case 'field-registered': {
			const entry = { source: event.source, field: event.field };
			return { state: { ...state, fields: registered(state.fields, entry) }, commands: [], result: ACCEPTED };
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
			return { state: { ...state, kind: 'idle', errors: event.errors }, commands: refocus, result: ACCEPTED };
		}
		case 'error-cleared': {
			if (!Object.hasOwn(state.errors, event.name)) return stay(state);
			return {
				state: { ...state, kind: 'idle', errors: without(state.errors, event.name) },
				commands: refocus,
				result: ACCEPTED,
			};
		}
		case 'submit-attempted': {
			return {
				state: { ...state, submits: state.submits + 1 },
				commands: [
					{ type: 'validate-fields', name: null, submit: true, fields },
					{ type: 'settle-submit', cause: event.cause, fields },
				],
				result: ACCEPTED,
			};
		}
		case 'fields-settled': {
			if (event.blocked.length === 0) {
				return {
					state: { ...state, kind: 'submitted' },
					commands: [{ type: 'emit-submit', cause: event.cause, fields }],
					result: ACCEPTED,
				};
			}
			return {
				state: { ...state, kind: 'idle' },
				commands: [
					{ type: 'prevent-submit', cause: event.cause },
					{ type: 'focus-first-invalid', fields: event.blocked },
				],
				result: ACCEPTED,
			};
		}
		case 'reset-observed': {
			return {
				state: { ...state, kind: 'idle', submits: 0, resetting: true },
				commands: [{ type: 'await-render' }],
				result: ACCEPTED,
			};
		}
		case 'render-passed': {
			if (!state.resetting) return stay(state);
			return {
				state: { ...state, resetting: false },
				commands: [{ type: 'reset-fields', fields }],
				result: ACCEPTED,
			};
		}
		case 'validation-requested': {
			return {
				state,
				commands: [{ type: 'validate-fields', name: event.name, submit: false, fields }],
				result: ACCEPTED,
			};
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
			if (name === null || !Object.hasOwn(state.errors, name)) return NO_MESSAGES;
			const error = state.errors[name];
			if (error === undefined) return NO_MESSAGES;
			return (typeof error === 'string' ? [error] : error).filter((message) => message.length > 0);
		}
	}
}

export function brnFormSubmitted(state: BrnFormState<unknown>): boolean {
	switch (state.kind) {
		case 'destroyed': {
			return false;
		}
		case 'idle':
		case 'submitted': {
			return state.submits > 0;
		}
	}
}
