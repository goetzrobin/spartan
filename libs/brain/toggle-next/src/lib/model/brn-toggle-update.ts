import type { BrnToggleEvent, BrnToggleResult, BrnToggleState, BrnToggleStep } from './brn-toggle-model';

type Live = Extract<BrnToggleState, { readonly kind: 'live' }>;

const IGNORED: BrnToggleResult = { decision: 'ignored' };
const ACCEPTED: BrnToggleResult = { decision: 'accepted' };
const PROPOSED: BrnToggleResult = { decision: 'proposed' };

function proposed<Cause>(state: Live, pressed: boolean, cause: Cause | null): BrnToggleStep<Cause> {
	return { state, commands: [{ type: 'propose-change', pressed, cause }], result: PROPOSED };
}

function live<Cause>(state: Live, event: BrnToggleEvent<Cause>): BrnToggleStep<Cause> {
	switch (event.type) {
		case 'activated': {
			return proposed(state, !event.pressed, event.cause);
		}
		case 'program-toggle': {
			return proposed<Cause>(state, !event.pressed, null);
		}
		case 'destroyed': {
			return { state: { kind: 'destroyed' }, commands: [], result: ACCEPTED };
		}
	}
}

export function nextBrnToggleState<Cause>(state: BrnToggleState, event: BrnToggleEvent<Cause>): BrnToggleStep<Cause> {
	switch (state.kind) {
		case 'destroyed': {
			return { state, commands: [], result: IGNORED };
		}
		case 'live': {
			return live(state, event);
		}
	}
}
