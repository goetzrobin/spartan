import { brnProposedNow } from './brn-form-control-changes';
import type {
	BrnFormControlContext,
	BrnFormControlHeard,
	BrnFormControlLastTold,
	BrnFormControlReady,
	BrnFormControlResult,
	BrnFormControlStep,
	BrnFormControlTold,
} from './brn-form-control-model';
import { BRN_HEARD_EVERYTHING, BRN_NOTHING_HELD, brnHeardOf, brnToldOf } from './brn-form-control-reporting';
import { brnProposalRefused } from './brn-form-control-settlement';
import { type BrnFormControlSourcedStep, brnValueKept, brnValueWritten } from './brn-form-control-source';

type Ready<Value, Cause, Change, Touch> = BrnFormControlReady<Value, Cause, Change, Touch>;
type Step<Value, Cause, Change, Touch> = BrnFormControlStep<Value, Cause, Change, Touch>;

const ACCEPTED: BrnFormControlResult = { decision: 'accepted' };
const IGNORED: BrnFormControlResult = { decision: 'ignored' };

function heardNext(told: BrnFormControlLastTold, now: BrnFormControlTold): BrnFormControlHeard {
	const disabledTold = told.disabled === now.disabled && told.own === now.own;
	return disabledTold ? BRN_HEARD_EVERYTHING : brnHeardOf({ ...told, disabled: now.disabled, own: now.own }, now);
}

export function brnQueueResumed<Value, Cause, Change, Touch>(
	state: Ready<Value, Cause, Change, Touch>,
): Step<Value, Cause, Change, Touch> {
	switch (state.pending.kind) {
		case 'none':
		case 'announcing':
		case 'governing':
		case 'reporting': {
			return { state, commands: [], result: IGNORED };
		}
		case 'resuming': {
			const { heard } = state.pending;
			if (heard.kind === 'only') {
				const pending = { ...state.pending, heard: heardNext(heard.told, brnToldOf(state)) };
				return { state: { ...state, pending }, commands: [{ type: 'resume-queue' }], result: ACCEPTED };
			}
			const [first, ...queued] = state.pending.queued;
			if (first === undefined)
				return { state: { ...state, pending: { kind: 'none' } }, commands: [], result: ACCEPTED };
			switch (state.pending.turn) {
				case 'next': {
					return {
						state: { ...state, pending: { ...state.pending, turn: 'answering' } },
						commands: [{ type: 'answer-waiting-change' }, { type: 'resume-queue' }],
						result: ACCEPTED,
					};
				}
				case 'answering': {
					return {
						state: { ...state, pending: { ...state.pending, turn: 'next', queued } },
						commands: [{ type: 'resume-queue' }, ...brnProposalRefused<Value, Cause, Change, Touch>(first.settle)],
						result: ACCEPTED,
					};
				}
			}
		}
	}
}

export function brnWaitingChangeDue<Value, Cause, Change, Touch>(
	state: Ready<Value, Cause, Change, Touch>,
	context: BrnFormControlContext<Value>,
): Step<Value, Cause, Change, Touch> {
	switch (state.pending.kind) {
		case 'none':
		case 'announcing':
		case 'governing':
		case 'reporting': {
			return { state, commands: [], result: IGNORED };
		}
		case 'resuming': {
			const [first, ...queued] = state.pending.queued;
			if (first === undefined || state.pending.turn === 'next') return { state, commands: [], result: IGNORED };
			const answering: Ready<Value, Cause, Change, Touch> = {
				...state,
				pending: { ...state.pending, turn: 'next', queued },
			};
			return brnProposedNow(answering, first, queued, context);
		}
	}
}

export function brnHeldWriteReleased<Value, Cause, Change, Touch>(
	state: Ready<Value, Cause, Change, Touch>,
): BrnFormControlSourcedStep<Value, Cause, Change, Touch> {
	switch (state.pending.kind) {
		case 'none':
		case 'announcing':
		case 'governing':
		case 'reporting': {
			return brnValueKept({ state, commands: [], result: IGNORED });
		}
		case 'resuming': {
			const { held } = state.pending;
			if (held.kind === 'none') return brnValueKept({ state, commands: [], result: IGNORED });
			const pending = { ...state.pending, held: BRN_NOTHING_HELD };
			return brnValueWritten({ state: { ...state, value: held.value, pending }, commands: [], result: ACCEPTED });
		}
	}
}
