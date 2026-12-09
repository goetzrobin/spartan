import type {
	BrnCheckboxContext,
	BrnCheckboxEvent,
	BrnCheckboxResult,
	BrnCheckboxState,
	BrnCheckboxStep,
} from './brn-checkbox-model';

type Live<Indicator> = Extract<BrnCheckboxState<Indicator>, { readonly kind: 'live' }>;

const IGNORED: BrnCheckboxResult = { decision: 'ignored' };
const ACCEPTED: BrnCheckboxResult = { decision: 'accepted' };
const PROPOSED: BrnCheckboxResult = { decision: 'proposed' };
const SUBMITTED: BrnCheckboxResult = { decision: 'submitted' };

function proposed<Cause, Indicator>(
	state: Live<Indicator>,
	context: BrnCheckboxContext,
	cause: Cause | null,
): BrnCheckboxStep<Cause, Indicator> {
	return { state, commands: [{ type: 'propose-change', checked: !context.checked, cause }], result: PROPOSED };
}

function pressed<Cause, Indicator>(
	state: Live<Indicator>,
	context: BrnCheckboxContext,
	cause: Cause,
): BrnCheckboxStep<Cause, Indicator> {
	switch (state.enterKey) {
		case 'armed': {
			return { state: { ...state, enterKey: 'idle' }, commands: [{ type: 'submit-form' }], result: SUBMITTED };
		}
		case 'idle': {
			return proposed(state, context, cause);
		}
	}
}

function enterKey<Cause, Indicator>(
	state: Live<Indicator>,
	next: Live<Indicator>['enterKey'],
): BrnCheckboxStep<Cause, Indicator> {
	return state.enterKey === next
		? { state, commands: [], result: IGNORED }
		: { state: { ...state, enterKey: next }, commands: [], result: ACCEPTED };
}

function live<Cause, Indicator>(
	state: Live<Indicator>,
	event: BrnCheckboxEvent<Cause, Indicator>,
	context: BrnCheckboxContext,
): BrnCheckboxStep<Cause, Indicator> {
	switch (event.type) {
		case 'pressed': {
			return pressed(state, context, event.cause);
		}
		case 'native-input-clicked': {
			return proposed(state, context, event.cause);
		}
		case 'toggle-requested': {
			return proposed<Cause, Indicator>(state, context, null);
		}
		case 'native-input-focused': {
			return { state, commands: [{ type: 'focus-button' }], result: ACCEPTED };
		}
		case 'enter-key-pressed': {
			return enterKey(state, 'armed');
		}
		case 'enter-key-released':
		case 'button-blurred': {
			return enterKey(state, 'idle');
		}
		case 'indicator-added': {
			return state.indicators.includes(event.indicator)
				? { state, commands: [], result: IGNORED }
				: { state: { ...state, indicators: [...state.indicators, event.indicator] }, commands: [], result: ACCEPTED };
		}
		case 'indicator-removed': {
			return state.indicators.includes(event.indicator)
				? {
						state: { ...state, indicators: state.indicators.filter((indicator) => indicator !== event.indicator) },
						commands: [],
						result: ACCEPTED,
					}
				: { state, commands: [], result: IGNORED };
		}
		case 'display-changed': {
			return state.indicators.length === 0
				? { state, commands: [], result: IGNORED }
				: { state, commands: [{ type: 'notify-indicators', indicators: state.indicators }], result: ACCEPTED };
		}
		case 'destroyed': {
			return { state: { kind: 'destroyed' }, commands: [], result: ACCEPTED };
		}
	}
}

export function nextBrnCheckboxState<Cause, Indicator>(
	state: BrnCheckboxState<Indicator>,
	event: BrnCheckboxEvent<Cause, Indicator>,
	context: BrnCheckboxContext,
): BrnCheckboxStep<Cause, Indicator> {
	switch (state.kind) {
		case 'destroyed': {
			return { state, commands: [], result: IGNORED };
		}
		case 'live': {
			return live(state, event, context);
		}
	}
}
