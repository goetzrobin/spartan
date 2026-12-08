import type {
	BrnCheckboxContext,
	BrnCheckboxEvent,
	BrnCheckboxResult,
	BrnCheckboxState,
	BrnCheckboxStep,
} from './brn-checkbox-model';

type Live = Extract<BrnCheckboxState, { readonly kind: 'live' }>;

const IGNORED: BrnCheckboxResult = { decision: 'ignored' };
const ACCEPTED: BrnCheckboxResult = { decision: 'accepted' };
const PROPOSED: BrnCheckboxResult = { decision: 'proposed' };
const SUBMITTED: BrnCheckboxResult = { decision: 'submitted' };

function proposed<Cause>(state: Live, context: BrnCheckboxContext, cause: Cause | null): BrnCheckboxStep<Cause> {
	return { state, commands: [{ type: 'propose-change', checked: !context.checked, cause }], result: PROPOSED };
}

function pressed<Cause>(state: Live, context: BrnCheckboxContext, cause: Cause): BrnCheckboxStep<Cause> {
	switch (state.enterKey) {
		case 'armed': {
			return { state: { ...state, enterKey: 'idle' }, commands: [{ type: 'submit-form' }], result: SUBMITTED };
		}
		case 'idle': {
			return proposed(state, context, cause);
		}
	}
}

function enterKey<Cause>(state: Live, next: Live['enterKey']): BrnCheckboxStep<Cause> {
	return state.enterKey === next
		? { state, commands: [], result: IGNORED }
		: { state: { ...state, enterKey: next }, commands: [], result: ACCEPTED };
}

function live<Cause>(state: Live, event: BrnCheckboxEvent<Cause>, context: BrnCheckboxContext): BrnCheckboxStep<Cause> {
	switch (event.type) {
		case 'pressed': {
			return pressed(state, context, event.cause);
		}
		case 'native-input-clicked': {
			return proposed(state, context, event.cause);
		}
		case 'toggle-requested': {
			return proposed<Cause>(state, context, null);
		}
		case 'native-input-focused': {
			return { state, commands: [{ type: 'focus-button' }], result: ACCEPTED };
		}
		case 'enter-key-pressed': {
			return enterKey(state, 'armed');
		}
		case 'enter-key-released': {
			return enterKey(state, 'idle');
		}
		case 'destroyed': {
			return { state: { kind: 'destroyed' }, commands: [], result: ACCEPTED };
		}
	}
}

export function nextBrnCheckboxState<Cause>(
	state: BrnCheckboxState,
	event: BrnCheckboxEvent<Cause>,
	context: BrnCheckboxContext,
): BrnCheckboxStep<Cause> {
	switch (state.kind) {
		case 'destroyed': {
			return { state, commands: [], result: IGNORED };
		}
		case 'live': {
			return live(state, event, context);
		}
	}
}
