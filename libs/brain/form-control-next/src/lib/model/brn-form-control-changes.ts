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

function locked<Value, Cause, Change, Touch>(state: Ready<Value, Cause, Change, Touch>): boolean {
	return brnSettingsDisabled(state) || state.readonly;
}

function announced<Value, Cause, Change, Touch>(
	state: Ready<Value, Cause, Change, Touch>,
	queue: readonly BrnFormControlProposal<Value, Cause>[],
	context: BrnFormControlContext<Value>,
	before: readonly Command<Value, Cause, Change, Touch>[],
): Step<Value, Cause, Change, Touch> {
	const index = locked(state) ? -1 : queue.findIndex((proposal) => !context.equal(state.value, proposal.value));
	const next = queue[index];
	if (next === undefined) {
		return { state: { ...state, pending: { kind: 'none' } }, commands: before, result: ACCEPTED };
	}
	const id = state.proposals + 1;
	return {
		state: {
			...state,
			proposals: id,
			pending: { kind: 'announcing', id, value: next.value, queued: queue.slice(index + 1) },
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
	if (locked(state)) return { state, commands: [], result: IGNORED };
	switch (state.pending.kind) {
		case 'none': {
			if (context.equal(state.value, proposal.value)) return { state, commands: [], result: IGNORED };
			return announced(state, [proposal], context, []);
		}
		case 'announcing': {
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
		case 'none': {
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
		case 'none': {
			return { state, commands: [], result: IGNORED };
		}
		case 'announcing': {
			if (state.pending.id !== id) return { state, commands: [], result: IGNORED };
			const value = state.pending.value;
			const listener = brnOwnerListener(state.owner);
			const valued = brnOwnerTakesChange(state.owner) ? { ...state, value } : state;
			const touches = context.touchesOnChange && !state.touched;
			return announced(touches ? { ...valued, touched: true } : valued, state.pending.queued, context, [
				...(listener === null ? [] : [{ type: 'report-change' as const, listener, value }]),
				{ type: 'emit-change', value },
				...(touches ? [{ type: 'emit-touched' as const }] : []),
			]);
		}
	}
}
