import type { BrnPopoverState, BrnPopoverStep } from './brn-popover-model';
import { unchanged } from './brn-popover-steps';

type ClosedState = Extract<BrnPopoverState, { kind: 'closed' }>;

function keptClosedGets(state: ClosedState, keep: boolean): BrnPopoverStep {
	switch (keep) {
		case true: {
			return unchanged(state);
		}
		case false: {
			return { state: { ...state, kept: false }, commands: [{ type: 'unmount-view' }], request: null };
		}
	}
}

function unmountedClosedGets(state: ClosedState, keep: boolean): BrnPopoverStep {
	switch (keep) {
		case true: {
			if (state.openRequested !== null) return unchanged(state);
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

export function brnKeepMountedWhileClosed(state: ClosedState, keep: boolean): BrnPopoverStep {
	switch (state.kept) {
		case true: {
			return keptClosedGets(state, keep);
		}
		case false: {
			return unmountedClosedGets(state, keep);
		}
	}
}
