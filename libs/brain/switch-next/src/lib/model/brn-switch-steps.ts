import type {
	BrnSwitchContext,
	BrnSwitchEvent,
	BrnSwitchResult,
	BrnSwitchState,
	BrnSwitchStep,
} from './brn-switch-model';

const IGNORED: BrnSwitchResult = { decision: 'ignored' };
const BLOCKED: BrnSwitchResult = { decision: 'blocked' };
const PROPOSED: BrnSwitchResult = { decision: 'proposed' };

function proposed<Cause>(state: BrnSwitchState, context: BrnSwitchContext, cause: Cause | null): BrnSwitchStep<Cause> {
	return { state, commands: [{ type: 'propose-change', checked: !context.checked, cause }], result: PROPOSED };
}

function live<Cause>(
	state: BrnSwitchState,
	event: BrnSwitchEvent<Cause>,
	context: BrnSwitchContext,
): BrnSwitchStep<Cause> {
	switch (event.type) {
		case 'pressed':
		case 'native-input-clicked': {
			return proposed(state, context, event.cause);
		}
		case 'toggle-requested': {
			return proposed<Cause>(state, context, null);
		}
		case 'enter-key-pressed': {
			return { state, commands: [], result: context.toggleOnEnter ? IGNORED : BLOCKED };
		}
		case 'destroyed': {
			return { state: { kind: 'destroyed' }, commands: [], result: IGNORED };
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
