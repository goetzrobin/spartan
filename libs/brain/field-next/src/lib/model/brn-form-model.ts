export type BrnFormDecision = 'accepted' | 'ignored';

export type BrnFormErrors = Readonly<Record<string, string | readonly string[]>>;

export interface BrnFormSettings {
	readonly errors: BrnFormErrors;
	readonly submits: number;
}

export type BrnFormState =
	| ({ readonly kind: 'idle' } & BrnFormSettings)
	| ({ readonly kind: 'submitted' } & BrnFormSettings)
	| { readonly kind: 'destroyed' };

export type BrnFormEvent<Cause> =
	| { readonly type: 'errors-input-changed'; readonly errors: BrnFormErrors }
	| { readonly type: 'error-cleared'; readonly name: string }
	| { readonly type: 'submit-attempted'; readonly cause: Cause }
	| { readonly type: 'submit-blocked' }
	| { readonly type: 'submit-passed'; readonly cause: Cause }
	| { readonly type: 'validation-requested'; readonly name: string | null }
	| { readonly type: 'destroyed' };

export type BrnFormOutsideEvent<Cause> = Extract<
	BrnFormEvent<Cause>,
	{ readonly type: 'error-cleared' | 'validation-requested' }
>;

export type BrnFormCommand<Cause> =
	| { readonly type: 'validate-fields'; readonly name: string | null; readonly submit: boolean }
	| { readonly type: 'settle-submit'; readonly cause: Cause }
	| { readonly type: 'emit-submit'; readonly cause: Cause }
	| { readonly type: 'focus-first-invalid' };

export interface BrnFormResult {
	readonly decision: BrnFormDecision;
}

export interface BrnFormStep<Cause> {
	readonly state: BrnFormState;
	readonly commands: readonly BrnFormCommand<Cause>[];
	readonly result: BrnFormResult;
}

export const BRN_FORM_NO_ERRORS: BrnFormErrors = {};

export const BRN_FORM_INITIAL: BrnFormState = { kind: 'idle', errors: BRN_FORM_NO_ERRORS, submits: 0 };

const ACCEPTED: BrnFormResult = { decision: 'accepted' };
const IGNORED: BrnFormResult = { decision: 'ignored' };
const NO_MESSAGES: readonly string[] = [];

function stay<Cause>(state: BrnFormState): BrnFormStep<Cause> {
	return { state, commands: [], result: IGNORED };
}

function without(errors: BrnFormErrors, name: string): BrnFormErrors {
	return Object.fromEntries(Object.entries(errors).filter(([key]) => key !== name));
}

function live<Cause>(
	state: Exclude<BrnFormState, { readonly kind: 'destroyed' }>,
	event: BrnFormEvent<Cause>,
): BrnFormStep<Cause> {
	const refocus: readonly BrnFormCommand<Cause>[] = state.kind === 'submitted' ? [{ type: 'focus-first-invalid' }] : [];
	switch (event.type) {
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
					{ type: 'validate-fields', name: null, submit: true },
					{ type: 'settle-submit', cause: event.cause },
				],
				result: ACCEPTED,
			};
		}
		case 'submit-blocked': {
			return state.kind === 'idle'
				? stay(state)
				: { state: { ...state, kind: 'idle' }, commands: [], result: ACCEPTED };
		}
		case 'submit-passed': {
			return {
				state: { ...state, kind: 'submitted' },
				commands: [{ type: 'emit-submit', cause: event.cause }],
				result: ACCEPTED,
			};
		}
		case 'validation-requested': {
			return {
				state,
				commands: [{ type: 'validate-fields', name: event.name, submit: false }],
				result: ACCEPTED,
			};
		}
		case 'destroyed': {
			return { state: { kind: 'destroyed' }, commands: [], result: ACCEPTED };
		}
	}
}

export function nextBrnFormState<Cause>(state: BrnFormState, event: BrnFormEvent<Cause>): BrnFormStep<Cause> {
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

export function brnFormErrorsFor(state: BrnFormState, name: string | null): readonly string[] {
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

export function brnFormSubmitted(state: BrnFormState): boolean {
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
