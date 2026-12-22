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

export function brnGivenValue<Value, Cause, Change, Touch>(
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

export function brnLatestValue<Value, Cause, Change, Touch>(
	state: Ready<Value, Cause, Change, Touch>,
	context: BrnFormControlContext<Value>,
): Value {
	const given = brnGivenValue(state, context);
	switch (state.ownerAnswer.kind) {
		case 'settled': {
			return given;
		}
		case 'awaited': {
			return context.equal(given, state.ownerAnswer.given) ? state.ownerAnswer.value : given;
		}
	}
}

export function brnOwnerAsked<Value, Cause, Change, Touch>(
	state: Ready<Value, Cause, Change, Touch>,
	value: Value,
	context: BrnFormControlContext<Value>,
): BrnOwnerAsked<Value, Cause, Change, Touch> {
	const given = brnGivenValue(state, context);
	if (context.equal(given, value)) return { state: brnOwnerAnswered(state), commands: [] };
	const asked = { ...state, ownerAnswer: { kind: 'awaited', value, given } } as const;
	switch (state.ownerAnswer.kind) {
		case 'settled': {
			return { state: asked, commands: [{ type: 'await-owner-render' }] };
		}
		case 'awaited': {
			return { state: asked, commands: [] };
		}
	}
}

export function brnOwnerAnswered<Value, Cause, Change, Touch>(
	state: Ready<Value, Cause, Change, Touch>,
): Ready<Value, Cause, Change, Touch> {
	return state.ownerAnswer.kind === 'settled' ? state : { ...state, ownerAnswer: SETTLED };
}

export function brnOwnerRendered<Value, Cause, Change, Touch>(
	state: Ready<Value, Cause, Change, Touch>,
): BrnFormControlStep<Value, Cause, Change, Touch> {
	const answered = brnOwnerAnswered(state);
	return { state: answered, commands: [], result: answered === state ? IGNORED : ACCEPTED };
}
