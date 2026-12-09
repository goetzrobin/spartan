import type {
	BrnButtonEvent,
	BrnButtonInputs,
	BrnButtonLive,
	BrnButtonSource,
	BrnButtonSourceKind,
	BrnButtonState,
	BrnButtonStep,
} from './brn-button-model';
import { brnButtonDisabling } from './brn-button-views';

function accepted(state: BrnButtonState): BrnButtonStep {
	return { state, commands: [], result: 'accepted' };
}

function ignored(state: BrnButtonState): BrnButtonStep {
	return { state, commands: [], result: 'ignored' };
}

function withoutSource(
	sources: readonly BrnButtonSource[],
	active: () => boolean,
	kinds: readonly BrnButtonSourceKind[],
): readonly BrnButtonSource[] {
	const index = sources.findIndex((source) => kinds.includes(source.kind) && source.active === active);
	return index === -1 ? sources : sources.filter((_, at) => at !== index);
}

function pendingChanged(state: BrnButtonLive, pending: boolean): BrnButtonStep {
	if (state.pending === pending) return ignored(state);
	const next: BrnButtonLive = { ...state, pending };
	return { state: next, commands: state.focus === 'blurred' ? [] : [{ type: 'announce' }], result: 'accepted' };
}

function live(state: BrnButtonLive, event: BrnButtonEvent, inputs: BrnButtonInputs): BrnButtonStep {
	switch (event.type) {
		case 'pending-changed': {
			return pendingChanged(state, event.pending);
		}
		case 'pointer-entered': {
			if (event.pointerType === 'touch' || state.pointer !== 'away') return ignored(state);
			return accepted({ ...state, pointer: 'over' });
		}
		case 'pointer-left': {
			return state.pointer === 'away' ? ignored(state) : accepted({ ...state, pointer: 'away' });
		}
		case 'pointer-pressed': {
			if (state.pointer === 'pressed' || brnButtonDisabling(state, inputs).blocked) return ignored(state);
			return accepted({ ...state, pointer: 'pressed' });
		}
		case 'pointer-released': {
			if (state.pointer !== 'pressed') return ignored(state);
			return accepted({ ...state, pointer: event.pointerType === 'touch' ? 'away' : 'over' });
		}
		case 'focused': {
			return accepted({ ...state, focus: event.visible ? 'focus-visible' : 'focused' });
		}
		case 'blurred': {
			return state.focus === 'blurred' ? ignored(state) : accepted({ ...state, focus: 'blurred' });
		}
		case 'source-registered': {
			return accepted({ ...state, sources: [...state.sources, event.source] });
		}
		case 'source-unregistered': {
			const sources = withoutSource(state.sources, event.active, event.kinds);
			return sources === state.sources ? ignored(state) : accepted({ ...state, sources });
		}
		case 'destroyed': {
			return accepted({ kind: 'destroyed' });
		}
	}
}

export function nextBrnButtonState(
	state: BrnButtonState,
	event: BrnButtonEvent,
	inputs: BrnButtonInputs,
): BrnButtonStep {
	switch (state.kind) {
		case 'live': {
			return live(state, event, inputs);
		}
		case 'destroyed': {
			return ignored(state);
		}
	}
}
