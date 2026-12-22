import type {
	BrnFormControlCommand,
	BrnFormControlContext,
	BrnFormControlOutcome,
	BrnFormControlProposal,
	BrnFormControlReady,
	BrnFormControlResult,
	BrnFormControlSettle,
	BrnFormControlStep,
} from './brn-form-control-model';
import { brnOwnerAnswer, brnOwnerListener } from './brn-form-control-owner';
import { brnLatestValue, brnOwnerAsked } from './brn-form-control-owner-answer';
import { type BrnFormControlSourcedStep, brnValueKept, brnValueProposed } from './brn-form-control-source';
import { brnSettingsDisabled } from './brn-form-control-views';

type Ready<Value, Cause, Change, Touch> = BrnFormControlReady<Value, Cause, Change, Touch>;
type Command<Value, Cause, Change, Touch> = BrnFormControlCommand<Value, Cause, Change, Touch>;
type Step<Value, Cause, Change, Touch> = BrnFormControlStep<Value, Cause, Change, Touch>;
type Sourced<Value, Cause, Change, Touch> = BrnFormControlSourcedStep<Value, Cause, Change, Touch>;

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
			return context.governance.locked;
		}
	}
}

function settled<Value, Cause, Change, Touch>(
	settle: BrnFormControlSettle | null,
	outcome: BrnFormControlOutcome,
): readonly Command<Value, Cause, Change, Touch>[] {
	return settle === null ? [] : [{ type: 'settle-proposal', settle, outcome }];
}

export function brnProposalRefused<Value, Cause, Change, Touch>(
	settle: BrnFormControlSettle | null,
): readonly Command<Value, Cause, Change, Touch>[] {
	return settled(settle, 'refused');
}

export function brnPendingRefused<Value, Cause, Change, Touch>(
	state: Ready<Value, Cause, Change, Touch>,
): readonly Command<Value, Cause, Change, Touch>[] {
	switch (state.pending.kind) {
		case 'none': {
			return [];
		}
		case 'announcing':
		case 'governing': {
			return [state.pending, ...state.pending.queued].flatMap((proposal) =>
				settled<Value, Cause, Change, Touch>(proposal.settle, 'refused'),
			);
		}
	}
}

type Answer<Value, Cause, Change, Touch> =
	| { readonly kind: 'announce' }
	| {
			readonly kind: 'settle';
			readonly commands: readonly Command<Value, Cause, Change, Touch>[];
			readonly result: BrnFormControlResult;
	  };

function answerTo<Value, Cause, Change, Touch>(
	state: Ready<Value, Cause, Change, Touch>,
	proposal: BrnFormControlProposal<Value, Cause>,
	context: BrnFormControlContext<Value>,
): Answer<Value, Cause, Change, Touch> {
	const { value, settle } = proposal;
	if (locked(state, context)) return { kind: 'settle', commands: settled(settle, 'refused'), result: IGNORED };
	const repeated = brnOwnerAnswer(state.owner).kind === 'awaited';
	const commands = settled<Value, Cause, Change, Touch>(settle, repeated ? 'repeated' : 'equal');
	switch (context.equalProposal) {
		case 'announced': {
			return { kind: 'announce' };
		}
		case 'refused': {
			if (!context.equal(brnLatestValue(state, context), value)) return { kind: 'announce' };
			return { kind: 'settle', commands, result: repeated ? ACCEPTED : IGNORED };
		}
		case 'reported': {
			if (!context.equal(brnLatestValue(state, context), value)) return { kind: 'announce' };
			const listener = brnOwnerListener(state.owner);
			const report = listener === null ? [] : [{ type: 'report-change' as const, listener, value }];
			return { kind: 'settle', commands: [...report, ...commands], result: ACCEPTED };
		}
	}
}

function announced<Value, Cause, Change, Touch>(
	state: Ready<Value, Cause, Change, Touch>,
	queue: readonly BrnFormControlProposal<Value, Cause>[],
	context: BrnFormControlContext<Value>,
	before: readonly Command<Value, Cause, Change, Touch>[],
): Step<Value, Cause, Change, Touch> {
	const [next, ...queued] = queue;
	if (next === undefined) {
		return { state: { ...state, pending: { kind: 'none' } }, commands: before, result: ACCEPTED };
	}
	const answer = answerTo(state, next, context);
	if (answer.kind !== 'announce') return announced(state, queued, context, [...before, ...answer.commands]);
	const id = state.proposals + 1;
	return {
		state: {
			...state,
			proposals: id,
			pending: { kind: 'announcing', id, ...next, queued },
		},
		commands: [...before, { type: 'announce-change', id, value: next.value, reason: next.reason, cause: next.cause }],
		result: ACCEPTED,
	};
}

function proposedNow<Value, Cause, Change, Touch>(
	state: Ready<Value, Cause, Change, Touch>,
	proposal: BrnFormControlProposal<Value, Cause>,
	context: BrnFormControlContext<Value>,
): Step<Value, Cause, Change, Touch> {
	const answer = answerTo(state, proposal, context);
	switch (answer.kind) {
		case 'announce': {
			return announced(state, [proposal], context, []);
		}
		case 'settle': {
			return { state, commands: answer.commands, result: answer.result };
		}
	}
}

export function brnChangeProposed<Value, Cause, Change, Touch>(
	state: Ready<Value, Cause, Change, Touch>,
	proposal: BrnFormControlProposal<Value, Cause>,
	context: BrnFormControlContext<Value>,
): Step<Value, Cause, Change, Touch> {
	if (locked(state, context)) return { state, commands: settled(proposal.settle, 'refused'), result: IGNORED };
	switch (state.pending.kind) {
		case 'none': {
			return proposedNow(state, proposal, context);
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
			return announced(state, state.pending.queued, context, settled(state.pending.settle, 'refused'));
		}
	}
}

export function brnChangeAnnounced<Value, Cause, Change, Touch>(
	state: Ready<Value, Cause, Change, Touch>,
	id: number,
	context: BrnFormControlContext<Value>,
): Sourced<Value, Cause, Change, Touch> {
	switch (state.pending.kind) {
		case 'none':
		case 'governing': {
			return brnValueKept({ state, commands: [], result: IGNORED });
		}
		case 'announcing': {
			if (state.pending.id !== id) return brnValueKept({ state, commands: [], result: IGNORED });
			const { value, reason, cause, settle, queued } = state.pending;
			switch (context.governance.kind) {
				case 'governed': {
					return brnValueKept({
						state: { ...state, pending: { kind: 'governing', id, value, settle, queued } },
						commands: [{ type: 'govern-change', id, value, reason, cause }],
						result: ACCEPTED,
					});
				}
				case 'own': {
					const listener = brnOwnerListener(state.owner);
					const touches = context.touchesOnChange && !state.touched;
					const touched = touches ? { ...state, touched: true } : state;
					const owner = brnOwnerAsked(touched, id, value, context);
					return brnValueProposed(
						announced(owner.state, queued, context, [
							...owner.commands,
							...(listener === null ? [] : [{ type: 'report-change' as const, listener, value }]),
							{ type: 'emit-change', value },
							...(touches ? [{ type: 'emit-touched' as const }] : []),
							...settled<Value, Cause, Change, Touch>(settle, 'emitted'),
						]),
					);
				}
			}
		}
	}
}

export function brnChangeGoverned<Value, Cause, Change, Touch>(
	state: Ready<Value, Cause, Change, Touch>,
	id: number,
	outcome: BrnFormControlOutcome,
	context: BrnFormControlContext<Value>,
): Sourced<Value, Cause, Change, Touch> {
	switch (state.pending.kind) {
		case 'none':
		case 'announcing': {
			return brnValueKept({ state, commands: [], result: IGNORED });
		}
		case 'governing': {
			if (state.pending.id !== id) return brnValueKept({ state, commands: [], result: IGNORED });
			const { value, settle, queued } = state.pending;
			const settlement = settled<Value, Cause, Change, Touch>(settle, outcome);
			switch (outcome) {
				case 'emitted': {
					const listener = brnOwnerListener(state.owner);
					const touches = context.touchesOnChange && !state.touched;
					return brnValueProposed(
						announced(touches ? { ...state, touched: true } : state, queued, context, [
							...(listener === null ? [] : [{ type: 'report-change' as const, listener, value }]),
							{ type: 'emit-change', value },
							...(touches ? [{ type: 'emit-touched' as const }] : []),
							...settlement,
						]),
					);
				}
				case 'repeated':
				case 'equal':
				case 'refused': {
					return brnValueKept(announced(state, queued, context, settlement));
				}
			}
		}
	}
}
