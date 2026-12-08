import type {
	BrnRadioFacts,
	BrnRadioGroupEvent,
	BrnRadioGroupResult,
	BrnRadioGroupState,
	BrnRadioGroupStep,
} from './brn-radio-group-model';

type Live = Exclude<BrnRadioGroupState, { readonly kind: 'destroyed' }>;
type Step<Radio, Value, Cause> = BrnRadioGroupStep<Radio, Value, Cause>;

const IGNORED: BrnRadioGroupResult = { decision: 'ignored' };
const ACCEPTED: BrnRadioGroupResult = { decision: 'accepted' };
const PROPOSED: BrnRadioGroupResult = { decision: 'proposed' };
const RESTING: Live = { kind: 'resting' };
const NAVIGATING: Live = { kind: 'navigating' };

function stay<Radio, Value, Cause>(state: BrnRadioGroupState): Step<Radio, Value, Cause> {
	return { state, commands: [], result: IGNORED };
}

function chosen<Radio, Value, Cause>(
	state: Live,
	facts: BrnRadioFacts<Radio, Value>,
	cause: Cause,
): Step<Radio, Value, Cause> {
	if (facts.blocked) return stay(state);
	return { state, commands: [{ type: 'propose-change', value: facts.value, cause }], result: PROPOSED };
}

function focused<Radio, Value, Cause>(
	state: Live,
	facts: BrnRadioFacts<Radio, Value>,
	cause: Cause,
): Step<Radio, Value, Cause> {
	switch (state.kind) {
		case 'resting': {
			return stay(state);
		}
		case 'navigating': {
			return facts.blocked ? stay(state) : chosen(RESTING, facts, cause);
		}
	}
}

function settled<Radio, Value, Cause>(state: Live, next: Live): Step<Radio, Value, Cause> {
	return state.kind === next.kind ? stay(state) : { state: next, commands: [], result: ACCEPTED };
}

function live<Radio, Value, Cause>(
	state: Live,
	event: BrnRadioGroupEvent<Radio, Value, Cause>,
): Step<Radio, Value, Cause> {
	switch (event.type) {
		case 'arrow-key-pressed': {
			return settled(state, NAVIGATING);
		}
		case 'focus-left': {
			return settled(state, RESTING);
		}
		case 'radio-focused': {
			return focused(state, event.facts, event.cause);
		}
		case 'radio-pressed':
		case 'native-input-clicked': {
			return chosen(state, event.facts, event.cause);
		}
		case 'native-input-focused': {
			return { state, commands: [{ type: 'focus-radio', radio: event.facts.radio }], result: ACCEPTED };
		}
		case 'focused-radio-disabled': {
			return { state, commands: [{ type: 'release-focus' }], result: ACCEPTED };
		}
		case 'select-requested': {
			return { state, commands: [{ type: 'propose-change', value: event.value, cause: null }], result: PROPOSED };
		}
		case 'destroyed': {
			return { state: { kind: 'destroyed' }, commands: [], result: ACCEPTED };
		}
	}
}

export function nextBrnRadioGroupState<Radio, Value, Cause>(
	state: BrnRadioGroupState,
	event: BrnRadioGroupEvent<Radio, Value, Cause>,
): Step<Radio, Value, Cause> {
	switch (state.kind) {
		case 'destroyed': {
			return stay(state);
		}
		case 'resting':
		case 'navigating': {
			return live(state, event);
		}
	}
}
