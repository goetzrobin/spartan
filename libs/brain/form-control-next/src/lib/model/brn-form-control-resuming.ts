import { brnChangeProposed, brnProposedNow } from './brn-form-control-changes';
import type {
	BrnFormControlContext,
	BrnFormControlProposal,
	BrnFormControlReady,
	BrnFormControlResult,
	BrnFormControlStep,
} from './brn-form-control-model';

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
			const [proposal, ...queued] = state.pending.queued;
			if (proposal === undefined)
				return { state: { ...state, pending: { kind: 'none' } }, commands: [], result: ACCEPTED };
			return {
				state: { ...state, pending: { kind: 'resuming', queued } },
				commands: [{ type: 'release-waiting-change', proposal }, { type: 'resume-queue' }],
				result: ACCEPTED,
			};
		}
	}
}

export function brnWaitingChangeReleased<Value, Cause, Change, Touch>(
	state: Ready<Value, Cause, Change, Touch>,
	proposal: BrnFormControlProposal<Value, Cause>,
	context: BrnFormControlContext<Value>,
): Step<Value, Cause, Change, Touch> {
	switch (state.pending.kind) {
		case 'none':
		case 'announcing':
		case 'governing':
		case 'reporting': {
			return brnChangeProposed(state, proposal, context);
		}
		case 'resuming': {
			return brnProposedNow(state, proposal, state.pending.queued, context);
		}
	}
}
