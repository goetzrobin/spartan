import type {
	BrnSwitchContext,
	BrnSwitchEvent,
	BrnSwitchResult,
	BrnSwitchState,
	BrnSwitchStep,
} from './brn-switch-model';

type Live = Extract<BrnSwitchState, { readonly kind: 'live' }>;

const IGNORED: BrnSwitchResult = { decision: 'ignored' };
const ACCEPTED: BrnSwitchResult = { decision: 'accepted' };
const BLOCKED: BrnSwitchResult = { decision: 'blocked' };
const PROPOSED: BrnSwitchResult = { decision: 'proposed' };

function proposed<Cause>(state: Live, context: BrnSwitchContext, cause: Cause | null): BrnSwitchStep<Cause> {
	return { state, commands: [{ type: 'propose-change', checked: !context.checked, cause }], result: PROPOSED };
}

function live<Cause>(state: Live, event: BrnSwitchEvent<Cause>, context: BrnSwitchContext): BrnSwitchStep<Cause> {
	switch (event.type) {
		case 'toggle-on-enter-input-changed': {
			return state.toggleOnEnter === event.toggleOnEnter
				? { state, commands: [], result: IGNORED }
				: { state: { ...state, toggleOnEnter: event.toggleOnEnter }, commands: [], result: ACCEPTED };
		}
		case 'pressed':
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
			return { state, commands: [], result: state.toggleOnEnter ? IGNORED : BLOCKED };
		}
		case 'destroyed': {
			return { state: { kind: 'destroyed' }, commands: [], result: ACCEPTED };
		}
	}
}

export function nextBrnSwitchState<Cause>(
	state: BrnSwitchState,
	event: BrnSwitchEvent<Cause>,
	context: BrnSwitchContext,
): BrnSwitchStep<Cause> {
	switch (state.kind) {
		case 'destroyed': {
			return { state, commands: [], result: IGNORED };
		}
		case 'live': {
			return live(state, event, context);
		}
	}
}
