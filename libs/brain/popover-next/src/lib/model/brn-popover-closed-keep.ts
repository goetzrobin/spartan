import type { BrnPopoverState, BrnPopoverStep } from './brn-popover-model';
import { unchanged } from './brn-popover-steps';

type ClosedState = Extract<BrnPopoverState, { kind: 'closed' }>;
type SuspendedState = Extract<BrnPopoverState, { kind: 'suspended' }>;

function unmountedGets(state: ClosedState | SuspendedState, keep: boolean): BrnPopoverStep {
	switch (keep) {
		case true: {
			return {
				state: { ...state, kept: true },
				commands: [{ type: 'mount-view' }, { type: 'hide-view' }],
				request: null,
			};
		}
		case false: {
			return unchanged(state);
		}
	}
}

function keptMountedGets(state: ClosedState | SuspendedState, keep: boolean): BrnPopoverStep {
	switch (keep) {
		case true: {
			return unchanged(state);
		}
		case false: {
			return { state: { ...state, kept: false }, commands: [{ type: 'unmount-view' }], request: null };
		}
	}
}

export function brnKeptGets(state: ClosedState | SuspendedState, keep: boolean): BrnPopoverStep {
	switch (state.kept) {
		case true: {
			return keptMountedGets(state, keep);
		}
		case false: {
			return unmountedGets(state, keep);
		}
	}
}

export function brnKeepMountedWhileClosed(state: ClosedState, keep: boolean): BrnPopoverStep {
	if (!state.kept && state.openRequested !== null) return unchanged(state);
	return brnKeptGets(state, keep);
}
