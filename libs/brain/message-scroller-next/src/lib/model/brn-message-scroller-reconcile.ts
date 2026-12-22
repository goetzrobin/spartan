import {
	brnMessageScrollerCommit,
	type BrnMessageScrollerDraft,
	brnMessageScrollerPatch,
	brnMessageScrollerScheduleFrame,
	brnMessageScrollerScheduleVisibility,
	brnMessageScrollerWithMode,
} from './brn-message-scroller-draft';
import {
	brnMessageScrollerHasMultipleNewAnchors,
	brnMessageScrollerNewAnchor,
	brnMessageScrollerProbeOf,
	brnMessageScrollerUnhandledAnchor,
} from './brn-message-scroller-geometry';
import {
	brnMessageScrollerCapturePrepend,
	brnMessageScrollerFlushTarget,
	brnMessageScrollerOpen,
	brnMessageScrollerRestorePrepended,
	brnMessageScrollerToAnchor,
	brnMessageScrollerToEnd,
} from './brn-message-scroller-jumps';
import {
	brnMessageScrollerDrainReleasedRoom,
	brnMessageScrollerReleasedMode,
} from './brn-message-scroller-released-room';

type Draft<Part, Watch> = BrnMessageScrollerDraft<Part, Watch>;

function recommit<Part, Watch>(draft: Draft<Part, Watch>): Draft<Part, Watch> {
	return brnMessageScrollerScheduleVisibility(brnMessageScrollerCommit(draft));
}

function following<Part, Watch>(draft: Draft<Part, Watch>): boolean {
	return draft.state.kind === 'following-bottom';
}

function anchorTo<Part, Watch>(draft: Draft<Part, Watch>, part: Part): Draft<Part, Watch> {
	const jump = brnMessageScrollerToAnchor(draft, part);
	return brnMessageScrollerPatch(jump.draft, { handledAnchors: [...jump.draft.state.handledAnchors, part] });
}

function firstContent<Part, Watch>(draft: Draft<Part, Watch>, count: number): Draft<Part, Watch> {
	const opened = brnMessageScrollerOpen(draft);
	if (opened.accepted) return opened.draft;
	if (count > 0 && draft.state.opening.then === 'follow') {
		const end = brnMessageScrollerToEnd(draft, 'auto');
		if (end.accepted) return end.draft;
	}
	return recommit(draft);
}

function reconcile<Part, Watch>(draft: Draft<Part, Watch>, previousCount: number, previousFirst: Part | null) {
	const flushed = brnMessageScrollerFlushTarget(draft);
	if (flushed.accepted) return flushed.draft;
	const view = draft.view;
	const items = view === null ? [] : view.items;
	if (previousCount === 0) return firstContent(draft, items.length);
	const firstIndex = previousFirst === null ? -1 : items.findIndex((item) => item.part === previousFirst);
	if (draft.state.preserveScrollOnPrepend && firstIndex > 0) {
		return brnMessageScrollerRestorePrepended(draft).draft;
	}
	if (items.length > previousCount) {
		const anchor = brnMessageScrollerNewAnchor(items, previousCount);
		if (anchor !== null) {
			if (following(draft) && brnMessageScrollerHasMultipleNewAnchors(items, previousCount)) {
				return brnMessageScrollerToEnd(draft, 'auto').draft;
			}
			return anchorTo(draft, anchor.part);
		}
	}
	if (items.length === previousCount) {
		const anchor = brnMessageScrollerUnhandledAnchor(items, draft.state.handledAnchors);
		if (anchor !== null) return anchorTo(draft, anchor.part);
	}
	return following(draft) ? brnMessageScrollerToEnd(draft, 'auto').draft : recommit(draft);
}

export function brnMessageScrollerContentChanged<Part, Watch>(draft: Draft<Part, Watch>): Draft<Part, Watch> {
	if (draft.state.content === null || draft.view === null) return draft;
	const items = draft.view.items;
	const previous = draft.state.items;
	const present = draft.state.handledAnchors.filter((part) => items.some((item) => item.part === part));
	const counted = brnMessageScrollerPatch(draft, {
		items: { count: items.length, first: items[0]?.part ?? null },
		handledAnchors: present,
	});
	return brnMessageScrollerCapturePrepend(reconcile(counted, previous.count, previous.first));
}

export function brnMessageScrollerResized<Part, Watch>(draft: Draft<Part, Watch>): Draft<Part, Watch> {
	if (following(draft)) return brnMessageScrollerToEnd(draft, 'auto').draft;
	const state = draft.state;
	const view = draft.view;
	if (state.kind === 'anchored-to-message' && view !== null && brnMessageScrollerProbeOf(view, state.turn) !== null) {
		const jump = brnMessageScrollerToAnchor(draft, state.turn);
		if (jump.accepted) {
			const placed = jump.draft.state;
			const drained = state.room === 'tail-spacer' && placed.kind === 'anchored-to-message' && placed.room === 'none';
			if (state.after === 'follow' && drained) return brnMessageScrollerToEnd(jump.draft, 'auto').draft;
			return jump.draft;
		}
	}
	return brnMessageScrollerDrainReleasedRoom(draft, (drained) =>
		brnMessageScrollerScheduleVisibility(brnMessageScrollerScheduleFrame(drained, 'commit')),
	);
}

export function brnMessageScrollerScrolled<Part, Watch>(draft: Draft<Part, Watch>): Draft<Part, Watch> {
	return brnMessageScrollerCapturePrepend(recommit(brnMessageScrollerDrainReleasedRoom(draft, (drained) => drained)));
}

export function brnMessageScrollerIntent<Part, Watch>(draft: Draft<Part, Watch>): Draft<Part, Watch> {
	if (draft.state.kind === 'free-scrolling' || draft.state.kind === 'free-over-released-room') return draft;
	return brnMessageScrollerWithMode(draft, brnMessageScrollerReleasedMode(draft.state));
}

export function brnMessageScrollerTargetDue<Part, Watch>(draft: Draft<Part, Watch>): Draft<Part, Watch> {
	const flushed = brnMessageScrollerFlushTarget(draft);
	return flushed.accepted ? brnMessageScrollerCapturePrepend(flushed.draft) : draft;
}
