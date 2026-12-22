import { brnPx } from '@spartan-ng/brain/core/pure';
import { brnMessageScrollerFollowOutcome, brnMessageScrollerObserveFollow } from './brn-message-scroller-follow';
import {
	brnMessageScrollerEqualEdges,
	brnMessageScrollerResolve,
	brnMessageScrollerScrollableOf,
	brnMessageScrollerScrolledTo,
	brnMessageScrollerSpacerSized,
} from './brn-message-scroller-geometry';
import {
	BRN_MESSAGE_SCROLLER_POSITION_EPSILON,
	type BrnMessageScrollerBehavior,
	type BrnMessageScrollerCommand,
	type BrnMessageScrollerContext,
	type BrnMessageScrollerFrameDue,
	type BrnMessageScrollerLive,
	type BrnMessageScrollerMeasured,
	type BrnMessageScrollerMode,
	type BrnMessageScrollerScrollable,
	type BrnMessageScrollerShared,
	type BrnMessageScrollerView,
} from './brn-message-scroller-model';

export interface BrnMessageScrollerDraft<Part, Watch> {
	readonly state: BrnMessageScrollerLive<Part, Watch>;
	readonly commands: readonly BrnMessageScrollerCommand<Part, Watch>[];
	readonly view: BrnMessageScrollerView<Part>;
	readonly context: BrnMessageScrollerContext;
}

type Draft<Part, Watch> = BrnMessageScrollerDraft<Part, Watch>;

const NO_DUE: BrnMessageScrollerFrameDue = {
	paint: false,
	resize: false,
	target: false,
	commit: false,
	visibility: false,
};

export function brnMessageScrollerDraft<Part, Watch>(
	state: BrnMessageScrollerLive<Part, Watch>,
	measured: BrnMessageScrollerMeasured<Part>,
	context: BrnMessageScrollerContext,
): Draft<Part, Watch> {
	const view = measured === null ? null : brnMessageScrollerResolve(measured, state.messages);
	return { state, commands: [], view, context };
}

export function brnMessageScrollerEmit<Part, Watch>(
	draft: Draft<Part, Watch>,
	...commands: readonly BrnMessageScrollerCommand<Part, Watch>[]
): Draft<Part, Watch> {
	return { ...draft, commands: [...draft.commands, ...commands] };
}

export function brnMessageScrollerPatch<Part, Watch>(
	draft: Draft<Part, Watch>,
	changes: Partial<BrnMessageScrollerShared<Part, Watch>>,
): Draft<Part, Watch> {
	return { ...draft, state: { ...draft.state, ...changes } };
}

export function brnMessageScrollerSharedOf<Part, Watch>(
	state: BrnMessageScrollerLive<Part, Watch>,
): BrnMessageScrollerShared<Part, Watch> {
	if (state.kind === 'anchored-to-message') {
		const { kind, turn, room, after, ...shared } = state;
		return shared;
	}
	const { kind, ...shared } = state;
	return shared;
}

export function brnMessageScrollerWithMode<Part, Watch>(
	draft: Draft<Part, Watch>,
	mode: BrnMessageScrollerMode<Part>,
): Draft<Part, Watch> {
	return { ...draft, state: { ...brnMessageScrollerSharedOf(draft.state), ...mode } };
}

export function brnMessageScrollerScheduleFrame<Part, Watch>(
	draft: Draft<Part, Watch>,
	due: keyof BrnMessageScrollerFrameDue,
): Draft<Part, Watch> {
	const frame = draft.state.frame;
	if (frame.kind === 'pending') {
		if (frame.due[due]) return draft;
		return brnMessageScrollerPatch(draft, { frame: { ...frame, due: { ...frame.due, [due]: true } } });
	}
	const timer = draft.state.timers + 1;
	const wait = { kind: 'frame', timer } as const;
	return brnMessageScrollerEmit(
		brnMessageScrollerPatch(draft, {
			timers: timer,
			frame: { kind: 'pending', wait, due: { ...NO_DUE, [due]: true } },
		}),
		{ type: 'start-timer', wait },
	);
}

export function brnMessageScrollerScheduleVisibility<Part, Watch>(draft: Draft<Part, Watch>): Draft<Part, Watch> {
	if (draft.state.visibility.kind === 'off') return draft;
	return brnMessageScrollerScheduleFrame(draft, 'visibility');
}

export function brnMessageScrollerSizeSpacer<Part, Watch>(
	draft: Draft<Part, Watch>,
	height: number,
): Draft<Part, Watch> {
	const next = brnPx(Math.max(0, Math.ceil(height)));
	const spacer = draft.state.content?.spacer ?? null;
	if (spacer === null) return brnMessageScrollerPatch(draft, { spacerHeight: next });
	if (draft.state.spacerHeight === next) return draft;
	const sized = brnMessageScrollerEmit(brnMessageScrollerPatch(draft, { spacerHeight: next }), {
		type: 'size-spacer',
		spacer,
		height: next,
	});
	return { ...sized, view: sized.view === null ? null : brnMessageScrollerSpacerSized(sized.view, next) };
}

function followMode<Part, Watch>(draft: Draft<Part, Watch>, next: BrnMessageScrollerScrollable): Draft<Part, Watch> {
	const view = draft.view;
	if (view === null) return draft;
	const state = draft.state;
	const observation = brnMessageScrollerObserveFollow({
		edges: next,
		scrolledUp: view.scrollTop < state.lastScrollTop - BRN_MESSAGE_SCROLLER_POSITION_EPSILON,
		autoScroll: state.settings.autoScroll,
		drainsRoom: state.spacerHeight > 0 && state.settings.releasedRoom === 'drain',
		autoscrolling: state.autoscrolling.kind === 'on',
	});
	const tracked = brnMessageScrollerPatch(draft, { lastScrollTop: view.scrollTop });
	const outcome = brnMessageScrollerFollowOutcome(state.kind, observation);
	switch (outcome) {
		case 'follow': {
			return brnMessageScrollerWithMode(tracked, { kind: 'following-bottom' });
		}
		case 'release': {
			return brnMessageScrollerWithMode(tracked, { kind: 'free-scrolling' });
		}
		case 'stay': {
			return tracked;
		}
	}
}

export function brnMessageScrollerCommit<Part, Watch>(draft: Draft<Part, Watch>): Draft<Part, Watch> {
	const view = draft.view;
	if (view === null || draft.state.viewport === null) return draft;
	const next = brnMessageScrollerScrollableOf(view, draft.state.settings.scrollEdgeThreshold);
	const followed = followMode(draft, next);
	const atBottom = followed.state.kind === 'following-bottom' || followed.state.kind === 'pinned-bottom';
	const published = atBottom ? { ...next, end: false } : next;
	if (brnMessageScrollerEqualEdges(followed.state.scrollable, published)) return followed;
	return brnMessageScrollerPatch(followed, { scrollable: published });
}

export function brnMessageScrollerStartAutoscrolling<Part, Watch>(draft: Draft<Part, Watch>): Draft<Part, Watch> {
	const previous = draft.state.autoscrolling;
	const cancelled =
		previous.kind === 'on' ? brnMessageScrollerEmit(draft, { type: 'cancel-timer', wait: previous.wait }) : draft;
	const timer = cancelled.state.timers + 1;
	const wait = { kind: 'autoscrolling', timer, delay: draft.context.autoscrollingClearDelay } as const;
	const started = brnMessageScrollerPatch(cancelled, { timers: timer, autoscrolling: { kind: 'on', wait } });
	const committed = previous.kind === 'off' ? brnMessageScrollerCommit(started) : started;
	return brnMessageScrollerEmit(committed, { type: 'start-timer', wait });
}

export function brnMessageScrollerScrollTo<Part, Watch>(
	draft: Draft<Part, Watch>,
	top: number,
	behavior: BrnMessageScrollerBehavior,
	autoscrolling: boolean,
): Draft<Part, Watch> {
	const viewport = draft.state.viewport;
	const view = draft.view;
	if (viewport === null || view === null) return draft;
	const next = brnPx(Math.max(0, top));
	if (Math.abs(view.scrollTop - next) <= BRN_MESSAGE_SCROLLER_POSITION_EPSILON) {
		const set = brnMessageScrollerEmit(draft, { type: 'scroll-viewport', viewport, top: next, behavior: 'instant' });
		return brnMessageScrollerCommit({ ...set, view: brnMessageScrollerScrolledTo(view, next) });
	}
	const flagged = autoscrolling ? brnMessageScrollerStartAutoscrolling(draft) : draft;
	const scrolled = brnMessageScrollerEmit(flagged, { type: 'scroll-viewport', viewport, top: next, behavior });
	const moved =
		behavior === 'smooth' || scrolled.view === null
			? scrolled
			: { ...scrolled, view: brnMessageScrollerScrolledTo(scrolled.view, next) };
	return brnMessageScrollerScheduleFrame(moved, 'commit');
}
