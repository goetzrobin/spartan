import type {
	BrnFormControlCommand,
	BrnFormControlContext,
	BrnFormControlProposal,
	BrnFormControlReady,
	BrnFormControlResult,
	BrnFormControlStep,
} from './brn-form-control-model';
import { brnOwnerListener, brnOwnerTakesChange } from './brn-form-control-owner';
import { brnSettingsDisabled } from './brn-form-control-views';

type Ready<Value, Cause, Change, Touch> = BrnFormControlReady<Value, Cause, Change, Touch>;
type Command<Value, Cause, Change, Touch> = BrnFormControlCommand<Value, Cause, Change, Touch>;
type Step<Value, Cause, Change, Touch> = BrnFormControlStep<Value, Cause, Change, Touch>;

const ACCEPTED: BrnFormControlResult = { decision: 'accepted' };
const IGNORED: BrnFormControlResult = { decision: 'ignored' };

function locked<Value, Cause, Change, Touch>(
	state: Ready<Value, Cause, Change, Touch>,
	context: BrnFormControlContext<Value>,
): boolean {
	if (brnSettingsDisabled(state) || state.readonly) return true;
	switch (context.governance.kind) {
		case 'own': {
			return false;
		}
		case 'governed': {
			return context.governance.disabled || context.governance.locked;
		}
	}
}

function current<Value, Cause, Change, Touch>(
	state: Ready<Value, Cause, Change, Touch>,
	context: BrnFormControlContext<Value>,
): Value {
	switch (context.governance.kind) {
		case 'own': {
			return state.value;
		}
		case 'governed': {
			return context.governance.value;
		}
	}
}

function announced<Value, Cause, Change, Touch>(
	state: Ready<Value, Cause, Change, Touch>,
	queue: readonly BrnFormControlProposal<Value, Cause>[],
	context: BrnFormControlContext<Value>,
	before: readonly Command<Value, Cause, Change, Touch>[],
): Step<Value, Cause, Change, Touch> {
	const value = current(state, context);
	const index = locked(state, context) ? -1 : queue.findIndex((proposal) => !context.equal(value, proposal.value));
	const next = queue[index];
	if (next === undefined) {
		return { state: { ...state, pending: { kind: 'none' } }, commands: before, result: ACCEPTED };
	}
	const id = state.proposals + 1;
	return {
		state: {
			...state,
			proposals: id,
			pending: { kind: 'announcing', id, value: next.value, cause: next.cause, queued: queue.slice(index + 1) },
		},
		commands: [...before, { type: 'announce-change', id, value: next.value, cause: next.cause }],
		result: ACCEPTED,
	};
}

export function brnChangeProposed<Value, Cause, Change, Touch>(
	state: Ready<Value, Cause, Change, Touch>,
	proposal: BrnFormControlProposal<Value, Cause>,
	context: BrnFormControlContext<Value>,
): Step<Value, Cause, Change, Touch> {
	if (locked(state, context)) return { state, commands: [], result: IGNORED };
	switch (state.pending.kind) {
		case 'none': {
			if (context.equal(current(state, context), proposal.value)) return { state, commands: [], result: IGNORED };
			return announced(state, [proposal], context, []);
		}
		case 'announcing':
		case 'governing': {
			const pending = { ...state.pending, queued: [...state.pending.queued, proposal] };
			return { state: { ...state, pending }, commands: [], result: ACCEPTED };
		}
	}
}

export function brnChangeCanceled<Value, Cause, Change, Touch>(
	state: Ready<Value, Cause, Change, Touch>,
	id: number,
	context: BrnFormControlContext<Value>,
): Step<Value, Cause, Change, Touch> {
	switch (state.pending.kind) {
		case 'none':
		case 'governing': {
			return { state, commands: [], result: IGNORED };
		}
		case 'announcing': {
			if (state.pending.id !== id) return { state, commands: [], result: IGNORED };
			return announced(state, state.pending.queued, context, []);
		}
	}
}

export function brnChangeAnnounced<Value, Cause, Change, Touch>(
	state: Ready<Value, Cause, Change, Touch>,
	id: number,
	context: BrnFormControlContext<Value>,
): Step<Value, Cause, Change, Touch> {
	switch (state.pending.kind) {
		case 'none':
		case 'governing': {
			return { state, commands: [], result: IGNORED };
		}
		case 'announcing': {
			if (state.pending.id !== id) return { state, commands: [], result: IGNORED };
			const { value, cause, queued } = state.pending;
			switch (context.governance.kind) {
				case 'governed': {
					return {
						state: { ...state, pending: { kind: 'governing', id, value, queued } },
						commands: [{ type: 'govern-change', id, value, cause }],
						result: ACCEPTED,
					};
				}
				case 'own': {
					const listener = brnOwnerListener(state.owner);
					const passed = { ...state, passed: state.passed + 1 };
					const settled = brnOwnerTakesChange(state.owner) ? { ...passed, value } : passed;
					return announced(settled, queued, context, [
						...(listener === null ? [] : [{ type: 'report-change' as const, listener, value }]),
						{ type: 'emit-change', value },
					]);
				}
			}
		}
	}
}

export function brnChangeGoverned<Value, Cause, Change, Touch>(
	state: Ready<Value, Cause, Change, Touch>,
	id: number,
	taken: boolean,
	context: BrnFormControlContext<Value>,
): Step<Value, Cause, Change, Touch> {
	switch (state.pending.kind) {
		case 'none':
		case 'announcing': {
			return { state, commands: [], result: IGNORED };
		}
		case 'governing': {
			if (state.pending.id !== id) return { state, commands: [], result: IGNORED };
			const { value, queued } = state.pending;
			return taken
				? announced({ ...state, passed: state.passed + 1 }, queued, context, [{ type: 'emit-change', value }])
				: announced(state, queued, context, []);
		}
	}
}
