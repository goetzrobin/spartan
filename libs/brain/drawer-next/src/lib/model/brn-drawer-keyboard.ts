import { brnPx } from '@spartan-ng/brain/core/pure';
import {
	brnDrawerKeyboardActive,
	brnDrawerKeyboardStep,
	nextBrnDrawerKeyboardInactive,
	nextBrnDrawerKeyboardStarting,
} from './brn-drawer-keyboard-lifecycle';
import {
	BRN_DRAWER_KEYBOARD_REALIGN_INTERVAL,
	BRN_DRAWER_KEYBOARD_REALIGN_PASSES,
	BRN_DRAWER_KEYBOARD_TAP_FOCUS_SETTLE,
	BRN_DRAWER_KEYBOARD_TAP_MOVE_THRESHOLD,
	type BrnDrawerKeyboardCommand,
	type BrnDrawerKeyboardContext,
	type BrnDrawerKeyboardEvent,
	type BrnDrawerKeyboardFocusTarget,
	type BrnDrawerKeyboardInlineStyle,
	type BrnDrawerKeyboardSession,
	type BrnDrawerKeyboardState,
	type BrnDrawerKeyboardStep,
	type BrnDrawerKeyboardTap,
	type BrnDrawerKeyboardTouch,
} from './brn-drawer-keyboard-model';
import {
	type BrnDrawerKeyboardSessionStep,
	brnDrawerKeyboardAlignStarted,
	brnDrawerKeyboardCaptured,
	brnDrawerKeyboardCleanedUp,
	brnDrawerKeyboardDetected,
	brnDrawerKeyboardPageMeasured,
	brnDrawerKeyboardPreemptConsumed,
	brnDrawerKeyboardReleased,
	brnDrawerKeyboardScrollMeasured,
	brnDrawerKeyboardScrollerMeasured,
	brnDrawerKeyboardThen,
	brnDrawerKeyboardViewportMeasured,
	brnDrawerKeyboardWindowRestore,
} from './brn-drawer-keyboard-session';
import type { BrnDrawerKeyboardViewportReading } from './brn-drawer-keyboard-viewport';

type State<N> = BrnDrawerKeyboardState<N>;
type Session<N> = BrnDrawerKeyboardSession<N>;
type Step<N> = BrnDrawerKeyboardStep<N>;
type SessionStep<N> = BrnDrawerKeyboardSessionStep<N>;
type Context = BrnDrawerKeyboardContext;

const step = brnDrawerKeyboardStep;
const active = brnDrawerKeyboardActive;

function frame<N>(session: Session<N>): SessionStep<N> {
	return { session, commands: [{ type: 'request-frame' }] };
}

function focusEntered<N>(
	session: Session<N>,
	field: N | null,
	reading: BrnDrawerKeyboardViewportReading,
	context: Context,
): SessionStep<N> {
	return brnDrawerKeyboardThen(brnDrawerKeyboardPreemptConsumed({ ...session, programmatic: false }), (consumed) => {
		const captured = brnDrawerKeyboardCaptured(consumed, field, context);
		if (captured === null) return brnDrawerKeyboardReleased(consumed);
		const detected = brnDrawerKeyboardDetected(captured, reading, context);
		if (detected.viewport === null) return frame(detected.session);
		return {
			session: { ...detected.session, realign: { kind: 'waiting', remaining: BRN_DRAWER_KEYBOARD_REALIGN_PASSES } },
			commands: [{ type: 'start-realign', delay: BRN_DRAWER_KEYBOARD_REALIGN_INTERVAL }, { type: 'request-frame' }],
		};
	});
}

function focusLeft<N>(
	session: Session<N>,
	related: BrnDrawerKeyboardFocusTarget<N>,
	reading: BrnDrawerKeyboardViewportReading,
	context: Context,
): SessionStep<N> {
	if (session.programmatic) return { session, commands: [] };
	const captured = brnDrawerKeyboardCaptured(session, related.kind === 'field' ? related.field : null, context);
	if (captured === null || related.kind === 'none') return brnDrawerKeyboardReleased(session);
	const detected = brnDrawerKeyboardDetected(captured, reading, context);
	const viewport = detected.viewport;
	if (viewport === null) return frame(detected.session);
	const preempt = brnDrawerKeyboardPreemptConsumed(detected.session);
	const translateY = brnPx((viewport.top + viewport.bottom - related.top - related.bottom) / 2);
	return {
		session: {
			...preempt.session,
			preempted: {
				field: related.field,
				previous: brnDrawerKeyboardBaseline(detected.session, related.field, related.style),
			},
		},
		commands: [
			...preempt.commands,
			{ type: 'override-geometry', field: related.field, translateY },
			{ type: 'request-frame' },
		],
	};
}

function brnDrawerKeyboardBaseline<N>(
	session: Session<N>,
	field: N,
	style: BrnDrawerKeyboardInlineStyle,
): BrnDrawerKeyboardInlineStyle {
	return session.preempted !== null && session.preempted.field === field ? session.preempted.previous : style;
}

function touchMoved(touch: BrnDrawerKeyboardTouch, x: number, y: number): BrnDrawerKeyboardTouch {
	if (touch.kind !== 'pressed') return touch;
	const threshold = BRN_DRAWER_KEYBOARD_TAP_MOVE_THRESHOLD;
	return Math.abs(x - touch.x) > threshold || Math.abs(y - touch.y) > threshold ? { kind: 'moved' } : touch;
}

function tapped<N>(session: Session<N>, tap: BrnDrawerKeyboardTap<N>, context: Context): Step<N> {
	const reset = { ...session, touch: { kind: 'none' } as const };
	if (context.nestedOpen || session.touch.kind !== 'pressed' || tap.kind !== 'field')
		return active({ session: reset, commands: [] });
	if (!tap.contained || tap.pinched) return active({ session: reset, commands: [] });
	if (tap.focused && (context.android || !tap.visualViewport)) return active({ session: reset, commands: [] });
	const detected = tap.focused
		? brnDrawerKeyboardDetected(reset, tap.viewport, context)
		: { session: reset, viewport: null };
	if (tap.focused && detected.viewport !== null) return active({ session: detected.session, commands: [] });
	return active(
		{
			session: { ...detected.session, programmatic: true },
			commands: [
				{ type: 'focus-without-scroll', field: tap.focus },
				{ type: 'dispatch-click', target: tap.click, x: tap.point.x, y: tap.point.y },
				{ type: 'restore-focus-options', field: tap.focus },
				{ type: 'start-tap-focus-timer', delay: BRN_DRAWER_KEYBOARD_TAP_FOCUS_SETTLE },
			],
		},
		true,
	);
}

function realigned<N>(session: Session<N>, context: Context): SessionStep<N> {
	const aligned = brnDrawerKeyboardAlignStarted(session, context);
	const remaining = session.realign.kind === 'waiting' ? session.realign.remaining - 1 : 0;
	if (remaining <= 0) return { session: { ...aligned.session, realign: { kind: 'idle' } }, commands: aligned.commands };
	return {
		session: { ...aligned.session, realign: { kind: 'waiting', remaining } },
		commands: [{ type: 'start-realign', delay: BRN_DRAWER_KEYBOARD_REALIGN_INTERVAL }, ...aligned.commands],
	};
}

function nextActive<N>(
	state: Extract<State<N>, { kind: 'active' }>,
	event: BrnDrawerKeyboardEvent<N>,
	context: Context,
): Step<N> {
	const session: Session<N> = state;
	switch (event.type) {
		case 'opened':
		case 'session-read': {
			return step(state);
		}
		case 'base-settled': {
			if (session.base.kind === 'settled') return step(state);
			return active({ session: { ...session, base: { kind: 'settled', at: event.scroll } }, commands: [] });
		}
		case 'closed': {
			return step({ kind: 'inactive', root: state.root }, brnDrawerKeyboardCleanedUp(session));
		}
		case 'provider-destroyed': {
			return step<N>({ kind: 'inactive', root: null }, brnDrawerKeyboardCleanedUp(session));
		}
		case 'viewport-detached': {
			return step<N>({ kind: 'inactive', root: null }, brnDrawerKeyboardCleanedUp(session));
		}
		case 'viewport-attached': {
			if (event.root === state.root) return step(state);
			return step({ kind: 'starting', root: event.root }, [
				...brnDrawerKeyboardCleanedUp(session),
				{ type: 'read-session', root: event.root },
			]);
		}
		case 'focused': {
			const field = session.field;
			const reapply = session.preempted !== null && field !== null && field === event.target;
			return step(state, reapply ? [{ type: 'focus', field }] : []);
		}
		case 'focus-entered': {
			return active(focusEntered(session, event.field, event.viewport, context));
		}
		case 'focus-left': {
			return active(focusLeft(session, event.related, event.viewport, context));
		}
		case 'viewport-changed': {
			if (session.field !== null) return active(frame(session));
			const captured = brnDrawerKeyboardCaptured(session, event.active, context);
			return captured === null ? step(state) : active(frame(captured));
		}
		case 'page-scrolled': {
			const restore = brnDrawerKeyboardWindowRestore(session, event.scroll, event.viewport, context);
			if (restore.commands.length === 0) return active(restore);
			return active({ session: restore.session, commands: [...restore.commands, { type: 'request-frame' }] });
		}
		case 'pointer-pressed': {
			const cancel: readonly BrnDrawerKeyboardCommand<N>[] = session.field === null ? [] : [{ type: 'cancel-frame' }];
			return active({
				session: { ...session, realign: { kind: 'idle' }, align: { kind: 'none' } },
				commands: [...cancel, { type: 'cancel-realign' }],
			});
		}
		case 'frame-elapsed': {
			return active(brnDrawerKeyboardAlignStarted(session, context));
		}
		case 'realign-elapsed': {
			return active(realigned(session, context));
		}
		case 'page-measured': {
			return active(brnDrawerKeyboardPageMeasured(session, event.contained, event.scroll, event.viewport, context));
		}
		case 'viewport-measured': {
			return active(brnDrawerKeyboardViewportMeasured(session, event.viewport, context));
		}
		case 'scroller-measured': {
			return active(brnDrawerKeyboardScrollerMeasured(session, event.viewport, event.scroller));
		}
		case 'scroll-measured': {
			return active(brnDrawerKeyboardScrollMeasured(session, event.scroller, event.band, event.reading, context));
		}
		case 'touch-started': {
			return active({ session: { ...session, touch: { kind: 'pressed', x: event.x, y: event.y } }, commands: [] });
		}
		case 'touch-moved': {
			return active({ session: { ...session, touch: touchMoved(session.touch, event.x, event.y) }, commands: [] });
		}
		case 'touch-cancelled': {
			return active({ session: { ...session, touch: { kind: 'none' } }, commands: [] });
		}
		case 'touch-ended': {
			return tapped(session, event.tap, context);
		}
		case 'tap-focus-timer-elapsed': {
			return active({ session: { ...session, programmatic: false }, commands: [] });
		}
	}
}

export function nextBrnDrawerKeyboardState<N>(
	state: State<N>,
	event: BrnDrawerKeyboardEvent<N>,
	context: Context,
): Step<N> {
	switch (state.kind) {
		case 'inactive': {
			return nextBrnDrawerKeyboardInactive(state, event, context);
		}
		case 'starting': {
			return nextBrnDrawerKeyboardStarting(state, event, context);
		}
		case 'active': {
			return nextActive(state, event, context);
		}
	}
}
