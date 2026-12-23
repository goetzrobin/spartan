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
	context: Context,
): Step<N> {
	switch (event.type) {
		case 'opened': {
			if (state.root === null) return step(state);
			return step({ kind: 'starting', root: state.root }, [{ type: 'read-session', root: state.root }]);
		}
		case 'closed': {
			return step(state);
		}
		case 'provider-destroyed': {
			return step<N>({ kind: 'inactive', root: null });
		}
		case 'viewport-attached': {
			if (!context.open) return step({ ...state, root: event.root });
			return step({ kind: 'starting', root: event.root }, [{ type: 'read-session', root: event.root }]);
		}
		case 'viewport-detached': {
			return step<N>({ ...state, root: null });
		}
		case 'session-read':
		case 'base-settled':
		case 'focused':
		case 'focus-entered':
		case 'focus-left':
		case 'viewport-changed':
		case 'page-scrolled':
		case 'pointer-pressed':
		case 'frame-elapsed':
		case 'realign-elapsed':
		case 'page-measured':
		case 'viewport-measured':
		case 'scroller-measured':
		case 'scroll-measured':
		case 'touch-started':
		case 'touch-moved':
		case 'touch-ended':
		case 'touch-cancelled':
		case 'tap-focus-timer-elapsed': {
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
		base: { kind: 'pending' },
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
	if (captured === null) return active({ session, commands: [{ type: 'listen' }, { type: 'settle-base' }] });
	return active({
		session: captured,
		commands: [{ type: 'listen' }, { type: 'settle-base' }, { type: 'request-frame' }],
	});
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
			return step({ kind: 'inactive', root: state.root });
		}
		case 'provider-destroyed': {
			return step<N>({ kind: 'inactive', root: null });
		}
		case 'viewport-attached': {
			return step({ kind: 'starting', root: event.root }, [{ type: 'read-session', root: event.root }]);
		}
		case 'viewport-detached': {
			return step<N>({ kind: 'inactive', root: null });
		}
		case 'opened':
		case 'base-settled':
		case 'focused':
		case 'focus-entered':
		case 'focus-left':
		case 'viewport-changed':
		case 'page-scrolled':
		case 'pointer-pressed':
		case 'frame-elapsed':
		case 'realign-elapsed':
		case 'page-measured':
		case 'viewport-measured':
		case 'scroller-measured':
		case 'scroll-measured':
		case 'touch-started':
		case 'touch-moved':
		case 'touch-ended':
		case 'touch-cancelled':
		case 'tap-focus-timer-elapsed': {
			return step(state);
		}
	}
}
