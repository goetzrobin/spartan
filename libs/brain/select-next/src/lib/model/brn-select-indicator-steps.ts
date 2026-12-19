import type { BrnTimeOutcomes } from '@spartan-ng/brain/core';
import type {
	BrnSelectIndicatorEvent,
	BrnSelectIndicatorLive,
	BrnSelectIndicatorState,
	BrnSelectIndicatorStep,
} from './brn-select-indicator-model';

type Live = Exclude<BrnSelectIndicatorState, { readonly kind: 'detached' | 'destroyed' }>;

function stay(state: BrnSelectIndicatorState): BrnSelectIndicatorStep {
	return { state, commands: [] };
}

function settings(state: Live): BrnSelectIndicatorLive {
	return { keepMounted: state.keepMounted, change: state.change };
}

function detached(state: BrnSelectIndicatorState, event: BrnSelectIndicatorEvent): BrnSelectIndicatorStep {
	switch (event.type) {
		case 'attached': {
			return {
				state: { kind: 'attached', keepMounted: event.keepMounted, change: 0 },
				commands: event.keepMounted ? [{ type: 'mount' }] : [],
			};
		}
		case 'destroyed': {
			return { state: { kind: 'destroyed' }, commands: [] };
		}
		case 'keep-mounted-input-changed':
		case 'display-changed':
		case 'frame-passed':
		case 'frame-unavailable':
		case 'animations-finished':
		case 'animations-interrupted': {
			return stay(state);
		}
	}
}

function displayChanged(state: Live, shown: boolean): BrnSelectIndicatorStep {
	const change = state.change + 1;
	const next = { keepMounted: state.keepMounted, change };
	switch (state.kind) {
		case 'attached': {
			if (!shown) return { state: { kind: 'hidden', ...settings(state) }, commands: [] };
			return {
				state: { kind: 'shown', ...settings(state) },
				commands: state.keepMounted ? [] : [{ type: 'mount' }],
			};
		}
		case 'hidden': {
			if (!shown) return stay(state);
			return {
				state: { kind: 'starting', ...next },
				commands: [...(state.keepMounted ? [] : [{ type: 'mount' as const }]), { type: 'await-frame', change }],
			};
		}
		case 'ending': {
			if (!shown) return stay(state);
			return { state: { kind: 'starting', ...next }, commands: [{ type: 'await-frame', change }] };
		}
		case 'starting':
		case 'shown': {
			if (shown) return stay(state);
			return { state: { kind: 'ending', ...next }, commands: [{ type: 'await-animations', change }] };
		}
	}
}

function keepMountedChanged(state: Live, keepMounted: boolean): BrnSelectIndicatorStep {
	if (state.keepMounted === keepMounted) return stay(state);
	const next: Live = { ...state, keepMounted };
	switch (state.kind) {
		case 'attached':
		case 'hidden': {
			return { state: next, commands: [{ type: keepMounted ? 'mount' : 'unmount' }] };
		}
		case 'starting':
		case 'shown':
		case 'ending': {
			return { state: next, commands: [] };
		}
	}
}

function live(state: Live, event: BrnSelectIndicatorEvent): BrnSelectIndicatorStep {
	switch (event.type) {
		case 'attached': {
			return stay(state);
		}
		case 'keep-mounted-input-changed': {
			return keepMountedChanged(state, event.keepMounted);
		}
		case 'display-changed': {
			return displayChanged(state, event.shown);
		}
		case 'frame-passed':
		case 'frame-unavailable': {
			if (state.kind !== 'starting' || state.change !== event.change) return stay(state);
			return { state: { kind: 'shown', ...settings(state) }, commands: [] };
		}
		case 'animations-finished':
		case 'animations-interrupted': {
			if (state.kind !== 'ending' || state.change !== event.change) return stay(state);
			return {
				state: { kind: 'hidden', ...settings(state) },
				commands: state.keepMounted ? [] : [{ type: 'unmount' }],
			};
		}
		case 'destroyed': {
			return { state: { kind: 'destroyed' }, commands: [] };
		}
	}
}

export function nextBrnSelectIndicatorState(
	state: BrnSelectIndicatorState,
	event: BrnSelectIndicatorEvent,
): BrnSelectIndicatorStep {
	switch (state.kind) {
		case 'destroyed': {
			return stay(state);
		}
		case 'detached': {
			return detached(state, event);
		}
		case 'attached':
		case 'hidden':
		case 'starting':
		case 'shown':
		case 'ending': {
			return live(state, event);
		}
	}
}

export function brnSelectIndicatorHidden(state: BrnSelectIndicatorState): boolean {
	switch (state.kind) {
		case 'detached':
		case 'attached':
		case 'hidden':
		case 'destroyed': {
			return true;
		}
		case 'starting':
		case 'shown':
		case 'ending': {
			return false;
		}
	}
}

export function brnSelectIndicatorStarting(state: BrnSelectIndicatorState): boolean {
	return state.kind === 'starting';
}

export function brnSelectIndicatorEnding(state: BrnSelectIndicatorState): boolean {
	return state.kind === 'ending';
}

export type BrnSelectIndicatorWaitEnd =
	| { readonly command: 'after-frame'; readonly token: number; readonly outcome: BrnTimeOutcomes['after-frame'] }
	| {
			readonly command: 'after-animations';
			readonly token: number;
			readonly outcome: BrnTimeOutcomes['after-animations'];
	  };

function framePassed(change: number, outcome: BrnTimeOutcomes['after-frame']): BrnSelectIndicatorEvent {
	switch (outcome) {
		case 'completed': {
			return { type: 'frame-passed', change };
		}
		case 'refused': {
			return { type: 'frame-unavailable', change };
		}
	}
}

function animationsFinished(change: number, outcome: BrnTimeOutcomes['after-animations']): BrnSelectIndicatorEvent {
	switch (outcome) {
		case 'completed': {
			return { type: 'animations-finished', change };
		}
		case 'interrupted': {
			return { type: 'animations-interrupted', change };
		}
	}
}

export function brnSelectIndicatorWaitEnded(ended: BrnSelectIndicatorWaitEnd): BrnSelectIndicatorEvent {
	switch (ended.command) {
		case 'after-frame': {
			return framePassed(ended.token, ended.outcome);
		}
		case 'after-animations': {
			return animationsFinished(ended.token, ended.outcome);
		}
	}
}
