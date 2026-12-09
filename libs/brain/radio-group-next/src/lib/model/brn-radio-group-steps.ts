import type {
	BrnRadioFacts,
	BrnRadioGroupEvent,
	BrnRadioGroupResult,
	BrnRadioGroupState,
	BrnRadioGroupStep,
} from './brn-radio-group-model';

type Live<Radio> = Exclude<BrnRadioGroupState<Radio>, { readonly kind: 'destroyed' }>;
type Step<Radio, Value, Cause> = BrnRadioGroupStep<Radio, Value, Cause>;

const IGNORED: BrnRadioGroupResult = { decision: 'ignored' };
const ACCEPTED: BrnRadioGroupResult = { decision: 'accepted' };
const PROPOSED: BrnRadioGroupResult = { decision: 'proposed' };

function stay<Radio, Value, Cause>(state: BrnRadioGroupState<Radio>): Step<Radio, Value, Cause> {
	return { state, commands: [], result: IGNORED };
}

function chosen<Radio, Value, Cause>(
	state: Live<Radio>,
	facts: BrnRadioFacts<Radio, Value>,
	cause: Cause,
): Step<Radio, Value, Cause> {
	if (facts.blocked) return stay(state);
	return { state, commands: [{ type: 'propose-change', value: facts.value, cause }], result: PROPOSED };
}

function focused<Radio, Value, Cause>(
	state: Live<Radio>,
	facts: BrnRadioFacts<Radio, Value>,
	cause: Cause,
): Step<Radio, Value, Cause> {
	const rested: Live<Radio> = { kind: 'resting', focused: facts.radio };
	switch (state.kind) {
		case 'resting': {
			return state.focused === facts.radio ? stay(state) : { state: rested, commands: [], result: ACCEPTED };
		}
		case 'navigating': {
			return facts.blocked
				? { state: rested, commands: [], result: ACCEPTED }
				: { state: rested, commands: [{ type: 'propose-change', value: facts.value, cause }], result: PROPOSED };
		}
	}
}

function disabled<Radio, Value, Cause>(state: Live<Radio>, radio: Radio): Step<Radio, Value, Cause> {
	if (state.focused !== radio) return stay(state);
	return {
		state: { kind: 'resting', focused: null },
		commands: [{ type: 'report-focus-lost' }],
		result: ACCEPTED,
	};
}

function settled<Radio, Value, Cause>(state: Live<Radio>, next: Live<Radio>): Step<Radio, Value, Cause> {
	return state.kind === next.kind && state.focused === next.focused
		? stay(state)
		: { state: next, commands: [], result: ACCEPTED };
}

function live<Radio, Value, Cause>(
	state: Live<Radio>,
	event: BrnRadioGroupEvent<Radio, Value, Cause>,
): Step<Radio, Value, Cause> {
	switch (event.type) {
		case 'arrow-key-pressed': {
			return settled(state, { kind: 'navigating', focused: state.focused });
		}
		case 'arrow-key-released': {
			return settled(state, { kind: 'resting', focused: state.focused });
		}
		case 'focus-left': {
			return settled(state, { kind: 'resting', focused: null });
		}
		case 'radio-focused': {
			return focused(state, event.facts, event.cause);
		}
		case 'radio-disabled': {
			return disabled(state, event.radio);
		}
		case 'radio-pressed':
		case 'native-input-clicked': {
			return chosen(state, event.facts, event.cause);
		}
		case 'native-input-focused': {
			return { state, commands: [{ type: 'focus-radio', radio: event.facts.radio }], result: ACCEPTED };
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
	state: BrnRadioGroupState<Radio>,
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
