import { brnButtonBlocked } from './brn-button-context';
import type {
	BrnButtonContext,
	BrnButtonEvent,
	BrnButtonFocus,
	BrnButtonLive,
	BrnButtonSourceKind,
	BrnButtonSourceRegistration,
	BrnButtonState,
	BrnButtonStep,
} from './brn-button-model';

function accepted(state: BrnButtonState): BrnButtonStep {
	return { state, commands: [], result: 'accepted' };
}

function ignored(state: BrnButtonState): BrnButtonStep {
	return { state, commands: [], result: 'ignored' };
}

function pendingChanged(state: BrnButtonLive, pending: boolean): BrnButtonStep {
	if (state.pending === pending) return ignored(state);
	const next: BrnButtonLive = { ...state, pending };
	return { state: next, commands: state.focus === 'blurred' ? [] : [{ type: 'announce' }], result: 'accepted' };
}

function focusChanged(state: BrnButtonLive, focus: BrnButtonFocus): BrnButtonStep {
	return state.focus === focus ? ignored(state) : accepted({ ...state, focus });
}

function withoutSource(
	sources: readonly BrnButtonSourceRegistration[],
	active: () => boolean,
	kinds: readonly BrnButtonSourceKind[],
): readonly BrnButtonSourceRegistration[] {
	const index = sources.findIndex((source) => kinds.includes(source.kind) && source.active === active);
	return index === -1 ? sources : sources.filter((_, at) => at !== index);
}

function live(state: BrnButtonLive, event: BrnButtonEvent, context: BrnButtonContext): BrnButtonStep {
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
			if (state.pointer === 'pressed' || brnButtonBlocked(context.availability, state.pending)) return ignored(state);
			return accepted({ ...state, pointer: 'pressed' });
		}
		case 'pointer-released': {
			if (state.pointer !== 'pressed') return ignored(state);
			return accepted({ ...state, pointer: event.pointerType === 'touch' ? 'away' : 'over' });
		}
		case 'focused': {
			return focusChanged(state, event.visible ? 'focus-visible' : 'focused');
		}
		case 'blurred': {
			return focusChanged(state, 'blurred');
		}
		case 'href-changed': {
			return state.href === event.href ? ignored(state) : accepted({ ...state, href: event.href });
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
	context: BrnButtonContext,
): BrnButtonStep {
	switch (state.kind) {
		case 'live': {
			return live(state, event, context);
		}
		case 'destroyed': {
			return ignored(state);
		}
	}
}
