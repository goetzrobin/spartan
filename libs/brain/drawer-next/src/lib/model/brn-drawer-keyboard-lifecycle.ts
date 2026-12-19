import {
	type BrnDrawerKeyboardCommand,
	type BrnDrawerKeyboardContext,
	type BrnDrawerKeyboardEvent,
	type BrnDrawerKeyboardSession,
	type BrnDrawerKeyboardState,
	type BrnDrawerKeyboardStep,
} from './brn-drawer-keyboard-model';
import { type BrnDrawerKeyboardSessionStep, brnDrawerKeyboardCaptured } from './brn-drawer-keyboard-session';
import { brnDrawerKeyboardMemory } from './brn-drawer-keyboard-viewport';

type State<N> = BrnDrawerKeyboardState<N>;
type Session<N> = BrnDrawerKeyboardSession<N>;
type Step<N> = BrnDrawerKeyboardStep<N>;
type Context = BrnDrawerKeyboardContext;

export function brnDrawerKeyboardStep<N>(
	state: State<N>,
	commands: readonly BrnDrawerKeyboardCommand<N>[] = [],
	prevent = false,
): Step<N> {
	return { state, commands, prevent };
}

export function brnDrawerKeyboardActive<N>(result: BrnDrawerKeyboardSessionStep<N>, prevent = false): Step<N> {
	return { state: { kind: 'active', ...result.session }, commands: result.commands, prevent };
}

const step = brnDrawerKeyboardStep;
const active = brnDrawerKeyboardActive;

export function nextBrnDrawerKeyboardInactive<N>(
	state: Extract<State<N>, { kind: 'inactive' }>,
	event: BrnDrawerKeyboardEvent<N>,
): Step<N> {
	switch (event.type) {
		case 'opened': {
			if (state.root === null) return step({ ...state, open: true });
			return step({ kind: 'starting', root: state.root }, [{ type: 'read-session', root: state.root }]);
		}
		case 'closed': {
			return step({ ...state, open: false });
		}
		case 'provider-destroyed': {
			return step<N>({ kind: 'inactive', open: false, root: null });
		}
		case 'viewport-attached': {
			if (!state.open) return step({ ...state, root: event.root });
			return step({ kind: 'starting', root: event.root }, [{ type: 'read-session', root: event.root }]);
		}
		case 'viewport-detached': {
			return step<N>({ ...state, root: null });
		}
		case 'session-read':
		case 'focused':
		case 'focus-entered':
		case 'focus-left':
		case 'viewport-changed':
		case 'page-scrolled':
		case 'pointer-pressed':
		case 'frame-elapsed':
		case 'realign-elapsed':
		case 'page-measured':
		case 'alignment-measured':
		case 'scroll-measured':
		case 'touch-started':
		case 'touch-moved':
		case 'touch-ended':
		case 'touch-cancelled':
		case 'tap-focus-returned': {
			return step(state);
		}
	}
}

function started<N>(
	root: N,
	event: Extract<BrnDrawerKeyboardEvent<N>, { type: 'session-read' }>,
	context: Context,
): Step<N> {
	const session: Session<N> = {
		root,
		base: event.scroll,
		memory: brnDrawerKeyboardMemory(event),
		field: null,
		preempted: null,
		programmatic: false,
		touch: { kind: 'none' },
		align: { kind: 'none' },
		slack: { kind: 'none' },
		realign: { kind: 'idle' },
	};
	const captured = brnDrawerKeyboardCaptured(session, event.active, context);
	if (captured === null) return active({ session, commands: [{ type: 'listen' }] });
	return active({ session: captured, commands: [{ type: 'listen' }, { type: 'request-frame' }] });
}

export function nextBrnDrawerKeyboardStarting<N>(
	state: Extract<State<N>, { kind: 'starting' }>,
	event: BrnDrawerKeyboardEvent<N>,
	context: Context,
): Step<N> {
	switch (event.type) {
		case 'session-read': {
			return started(state.root, event, context);
		}
		case 'closed': {
			return step({ kind: 'inactive', open: false, root: state.root });
		}
		case 'provider-destroyed': {
			return step<N>({ kind: 'inactive', open: false, root: null });
		}
		case 'viewport-attached': {
			return step({ kind: 'starting', root: event.root }, [{ type: 'read-session', root: event.root }]);
		}
		case 'viewport-detached': {
			return step<N>({ kind: 'inactive', open: true, root: null });
		}
		case 'opened':
		case 'focused':
		case 'focus-entered':
		case 'focus-left':
		case 'viewport-changed':
		case 'page-scrolled':
		case 'pointer-pressed':
		case 'frame-elapsed':
		case 'realign-elapsed':
		case 'page-measured':
		case 'alignment-measured':
		case 'scroll-measured':
		case 'touch-started':
		case 'touch-moved':
		case 'touch-ended':
		case 'touch-cancelled':
		case 'tap-focus-returned': {
			return step(state);
		}
	}
}
