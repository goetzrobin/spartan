import type {
	BrnFormControlCommand,
	BrnFormControlContext,
	BrnFormControlReady,
	BrnFormControlResult,
	BrnFormControlStep,
} from './brn-form-control-model';
import { brnOwnerAnswer, brnOwnerAnswered } from './brn-form-control-owner';

type Ready<Value, Cause, Change, Touch> = BrnFormControlReady<Value, Cause, Change, Touch>;

const ACCEPTED: BrnFormControlResult = { decision: 'accepted' };
const IGNORED: BrnFormControlResult = { decision: 'ignored' };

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
			const answer = brnOwnerAnswer(state.owner);
			return answer.kind === 'awaited' ? answer.value : state.value;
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
	switch (state.owner.kind) {
		case 'self':
		case 'form':
		case 'input-and-form': {
			return { state: { ...state, value }, commands: [] };
		}
		case 'input': {
			if (context.equal(state.value, value)) {
				return { state: { ...state, owner: brnOwnerAnswered(state.owner) }, commands: [] };
			}
			return {
				state: { ...state, owner: { kind: 'input', answer: { kind: 'awaited', id, value } } },
				commands: [{ type: 'await-owner-render', id }],
			};
		}
	}
}

export function brnOwnerRendered<Value, Cause, Change, Touch>(
	state: Ready<Value, Cause, Change, Touch>,
	id: number,
): BrnFormControlStep<Value, Cause, Change, Touch> {
	const answer = brnOwnerAnswer(state.owner);
	switch (answer.kind) {
		case 'settled': {
			return { state, commands: [], result: IGNORED };
		}
		case 'awaited': {
			if (answer.id !== id) return { state, commands: [], result: IGNORED };
			return { state: { ...state, owner: brnOwnerAnswered(state.owner) }, commands: [], result: ACCEPTED };
		}
	}
}
