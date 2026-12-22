import { brnPx } from '@spartan-ng/brain/core/pure';
import {
	brnMessageScrollerCommit,
	brnMessageScrollerDraft,
	brnMessageScrollerEmit,
	brnMessageScrollerPatch,
	brnMessageScrollerScheduleFrame,
	brnMessageScrollerWithMode,
	type BrnMessageScrollerDraft,
} from './brn-message-scroller-draft';
import {
	brnMessageScrollerOpen,
	brnMessageScrollerToEnd,
	brnMessageScrollerToMessage,
	brnMessageScrollerToStart,
} from './brn-message-scroller-jumps';
import {
	BRN_MESSAGE_SCROLLER_NO_EDGES,
	brnMessageScrollerAfter,
	brnMessageScrollerRestingMode,
	type BrnMessageScrollerCommand,
	type BrnMessageScrollerContext,
	type BrnMessageScrollerEvent,
	type BrnMessageScrollerLive,
	type BrnMessageScrollerOpening,
	type BrnMessageScrollerSettings,
	type BrnMessageScrollerState,
	type BrnMessageScrollerStep,
	type BrnMessageScrollerWait,
} from './brn-message-scroller-model';
import {
	brnMessageScrollerContentChanged,
	brnMessageScrollerIntent,
	brnMessageScrollerResized,
	brnMessageScrollerScrolled,
	brnMessageScrollerTargetDue,
} from './brn-message-scroller-reconcile';
import {
	brnMessageScrollerDrainReleasedRoom,
	brnMessageScrollerReleasedMode,
} from './brn-message-scroller-released-room';
import {
	brnMessageScrollerAnchorChanged,
	brnMessageScrollerDropObserver,
	brnMessageScrollerIntersections,
	brnMessageScrollerObserverCreated,
	brnMessageScrollerObserverUnavailable,
	brnMessageScrollerRebuildObserver,
	brnMessageScrollerRegister,
	brnMessageScrollerReleaseVisibility,
	brnMessageScrollerRequestVisibility,
	brnMessageScrollerSyncVisibility,
	brnMessageScrollerUnregister,
} from './brn-message-scroller-visibility';

type Draft<Part, Watch> = BrnMessageScrollerDraft<Part, Watch>;

function settle<Part, Watch>(draft: Draft<Part, Watch>, accepted = true): BrnMessageScrollerStep<Part, Watch> {
	return { state: draft.state, commands: draft.commands, accepted };
}

function autoScrollSwitched<Part, Watch>(draft: Draft<Part, Watch>, was: boolean, now: boolean): Draft<Part, Watch> {
	if (was === now) return draft;
	const then = brnMessageScrollerAfter(draft.state.settings);
	const told = brnMessageScrollerPatch(draft, { opening: { ...draft.state.opening, then } });
	const state = told.state;
	switch (state.kind) {
		case 'following-bottom': {
			return now ? told : brnMessageScrollerWithMode(told, { kind: 'pinned-bottom' });
		}
		case 'pinned-bottom': {
			return now ? brnMessageScrollerWithMode(told, { kind: 'following-bottom' }) : told;
		}
		case 'anchored-to-message': {
			return brnMessageScrollerWithMode(told, { kind: state.kind, turn: state.turn, room: state.room, after: then });
		}
		case 'free-scrolling':
		case 'free-over-released-room':
		case 'settling-jump': {
			return told;
		}
	}
}

function reopenedOpening(opening: BrnMessageScrollerOpening): BrnMessageScrollerOpening {
	return opening.kind === 'waiting' ? opening : { kind: 'pending', then: opening.then };
}

function mountedEmpty<Part, Watch>(draft: Draft<Part, Watch>): Draft<Part, Watch> {
	const opening = draft.state.opening;
	if (draft.state.items.count !== 0 || opening.kind !== 'pending') return draft;
	return brnMessageScrollerPatch(draft, { opening: { kind: 'waiting', then: opening.then } });
}

function configure<Part, Watch>(draft: Draft<Part, Watch>, next: BrnMessageScrollerSettings): Draft<Part, Watch> {
	const previous = draft.state.settings;
	const patched = brnMessageScrollerPatch(draft, { settings: next });
	const set =
		patched.state.kind === 'free-over-released-room' || patched.state.kind === 'free-scrolling'
			? brnMessageScrollerWithMode(patched, brnMessageScrollerReleasedMode(patched.state))
			: patched;
	const armed =
		next.autoScroll && set.state.items.count === 0
			? brnMessageScrollerWithMode(set, { kind: 'following-bottom' })
			: set;
	const bottom = autoScrollSwitched(armed, previous.autoScroll, next.autoScroll);
	const reopened =
		previous.defaultScrollPosition === next.defaultScrollPosition
			? bottom
			: brnMessageScrollerOpen(brnMessageScrollerPatch(bottom, { opening: reopenedOpening(bottom.state.opening) }))
					.draft;
	const rebuilt =
		previous.scrollMargin !== next.scrollMargin || previous.scrollPreviousItemPeek !== next.scrollPreviousItemPeek
			? brnMessageScrollerRebuildObserver(reopened)
			: reopened;
	if (previous.autoScroll !== next.autoScroll) {
		if (next.autoScroll && rebuilt.state.kind === 'following-bottom' && rebuilt.state.items.count > 0) {
			return brnMessageScrollerToEnd(rebuilt, 'auto').draft;
		}
		return brnMessageScrollerDrainReleasedRoom(rebuilt, brnMessageScrollerCommit);
	}
	return previous.scrollEdgeThreshold === next.scrollEdgeThreshold ? rebuilt : brnMessageScrollerCommit(rebuilt);
}

function resetForContent<Part, Watch>(draft: Draft<Part, Watch>, content: Part): Draft<Part, Watch> {
	const reset = brnMessageScrollerPatch(draft, {
		content: { content, spacer: null },
		items: { count: 0, first: null },
		opening: { kind: 'pending', then: brnMessageScrollerAfter(draft.state.settings) },
		painted: false,
		spacerHeight: brnPx(0),
		prependAnchor: { kind: 'none' },
		pendingTarget: { kind: 'none' },
		handledAnchors: [],
		lastScrollTop: brnPx(0),
		scrollable: BRN_MESSAGE_SCROLLER_NO_EDGES,
	});
	const moded = brnMessageScrollerWithMode(reset, brnMessageScrollerRestingMode(draft.state.settings));
	return brnMessageScrollerScheduleFrame(moded, 'paint');
}

function frameEnded<Part, Watch>(draft: Draft<Part, Watch>, timer: number): Draft<Part, Watch> {
	const frame = draft.state.frame;
	if (frame.kind === 'idle' || frame.wait.timer !== timer) return draft;
	const idle = brnMessageScrollerPatch(draft, {
		frame: { kind: 'idle' },
		painted: draft.state.painted || frame.due.paint,
	});
	const resized = frame.due.resize ? brnMessageScrollerResized(idle) : idle;
	const targeted = frame.due.target ? brnMessageScrollerTargetDue(resized) : resized;
	const committed = frame.due.commit ? brnMessageScrollerCommit(targeted) : targeted;
	return frame.due.visibility ? brnMessageScrollerSyncVisibility(committed) : committed;
}

function waitEnded<Part, Watch>(draft: Draft<Part, Watch>, wait: BrnMessageScrollerWait): Draft<Part, Watch> {
	switch (wait.kind) {
		case 'frame': {
			return frameEnded(draft, wait.timer);
		}
		case 'autoscrolling': {
			const autoscrolling = draft.state.autoscrolling;
			if (autoscrolling.kind === 'off' || autoscrolling.wait.timer !== wait.timer) return draft;
			return brnMessageScrollerCommit(brnMessageScrollerPatch(draft, { autoscrolling: { kind: 'off' } }));
		}
	}
}

function teardown<Part, Watch>(state: BrnMessageScrollerLive<Part, Watch>): BrnMessageScrollerStep<Part, Watch> {
	const commands: BrnMessageScrollerCommand<Part, Watch>[] = [];
	if (state.frame.kind === 'pending') commands.push({ type: 'cancel-timer', wait: state.frame.wait });
	if (state.autoscrolling.kind === 'on') commands.push({ type: 'cancel-timer', wait: state.autoscrolling.wait });
	if (state.visibility.kind === 'tracking' && state.visibility.observer.kind === 'live') {
		commands.push({ type: 'disconnect-observer', watch: state.visibility.observer.watch });
	}
	return { state: { kind: 'destroyed' }, commands, accepted: true };
}

function live<Part, Watch>(
	state: BrnMessageScrollerLive<Part, Watch>,
	event: BrnMessageScrollerEvent<Part, Watch>,
	context: BrnMessageScrollerContext,
): BrnMessageScrollerStep<Part, Watch> {
	const blank = brnMessageScrollerDraft(state, null, context);
	switch (event.type) {
		case 'settings-changed': {
			return settle(configure(brnMessageScrollerDraft(state, event.measurement, context), event.settings));
		}
		case 'prepend-preservation-changed': {
			return settle(brnMessageScrollerPatch(blank, { preserveScrollOnPrepend: event.preserve }));
		}
		case 'viewport-attached': {
			return settle(brnMessageScrollerRebuildObserver(brnMessageScrollerPatch(blank, { viewport: event.viewport })));
		}
		case 'viewport-detached': {
			if (state.viewport !== event.viewport) return settle(blank);
			return settle(brnMessageScrollerPatch(brnMessageScrollerDropObserver(blank), { viewport: null }));
		}
		case 'content-attached': {
			return settle(state.content?.content === event.content ? blank : resetForContent(blank, event.content));
		}
		case 'content-detached': {
			return settle(
				state.content?.content === event.content ? brnMessageScrollerPatch(blank, { content: null }) : blank,
			);
		}
		case 'spacer-mounted': {
			if (state.content?.content !== event.content) return settle(blank);
			const mounted = brnMessageScrollerPatch(brnMessageScrollerDraft(state, event.measurement, context), {
				content: { content: event.content, spacer: event.spacer },
			});
			const sized =
				state.spacerHeight > 0
					? brnMessageScrollerEmit(mounted, { type: 'size-spacer', spacer: event.spacer, height: state.spacerHeight })
					: mounted;
			return settle(mountedEmpty(brnMessageScrollerContentChanged(sized)));
		}
		case 'message-registered': {
			return settle(brnMessageScrollerRegister(blank, event.messageId, event.part, event.anchor));
		}
		case 'message-anchor-changed': {
			return settle(brnMessageScrollerAnchorChanged(blank, event.messageId, event.part, event.anchor));
		}
		case 'message-unregistered': {
			return settle(brnMessageScrollerUnregister(blank, event.messageId, event.part));
		}
		case 'content-changed': {
			return settle(brnMessageScrollerContentChanged(brnMessageScrollerDraft(state, event.measurement, context)));
		}
		case 'resize-observed': {
			return settle(brnMessageScrollerScheduleFrame(blank, 'resize'));
		}
		case 'scrolled': {
			return settle(brnMessageScrollerScrolled(brnMessageScrollerDraft(state, event.measurement, context)));
		}
		case 'scroll-intent': {
			return settle(brnMessageScrollerIntent(blank));
		}
		case 'scroll-to-message-requested': {
			const draft = brnMessageScrollerDraft(state, event.measurement, context);
			const jump = brnMessageScrollerToMessage(draft, event.messageId, event.target);
			return settle(jump.draft, jump.accepted);
		}
		case 'scroll-to-edge-requested': {
			const draft = brnMessageScrollerDraft(state, event.measurement, context);
			const jump =
				event.edge === 'end'
					? brnMessageScrollerToEnd(draft, event.behavior)
					: brnMessageScrollerToStart(draft, event.behavior);
			return settle(jump.draft, jump.accepted);
		}
		case 'visibility-requested': {
			return settle(brnMessageScrollerRequestVisibility(blank));
		}
		case 'visibility-released': {
			return settle(brnMessageScrollerReleaseVisibility(blank));
		}
		case 'observer-created': {
			return settle(brnMessageScrollerObserverCreated(blank, event.watch, event.inset));
		}
		case 'observer-unavailable': {
			return settle(brnMessageScrollerObserverUnavailable(blank));
		}
		case 'intersections-observed': {
			return settle(brnMessageScrollerIntersections(blank, event.entries));
		}
		case 'wait-ended': {
			return settle(waitEnded(brnMessageScrollerDraft(state, event.measurement, context), event.wait));
		}
		case 'destroyed': {
			return teardown(state);
		}
	}
}

export function brnMessageScrollerUpdate<Part, Watch>(
	state: BrnMessageScrollerState<Part, Watch>,
	event: BrnMessageScrollerEvent<Part, Watch>,
	context: BrnMessageScrollerContext,
): BrnMessageScrollerStep<Part, Watch> {
	if (state.kind === 'destroyed') {
		if (event.type === 'observer-created') {
			return { state, commands: [{ type: 'disconnect-observer', watch: event.watch }], accepted: false };
		}
		return { state, commands: [], accepted: false };
	}
	return live(state, event, context);
}
