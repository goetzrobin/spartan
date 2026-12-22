import type {
	BrnFormControlCommand,
	BrnFormControlContext,
	BrnFormControlProposal,
	BrnFormControlReady,
	BrnFormControlResult,
	BrnFormControlSettle,
	BrnFormControlStep,
} from './brn-form-control-model';
import { brnOwnerListener, brnOwnerTakesChange } from './brn-form-control-owner';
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

function settled<Value, Cause, Change, Touch>(
	settle: BrnFormControlSettle | null,
	taken: boolean,
): readonly Command<Value, Cause, Change, Touch>[] {
	return settle === null ? [] : [{ type: 'settle-proposal', settle, taken }];
}

export function brnProposalRefused<Value, Cause, Change, Touch>(
	settle: BrnFormControlSettle | null,
): readonly Command<Value, Cause, Change, Touch>[] {
	return settled(settle, false);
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
				settled<Value, Cause, Change, Touch>(proposal.settle, false),
			);
		}
	}
}

function refusedAsEqual<Value, Cause>(
	value: Value,
	proposal: BrnFormControlProposal<Value, Cause>,
	context: BrnFormControlContext<Value>,
): boolean {
	return context.equalProposal === 'refused' && context.equal(value, proposal.value);
}

function announced<Value, Cause, Change, Touch>(
	state: Ready<Value, Cause, Change, Touch>,
	queue: readonly BrnFormControlProposal<Value, Cause>[],
	context: BrnFormControlContext<Value>,
	before: readonly Command<Value, Cause, Change, Touch>[],
): Step<Value, Cause, Change, Touch> {
	const value = current(state, context);
	const index = locked(state, context) ? -1 : queue.findIndex((proposal) => !refusedAsEqual(value, proposal, context));
	const next = queue[index];
	const dropped = (next === undefined ? queue : queue.slice(0, index)).flatMap((proposal) =>
		settled<Value, Cause, Change, Touch>(proposal.settle, false),
	);
	if (next === undefined) {
		return { state: { ...state, pending: { kind: 'none' } }, commands: [...before, ...dropped], result: ACCEPTED };
	}
	const id = state.proposals + 1;
	return {
		state: {
			...state,
			proposals: id,
			pending: { kind: 'announcing', id, ...next, queued: queue.slice(index + 1) },
		},
		commands: [
			...before,
			...dropped,
			{ type: 'announce-change', id, value: next.value, reason: next.reason, cause: next.cause },
		],
		result: ACCEPTED,
	};
}

export function brnChangeProposed<Value, Cause, Change, Touch>(
	state: Ready<Value, Cause, Change, Touch>,
	proposal: BrnFormControlProposal<Value, Cause>,
	context: BrnFormControlContext<Value>,
): Step<Value, Cause, Change, Touch> {
	const refused: Step<Value, Cause, Change, Touch> = {
		state,
		commands: settled(proposal.settle, false),
		result: IGNORED,
	};
	if (locked(state, context)) return refused;
	switch (state.pending.kind) {
		case 'none': {
			if (refusedAsEqual(current(state, context), proposal, context)) return refused;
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
			return announced(state, state.pending.queued, context, settled(state.pending.settle, false));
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
					const valued = brnOwnerTakesChange(state.owner) ? { ...state, value } : state;
					const touches = context.touchesOnChange && !state.touched;
					return brnValueProposed(
						announced(touches ? { ...valued, touched: true } : valued, queued, context, [
							...(listener === null ? [] : [{ type: 'report-change' as const, listener, value }]),
							{ type: 'emit-change', value },
							...(touches ? [{ type: 'emit-touched' as const }] : []),
							...settled<Value, Cause, Change, Touch>(settle, true),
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
	taken: boolean,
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
			const listener = brnOwnerListener(state.owner);
			const touches = taken && context.touchesOnChange && !state.touched;
			return brnValueProposed(
				announced(touches ? { ...state, touched: true } : state, queued, context, [
					...(taken && listener !== null ? [{ type: 'report-change' as const, listener, value }] : []),
					...(taken ? [{ type: 'emit-change' as const, value }] : []),
					...(touches ? [{ type: 'emit-touched' as const }] : []),
					...settled<Value, Cause, Change, Touch>(settle, taken),
				]),
			);
		}
	}
}
