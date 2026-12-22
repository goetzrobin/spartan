import type {
	BrnFormControlCommand,
	BrnFormControlContext,
	BrnFormControlOwnerAnswer,
	BrnFormControlReady,
	BrnFormControlResult,
	BrnFormControlStep,
} from './brn-form-control-model';

type Ready<Value, Cause, Change, Touch> = BrnFormControlReady<Value, Cause, Change, Touch>;

const ACCEPTED: BrnFormControlResult = { decision: 'accepted' };
const IGNORED: BrnFormControlResult = { decision: 'ignored' };
const SETTLED: BrnFormControlOwnerAnswer<never> = { kind: 'settled' };

export interface BrnOwnerAsked<Value, Cause, Change, Touch> {
	readonly state: Ready<Value, Cause, Change, Touch>;
	readonly commands: readonly BrnFormControlCommand<Value, Cause, Change, Touch>[];
}

export function brnLatestValue<Value, Cause, Change, Touch>(
	state: Ready<Value, Cause, Change, Touch>,
	context: BrnFormControlContext<Value>,
): Value {
	switch (context.governance.kind) {
		case 'own': {
			return state.ownerAnswer.kind === 'awaited' ? state.ownerAnswer.value : state.value;
		}
		case 'governed': {
			return context.governance.value;
		}
	}
}

export function brnOwnerAsked<Value, Cause, Change, Touch>(
	state: Ready<Value, Cause, Change, Touch>,
	id: number,
	value: Value,
	context: BrnFormControlContext<Value>,
): BrnOwnerAsked<Value, Cause, Change, Touch> {
	if (context.equal(state.value, value)) return { state: brnOwnerAnswered(state), commands: [] };
	return {
		state: { ...state, ownerAnswer: { kind: 'awaited', id, value } },
		commands: [{ type: 'await-owner-render', id }],
	};
}

export function brnOwnerAnswered<Value, Cause, Change, Touch>(
	state: Ready<Value, Cause, Change, Touch>,
): Ready<Value, Cause, Change, Touch> {
	return state.ownerAnswer.kind === 'settled' ? state : { ...state, ownerAnswer: SETTLED };
}

export function brnOwnerRendered<Value, Cause, Change, Touch>(
	state: Ready<Value, Cause, Change, Touch>,
	id: number,
): BrnFormControlStep<Value, Cause, Change, Touch> {
	switch (state.ownerAnswer.kind) {
		case 'settled': {
			return { state, commands: [], result: IGNORED };
		}
		case 'awaited': {
			if (state.ownerAnswer.id !== id) return { state, commands: [], result: IGNORED };
			return { state: brnOwnerAnswered(state), commands: [], result: ACCEPTED };
		}
	}
}
