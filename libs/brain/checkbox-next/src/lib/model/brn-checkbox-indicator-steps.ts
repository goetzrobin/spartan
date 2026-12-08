import type {
	BrnCheckboxIndicatorEvent,
	BrnCheckboxIndicatorLive,
	BrnCheckboxIndicatorState,
	BrnCheckboxIndicatorStep,
} from './brn-checkbox-indicator-model';

type Live = Exclude<BrnCheckboxIndicatorState, { readonly kind: 'detached' | 'destroyed' }>;

function stay(state: BrnCheckboxIndicatorState): BrnCheckboxIndicatorStep {
	return { state, commands: [] };
}

function settings(state: Live): BrnCheckboxIndicatorLive {
	return { keepMounted: state.keepMounted, change: state.change };
}

function detached(state: BrnCheckboxIndicatorState, event: BrnCheckboxIndicatorEvent): BrnCheckboxIndicatorStep {
	switch (event.type) {
		case 'attached': {
			const live = { keepMounted: event.keepMounted, change: 0 };
			if (event.shown)
				return { state: { kind: 'shown', ...live }, commands: [{ type: 'mount' }, { type: 'watch-display' }] };
			return {
				state: { kind: 'hidden', ...live },
				commands: [...(event.keepMounted ? [{ type: 'mount' as const }] : []), { type: 'watch-display' }],
			};
		}
		case 'destroyed': {
			return { state: { kind: 'destroyed' }, commands: [] };
		}
		case 'keep-mounted-input-changed':
		case 'display-changed':
		case 'frame-passed':
		case 'animations-finished': {
			return stay(state);
		}
	}
}

function displayChanged(state: Live, shown: boolean): BrnCheckboxIndicatorStep {
	const change = state.change + 1;
	const next = { keepMounted: state.keepMounted, change };
	switch (state.kind) {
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

function keepMountedChanged(state: Live, keepMounted: boolean): BrnCheckboxIndicatorStep {
	if (state.keepMounted === keepMounted) return stay(state);
	const next: Live = { ...state, keepMounted };
	switch (state.kind) {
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

function live(state: Live, event: BrnCheckboxIndicatorEvent): BrnCheckboxIndicatorStep {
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
		case 'frame-passed': {
			if (state.kind !== 'starting' || state.change !== event.change) return stay(state);
			return { state: { kind: 'shown', ...settings(state) }, commands: [] };
		}
		case 'animations-finished': {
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

export function nextBrnCheckboxIndicatorState(
	state: BrnCheckboxIndicatorState,
	event: BrnCheckboxIndicatorEvent,
): BrnCheckboxIndicatorStep {
	switch (state.kind) {
		case 'destroyed': {
			return stay(state);
		}
		case 'detached': {
			return detached(state, event);
		}
		case 'hidden':
		case 'starting':
		case 'shown':
		case 'ending': {
			return live(state, event);
		}
	}
}

export function brnCheckboxIndicatorStarting(state: BrnCheckboxIndicatorState): boolean {
	return state.kind === 'starting';
}

export function brnCheckboxIndicatorEnding(state: BrnCheckboxIndicatorState): boolean {
	return state.kind === 'ending';
}
