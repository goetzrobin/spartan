import type {
	BrnFormControlCommand,
	BrnFormControlContext,
	BrnFormControlOutcome,
	BrnFormControlProposal,
	BrnFormControlReady,
	BrnFormControlResult,
	BrnFormControlSettle,
	BrnFormControlStep,
	BrnFormControlWrite,
} from './brn-form-control-model';
import { brnOwnerAnswer, brnOwnerListener } from './brn-form-control-owner';
import { brnLatestValue, brnOwnerAsked } from './brn-form-control-owner-answer';
import { brnReportedCommands, brnReportEnded, brnReporting } from './brn-form-control-reporting';
import { brnSettlement } from './brn-form-control-settlement';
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

type Answer<Value, Cause, Change, Touch> =
	| { readonly kind: 'announce' }
	| { readonly kind: 'report'; readonly listener: Change }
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
	if (locked(state, context)) return { kind: 'settle', commands: brnSettlement(settle, 'refused'), result: IGNORED };
	const repeated = brnOwnerAnswer(state.owner).kind === 'awaited';
	const commands = brnSettlement<Value, Cause, Change, Touch>(settle, repeated ? 'repeated' : 'equal');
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
			return listener === null ? { kind: 'settle', commands, result: ACCEPTED } : { kind: 'report', listener };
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
	const id = state.proposals + 1;
	const { value, reason, cause, settle } = next;
	switch (answer.kind) {
		case 'settle': {
			return announced(state, queued, context, [...before, ...answer.commands]);
		}
		case 'report': {
			const { listener } = answer;
			const report = { id, listener, value, settle, reported: { kind: 'equal' }, queued } as const;
			const reporting = brnReporting({ ...state, proposals: id }, report);
			return { state: reporting.state, commands: [...before, reporting.command], result: ACCEPTED };
		}
		case 'announce': {
			return {
				state: { ...state, proposals: id, pending: { kind: 'announcing', id, ...next, queued } },
				commands: [...before, { type: 'announce-change', id, value, reason, cause }],
				result: ACCEPTED,
			};
		}
	}
}

function proposedNow<Value, Cause, Change, Touch>(
	state: Ready<Value, Cause, Change, Touch>,
	proposal: BrnFormControlProposal<Value, Cause>,
	context: BrnFormControlContext<Value>,
): Step<Value, Cause, Change, Touch> {
	const answer = answerTo(state, proposal, context);
	switch (answer.kind) {
		case 'announce':
		case 'report': {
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
	if (locked(state, context)) return { state, commands: brnSettlement(proposal.settle, 'refused'), result: IGNORED };
	switch (state.pending.kind) {
		case 'none': {
			return proposedNow(state, proposal, context);
		}
		case 'announcing':
		case 'governing':
		case 'reporting': {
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
		case 'governing':
		case 'reporting': {
			return { state, commands: [], result: IGNORED };
		}
		case 'announcing': {
			if (state.pending.id !== id) return { state, commands: [], result: IGNORED };
			return announced(state, state.pending.queued, context, brnSettlement(state.pending.settle, 'refused'));
		}
	}
}

interface Taken<Value, Cause> {
	readonly id: number;
	readonly value: Value;
	readonly settle: BrnFormControlSettle | null;
	readonly queued: readonly BrnFormControlProposal<Value, Cause>[];
}

function changeTaken<Value, Cause, Change, Touch>(
	state: Ready<Value, Cause, Change, Touch>,
	taken: Taken<Value, Cause>,
	before: Value,
	asked: readonly Command<Value, Cause, Change, Touch>[],
	context: BrnFormControlContext<Value>,
): Sourced<Value, Cause, Change, Touch> {
	const listener = brnOwnerListener(state.owner);
	const touches = context.touchesOnChange && !state.touched;
	const touched = touches ? { ...state, touched: true } : state;
	const reported = { kind: 'change', changes: !context.equal(before, state.value), touches } as const;
	const { value, settle, queued } = taken;
	if (listener === null) {
		const commands = brnReportedCommands<Value, Cause, Change, Touch>(value, settle, reported, 'written');
		return brnValueProposed(announced(touched, queued, context, [...asked, ...commands]));
	}
	const reporting = brnReporting(touched, { ...taken, listener, reported });
	return brnValueKept({ state: reporting.state, commands: [...asked, reporting.command], result: ACCEPTED });
}

export function brnChangeAnnounced<Value, Cause, Change, Touch>(
	state: Ready<Value, Cause, Change, Touch>,
	id: number,
	context: BrnFormControlContext<Value>,
): Sourced<Value, Cause, Change, Touch> {
	switch (state.pending.kind) {
		case 'none':
		case 'governing':
		case 'reporting': {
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
					const owner = brnOwnerAsked(state, id, value, context);
					return changeTaken(owner.state, { id, value, settle, queued }, state.value, owner.commands, context);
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
		case 'announcing':
		case 'reporting': {
			return brnValueKept({ state, commands: [], result: IGNORED });
		}
		case 'governing': {
			if (state.pending.id !== id) return brnValueKept({ state, commands: [], result: IGNORED });
			const { value, settle, queued } = state.pending;
			switch (outcome) {
				case 'emitted': {
					return changeTaken(state, { id, value, settle, queued }, state.value, [], context);
				}
				case 'repeated':
				case 'equal':
				case 'refused':
				case 'failed':
				case 'destroyed': {
					return brnValueKept(announced(state, queued, context, brnSettlement(settle, outcome)));
				}
			}
		}
	}
}

export function brnChangeReported<Value, Cause, Change, Touch>(
	state: Ready<Value, Cause, Change, Touch>,
	id: number,
	write: BrnFormControlWrite,
	context: BrnFormControlContext<Value>,
): Step<Value, Cause, Change, Touch> {
	switch (state.pending.kind) {
		case 'none':
		case 'announcing':
		case 'governing': {
			return { state, commands: [], result: IGNORED };
		}
		case 'reporting': {
			if (state.pending.id !== id) return { state, commands: [], result: IGNORED };
			const { value, settle, reported, held, queued } = state.pending;
			const commands = brnReportedCommands<Value, Cause, Change, Touch>(value, settle, reported, write);
			const ended = brnReportEnded({ state, commands, result: ACCEPTED }, reported, held, context);
			return announced(ended.state, queued, context, ended.commands);
		}
	}
}
