import { brnProposedNow } from './brn-form-control-changes';
import type {
	BrnFormControlContext,
	BrnFormControlReady,
	BrnFormControlResult,
	BrnFormControlStep,
} from './brn-form-control-model';
import { brnProposalRefused } from './brn-form-control-settlement';

type Ready<Value, Cause, Change, Touch> = BrnFormControlReady<Value, Cause, Change, Touch>;
type Step<Value, Cause, Change, Touch> = BrnFormControlStep<Value, Cause, Change, Touch>;

const ACCEPTED: BrnFormControlResult = { decision: 'accepted' };
const IGNORED: BrnFormControlResult = { decision: 'ignored' };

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
						state: { ...state, pending: { kind: 'resuming', turn: 'next', queued } },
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
				pending: { kind: 'resuming', turn: 'next', queued },
			};
			return brnProposedNow(answering, first, queued, context);
		}
	}
}
