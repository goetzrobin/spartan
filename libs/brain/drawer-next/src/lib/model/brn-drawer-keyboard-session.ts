import { type BrnPx, type BrnPxPoint, brnPx } from '@spartan-ng/brain/core/pure';
import {
	BRN_DRAWER_KEYBOARD_VISIBILITY_MARGIN,
	type BrnDrawerKeyboardBand,
	type BrnDrawerKeyboardScrollReading,
	brnDrawerKeyboardAlignStep,
	brnDrawerKeyboardHasBand,
	brnDrawerKeyboardMaxScroll,
} from './brn-drawer-keyboard-align';
import type {
	BrnDrawerKeyboardBase,
	BrnDrawerKeyboardCommand,
	BrnDrawerKeyboardContext,
	BrnDrawerKeyboardScroller,
	BrnDrawerKeyboardSession,
} from './brn-drawer-keyboard-model';
import {
	type BrnDrawerKeyboardViewport,
	type BrnDrawerKeyboardViewportReading,
	brnDrawerDetectKeyboard,
	brnDrawerKeyboardForgotten,
} from './brn-drawer-keyboard-viewport';

export interface BrnDrawerKeyboardSessionStep<N> {
	readonly session: BrnDrawerKeyboardSession<N>;
	readonly commands: readonly BrnDrawerKeyboardCommand<N>[];
}

type Session<N> = BrnDrawerKeyboardSession<N>;
type Step<N> = BrnDrawerKeyboardSessionStep<N>;

export function brnDrawerKeyboardThen<N>(first: Step<N>, next: (session: Session<N>) => Step<N>): Step<N> {
	const second = next(first.session);
	return { session: second.session, commands: [...first.commands, ...second.commands] };
}

export function brnDrawerKeyboardDetected<N>(
	session: Session<N>,
	reading: BrnDrawerKeyboardViewportReading,
	context: BrnDrawerKeyboardContext,
): { readonly session: Session<N>; readonly viewport: BrnDrawerKeyboardViewport | null } {
	const detection = brnDrawerDetectKeyboard(session.memory, reading, context.android);
	return { session: { ...session, memory: detection.memory }, viewport: detection.viewport };
}

export function brnDrawerKeyboardCaptured<N>(
	session: Session<N>,
	field: N | null,
	context: BrnDrawerKeyboardContext,
): Session<N> | null {
	if (context.nestedOpen || field === null) return null;
	return { ...session, field, align: session.field === field ? session.align : { kind: 'none' } };
}

export function brnDrawerKeyboardPreemptConsumed<N>(session: Session<N>): Step<N> {
	const preempted = session.preempted;
	if (preempted === null) return { session, commands: [] };
	return {
		session: { ...session, preempted: null },
		commands: [{ type: 'restore-geometry', field: preempted.field, previous: preempted.previous }],
	};
}

export function brnDrawerKeyboardSlackRestored<N>(session: Session<N>): Step<N> {
	const slack = session.slack;
	if (slack.kind === 'none') return { session, commands: [] };
	return {
		session: { ...session, slack: { kind: 'none' } },
		commands: [{ type: 'restore-slack', scroller: slack.scroller, baseline: slack.baseline }],
	};
}

export function brnDrawerKeyboardReleased<N>(session: Session<N>): Step<N> {
	return {
		session: { ...session, field: null, memory: brnDrawerKeyboardForgotten(session.memory), realign: { kind: 'idle' } },
		commands: [{ type: 'cancel-realign' }, { type: 'request-frame' }],
	};
}

export function brnDrawerKeyboardCleanedUp<N>(session: Session<N>): readonly BrnDrawerKeyboardCommand<N>[] {
	const preempt = brnDrawerKeyboardPreemptConsumed(session);
	const slack = brnDrawerKeyboardSlackRestored(preempt.session);
	return [
		{ type: 'unlisten' },
		...preempt.commands,
		...slack.commands,
		{ type: 'cancel-frame' },
		{ type: 'cancel-realign' },
		{ type: 'cancel-tap-focus-timer' },
		{ type: 'remove-inset', root: session.root },
	];
}

function brnDrawerKeyboardInsetCleared<N>(session: Session<N>): Step<N> {
	const slack = brnDrawerKeyboardSlackRestored(session);
	return {
		session: slack.session,
		commands: [{ type: 'set-inset', root: session.root, inset: brnPx(0) }, ...slack.commands],
	};
}

function brnDrawerKeyboardSettledBase(base: BrnDrawerKeyboardBase): BrnPxPoint | null {
	switch (base.kind) {
		case 'pending': {
			return null;
		}
		case 'settled': {
			return base.at;
		}
	}
}

export function brnDrawerKeyboardWindowRestore<N>(
	session: Session<N>,
	scroll: BrnPxPoint,
	reading: BrnDrawerKeyboardViewportReading,
	context: BrnDrawerKeyboardContext,
): Step<N> {
	if (!context.modal || context.nestedOpen || session.field === null) return { session, commands: [] };
	const base = brnDrawerKeyboardSettledBase(session.base);
	if (base === null || (scroll.x === base.x && scroll.y === base.y)) return { session, commands: [] };
	const detected = brnDrawerKeyboardDetected(session, reading, context);
	if (detected.viewport === null) return { session: detected.session, commands: [] };
	return { session: detected.session, commands: [{ type: 'scroll-window', x: base.x, y: base.y }] };
}

export function brnDrawerKeyboardAlignStarted<N>(session: Session<N>, context: BrnDrawerKeyboardContext): Step<N> {
	return brnDrawerKeyboardThen(brnDrawerKeyboardPreemptConsumed(session), (consumed) => {
		if (context.nestedOpen || consumed.field === null) return brnDrawerKeyboardInsetCleared(consumed);
		return { session: consumed, commands: [{ type: 'measure-page', root: consumed.root, field: consumed.field }] };
	});
}

export function brnDrawerKeyboardPageMeasured<N>(
	session: Session<N>,
	contained: boolean,
	scroll: BrnPxPoint,
	reading: BrnDrawerKeyboardViewportReading,
	context: BrnDrawerKeyboardContext,
): Step<N> {
	const field = session.field;
	if (context.nestedOpen || field === null || !contained) return brnDrawerKeyboardInsetCleared(session);
	return brnDrawerKeyboardThen(brnDrawerKeyboardWindowRestore(session, scroll, reading, context), (restored) => ({
		session: restored,
		commands: [{ type: 'measure-viewport' }],
	}));
}

function inset(reading: BrnDrawerKeyboardViewportReading, viewport: BrnDrawerKeyboardViewport): BrnPx {
	const layoutHeight = reading.kind === 'available' ? reading.layoutHeight : viewport.bottom;
	return brnPx(Math.max(0, Math.ceil(layoutHeight - viewport.bottom)));
}

function brnDrawerKeyboardSlackSet<N>(
	session: Session<N>,
	found: Extract<BrnDrawerKeyboardScroller<N>, { kind: 'found' }>,
	slack: number,
): Step<N> {
	const rounded = Math.max(0, Math.ceil(slack));
	if (rounded === 0) return brnDrawerKeyboardSlackRestored(session);
	const kept = session.slack.kind === 'applied' && session.slack.scroller === found.scroller;
	const prior = kept ? { session, commands: [] } : brnDrawerKeyboardSlackRestored(session);
	const baseline = session.slack.kind === 'applied' && kept ? session.slack.baseline : found.baseline;
	const margin = BRN_DRAWER_KEYBOARD_VISIBILITY_MARGIN;
	return {
		session: { ...prior.session, slack: { kind: 'applied', scroller: found.scroller, baseline } },
		commands: [
			...prior.commands,
			{
				type: 'apply-slack',
				scroller: found.scroller,
				paddingBottom: brnPx(rounded + Math.max(baseline.computedPaddingBottom, margin)),
				scrollPaddingBottom: brnPx(baseline.computedScrollPaddingBottom + margin),
			},
		],
	};
}

export function brnDrawerKeyboardViewportMeasured<N>(
	session: Session<N>,
	reading: BrnDrawerKeyboardViewportReading,
	context: BrnDrawerKeyboardContext,
): Step<N> {
	const field = session.field;
	const detected = brnDrawerKeyboardDetected(session, reading, context);
	const viewport = detected.viewport;
	if (field === null || viewport === null) return brnDrawerKeyboardInsetCleared(detected.session);
	return {
		session: detected.session,
		commands: [
			{ type: 'set-inset', root: session.root, inset: inset(reading, viewport) },
			{ type: 'measure-scroller', root: session.root, field, viewport },
		],
	};
}

export function brnDrawerKeyboardScrollerMeasured<N>(
	session: Session<N>,
	viewport: BrnDrawerKeyboardViewport,
	scroller: BrnDrawerKeyboardScroller<N>,
): Step<N> {
	const field = session.field;
	if (field === null) return brnDrawerKeyboardInsetCleared(session);
	if (scroller.kind === 'none') return brnDrawerKeyboardSlackRestored(session);
	const overlap = scroller.bottom - viewport.bottom;
	const slack = brnDrawerKeyboardSlackSet(session, scroller, overlap > 1 ? overlap : 0);
	const band: BrnDrawerKeyboardBand = {
		top: brnPx(Math.max(scroller.top, viewport.top)),
		bottom: brnPx(Math.min(scroller.bottom, viewport.bottom)),
		resizing: viewport.resizing,
	};
	return {
		session: slack.session,
		commands: [...slack.commands, { type: 'measure-scroll', scroller: scroller.scroller, field, band }],
	};
}

export function brnDrawerKeyboardScrollMeasured<N>(
	session: Session<N>,
	scroller: N,
	band: BrnDrawerKeyboardBand,
	reading: BrnDrawerKeyboardScrollReading,
	context: BrnDrawerKeyboardContext,
): Step<N> {
	if (session.field === null || brnDrawerKeyboardMaxScroll(reading) <= 0 || !brnDrawerKeyboardHasBand(band)) {
		return { session, commands: [] };
	}
	const step = brnDrawerKeyboardAlignStep(session.align, scroller, band, reading, context.android);
	const next = { ...session, align: step.align };
	switch (step.kind) {
		case 'hold': {
			return { session: next, commands: [] };
		}
		case 'recheck': {
			return { session: next, commands: [{ type: 'request-frame' }] };
		}
		case 'scroll': {
			const scrollTo: BrnDrawerKeyboardCommand<N> = { type: 'scroll-to', scroller, top: step.top };
			return { session: next, commands: step.watch ? [scrollTo, { type: 'request-frame' }] : [scrollTo] };
		}
	}
}
