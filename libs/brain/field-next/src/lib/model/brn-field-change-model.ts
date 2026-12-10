import type { BrnDecision } from '@spartan-ng/brain/core';

export type BrnFieldChangeDecision = BrnDecision;

export type BrnFieldChangeState<Value> =
	| { readonly kind: 'idle'; readonly changes: number }
	| { readonly kind: 'announcing'; readonly changes: number; readonly value: Value }
	| { readonly kind: 'canceled'; readonly changes: number; readonly value: Value }
	| { readonly kind: 'destroyed' };

export type BrnFieldChangeEvent<Value, Cause> =
	| { readonly type: 'input-observed'; readonly value: Value; readonly cause: Cause }
	| { readonly type: 'change-canceled'; readonly id: number }
	| { readonly type: 'change-announced'; readonly id: number; readonly prevented: boolean }
	| { readonly type: 'destroyed' };

export type BrnFieldChangeOutsideEvent<Value, Cause> = Extract<
	BrnFieldChangeEvent<Value, Cause>,
	{ readonly type: 'change-canceled' }
>;

export type BrnFieldChangeCommand<Value, Cause> =
	| { readonly type: 'announce-change'; readonly id: number; readonly value: Value; readonly cause: Cause }
	| { readonly type: 'report-change'; readonly value: Value }
	| { readonly type: 'report-dismissed'; readonly value: Value };

export interface BrnFieldChangeResult {
	readonly decision: BrnFieldChangeDecision;
}

export interface BrnFieldChangeStep<Value, Cause> {
	readonly state: BrnFieldChangeState<Value>;
	readonly commands: readonly BrnFieldChangeCommand<Value, Cause>[];
	readonly result: BrnFieldChangeResult;
}

export const BRN_FIELD_CHANGE_INITIAL: BrnFieldChangeState<never> = { kind: 'idle', changes: 0 };

const ACCEPTED: BrnFieldChangeResult = { decision: 'accepted' };
const IGNORED: BrnFieldChangeResult = { decision: 'ignored' };

function stay<Value, Cause>(state: BrnFieldChangeState<Value>): BrnFieldChangeStep<Value, Cause> {
	return { state, commands: [], result: IGNORED };
}

function settled<Value, Cause>(
	changes: number,
	command: BrnFieldChangeCommand<Value, Cause>,
): BrnFieldChangeStep<Value, Cause> {
	return { state: { kind: 'idle', changes }, commands: [command], result: ACCEPTED };
}

function announced<Value, Cause>(
	state: Exclude<BrnFieldChangeState<Value>, { readonly kind: 'destroyed' }>,
	id: number,
	prevented: boolean,
): BrnFieldChangeStep<Value, Cause> {
	switch (state.kind) {
		case 'idle': {
			return stay(state);
		}
		case 'announcing': {
			if (state.changes !== id) return stay(state);
			const type = prevented ? 'report-dismissed' : 'report-change';
			return settled(state.changes, { type, value: state.value });
		}
		case 'canceled': {
			if (state.changes !== id) return stay(state);
			return settled(state.changes, { type: 'report-dismissed', value: state.value });
		}
	}
}

export function nextBrnFieldChangeState<Value, Cause>(
	state: BrnFieldChangeState<Value>,
	event: BrnFieldChangeEvent<Value, Cause>,
): BrnFieldChangeStep<Value, Cause> {
	if (state.kind === 'destroyed') return stay(state);
	switch (event.type) {
		case 'input-observed': {
			const id = state.changes + 1;
			return {
				state: { kind: 'announcing', changes: id, value: event.value },
				commands: [{ type: 'announce-change', id, value: event.value, cause: event.cause }],
				result: ACCEPTED,
			};
		}
		case 'change-canceled': {
			if (state.kind !== 'announcing' || state.changes !== event.id) return stay(state);
			return { state: { ...state, kind: 'canceled' }, commands: [], result: ACCEPTED };
		}
		case 'change-announced': {
			return announced(state, event.id, event.prevented);
		}
		case 'destroyed': {
			return { state: { kind: 'destroyed' }, commands: [], result: ACCEPTED };
		}
	}
}
