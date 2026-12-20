import { brnPx } from '@spartan-ng/brain/core/pure';
import {
	type BrnMessageScrollerDraft,
	brnMessageScrollerPatch,
	brnMessageScrollerScheduleFrame,
	brnMessageScrollerScheduleVisibility,
	brnMessageScrollerScrollTo,
	brnMessageScrollerSizeSpacer,
	brnMessageScrollerWithMode,
} from './brn-message-scroller-draft';
import {
	brnMessageScrollerContentBottom,
	brnMessageScrollerContentTop,
	brnMessageScrollerElementScrollTop,
	brnMessageScrollerFirstVisible,
	brnMessageScrollerLastAnchor,
	brnMessageScrollerMaxScrollTop,
	brnMessageScrollerProbeOf,
	brnMessageScrollerTailSpacer,
} from './brn-message-scroller-geometry';
import {
	BRN_MESSAGE_SCROLLER_POSITION_EPSILON,
	brnMessageScrollerAfter,
	type BrnMessageScrollerBehavior,
	type BrnMessageScrollerDefaultScrollPosition,
	type BrnMessageScrollerOpening,
	brnMessageScrollerRestingMode,
	type BrnMessageScrollerTarget,
} from './brn-message-scroller-model';

type Draft<Part, Watch> = BrnMessageScrollerDraft<Part, Watch>;

export interface BrnMessageScrollerJump<Part, Watch> {
	readonly draft: Draft<Part, Watch>;
	readonly accepted: boolean;
}

function applied<Part, Watch>(draft: Draft<Part, Watch>): BrnMessageScrollerOpening {
	return { kind: 'applied', then: draft.state.opening.then };
}

function refused<Part, Watch>(draft: Draft<Part, Watch>): BrnMessageScrollerJump<Part, Watch> {
	return { draft, accepted: false };
}

function done<Part, Watch>(draft: Draft<Part, Watch>): BrnMessageScrollerJump<Part, Watch> {
	return { draft, accepted: true };
}

export function brnMessageScrollerToEnd<Part, Watch>(
	draft: Draft<Part, Watch>,
	behavior: BrnMessageScrollerBehavior,
): BrnMessageScrollerJump<Part, Watch> {
	if (draft.state.viewport === null || draft.view === null) return refused(draft);
	const emptied = brnMessageScrollerSizeSpacer(draft, 0);
	const mode = brnMessageScrollerWithMode(emptied, brnMessageScrollerRestingMode(draft.state.settings));
	const end = mode.view === null ? 0 : brnMessageScrollerMaxScrollTop(mode.view);
	return done(brnMessageScrollerScheduleVisibility(brnMessageScrollerScrollTo(mode, end, behavior, true)));
}

export function brnMessageScrollerToStart<Part, Watch>(
	draft: Draft<Part, Watch>,
	behavior: BrnMessageScrollerBehavior,
): BrnMessageScrollerJump<Part, Watch> {
	if (draft.state.viewport === null || draft.view === null) return refused(draft);
	const emptied = brnMessageScrollerWithMode(brnMessageScrollerSizeSpacer(draft, 0), { kind: 'free-scrolling' });
	return done(brnMessageScrollerScheduleVisibility(brnMessageScrollerScrollTo(emptied, 0, behavior, false)));
}

export function brnMessageScrollerToPart<Part, Watch>(
	draft: Draft<Part, Watch>,
	part: Part,
	target: BrnMessageScrollerTarget,
	keepPreviousPeek: boolean,
): BrnMessageScrollerJump<Part, Watch> {
	const view = draft.view;
	const item = view === null ? null : brnMessageScrollerProbeOf(view, part);
	if (view === null || item === null || draft.state.content === null || draft.state.viewport === null) {
		return refused(draft);
	}
	const base = target.scrollMargin ?? draft.state.settings.scrollMargin;
	const margin = keepPreviousPeek ? base + draft.state.settings.scrollPreviousItemPeek : base;
	const top = brnMessageScrollerElementScrollTop(item, target.align, margin, view);
	const sized = brnMessageScrollerSizeSpacer(draft, brnMessageScrollerTailSpacer(view, top));
	const anchored = brnMessageScrollerPatch(sized, {
		prependAnchor: { kind: 'captured', part, viewportTop: item.top },
	});
	const moded = brnMessageScrollerWithMode(
		anchored,
		keepPreviousPeek
			? {
					kind: 'anchored-to-message',
					turn: part,
					room: anchored.state.spacerHeight > 0 ? 'tail-spacer' : 'none',
					after: brnMessageScrollerAfter(anchored.state.settings),
				}
			: { kind: 'settling-jump' },
	);
	return done(brnMessageScrollerScheduleVisibility(brnMessageScrollerScrollTo(moded, top, target.behavior, false)));
}

export function brnMessageScrollerToAnchor<Part, Watch>(
	draft: Draft<Part, Watch>,
	part: Part,
): BrnMessageScrollerJump<Part, Watch> {
	return brnMessageScrollerToPart(draft, part, { align: 'start', behavior: 'auto', scrollMargin: null }, true);
}

function partOf<Part, Watch>(draft: Draft<Part, Watch>, messageId: string): Part | null {
	return draft.state.messages.find((message) => message.messageId === messageId)?.part ?? null;
}

export function brnMessageScrollerToMessage<Part, Watch>(
	draft: Draft<Part, Watch>,
	messageId: string,
	target: BrnMessageScrollerTarget,
): BrnMessageScrollerJump<Part, Watch> {
	const part = partOf(draft, messageId);
	const queued = { kind: 'queued', messageId, target } as const;
	if (part === null) {
		if (draft.state.items.count !== 0) return refused(draft);
		return done(brnMessageScrollerPatch(draft, { pendingTarget: queued, opening: applied(draft) }));
	}
	const opened = brnMessageScrollerPatch(draft, { opening: applied(draft) });
	const jump = brnMessageScrollerToPart(opened, part, target, false);
	return done(brnMessageScrollerPatch(jump.draft, { pendingTarget: jump.accepted ? { kind: 'none' } : queued }));
}

export function brnMessageScrollerFlushTarget<Part, Watch>(
	draft: Draft<Part, Watch>,
): BrnMessageScrollerJump<Part, Watch> {
	const pending = draft.state.pendingTarget;
	if (pending.kind === 'none') return refused(draft);
	const part = partOf(draft, pending.messageId);
	if (part === null) return refused(draft);
	const jump = brnMessageScrollerToPart(draft, part, pending.target, false);
	if (!jump.accepted) return refused(draft);
	return done(brnMessageScrollerPatch(jump.draft, { pendingTarget: { kind: 'none' }, opening: applied(jump.draft) }));
}

export function brnMessageScrollerQueueTargetFlush<Part, Watch>(
	draft: Draft<Part, Watch>,
	messageId: string,
): Draft<Part, Watch> {
	const pending = draft.state.pendingTarget;
	if (pending.kind === 'none' || pending.messageId !== messageId) return draft;
	return brnMessageScrollerScheduleFrame(draft, 'target');
}

function openAtLastAnchor<Part, Watch>(draft: Draft<Part, Watch>): BrnMessageScrollerJump<Part, Watch> {
	const view = draft.view;
	const anchor = view === null ? null : brnMessageScrollerLastAnchor(view.items);
	if (view === null || anchor === null) return brnMessageScrollerToEnd(draft, 'auto');
	const fits = brnMessageScrollerContentBottom(view) - brnMessageScrollerContentTop(anchor, view) <= view.clientHeight;
	return fits ? brnMessageScrollerToEnd(draft, 'auto') : brnMessageScrollerToAnchor(draft, anchor.part);
}

function openAt<Part, Watch>(
	draft: Draft<Part, Watch>,
	position: BrnMessageScrollerDefaultScrollPosition,
): BrnMessageScrollerJump<Part, Watch> {
	switch (position) {
		case 'last-anchor': {
			return openAtLastAnchor(draft);
		}
		case 'end': {
			return brnMessageScrollerToEnd(draft, 'auto');
		}
		case 'start': {
			return brnMessageScrollerToStart(draft, 'auto');
		}
	}
}

export function brnMessageScrollerOpen<Part, Watch>(draft: Draft<Part, Watch>): BrnMessageScrollerJump<Part, Watch> {
	if (draft.state.opening.kind === 'applied' || draft.state.items.count === 0) return refused(draft);
	const jump = openAt(draft, draft.state.settings.defaultScrollPosition);
	if (!jump.accepted) return refused(draft);
	return done(brnMessageScrollerPatch(jump.draft, { opening: applied(jump.draft) }));
}

export function brnMessageScrollerRestorePrepended<Part, Watch>(
	draft: Draft<Part, Watch>,
): BrnMessageScrollerJump<Part, Watch> {
	const anchor = draft.state.prependAnchor;
	const view = draft.view;
	const viewport = draft.state.viewport;
	if (anchor.kind === 'none' || view === null || viewport === null) return refused(draft);
	const item = brnMessageScrollerProbeOf(view, anchor.part);
	if (item === null) return refused(draft);
	const delta = item.top - anchor.viewportTop;
	if (Math.abs(delta) <= BRN_MESSAGE_SCROLLER_POSITION_EPSILON) return refused(draft);
	const top = brnPx(view.scrollTop + delta);
	const moved: Draft<Part, Watch> = {
		...draft,
		commands: [...draft.commands, { type: 'scroll-viewport', viewport, top, behavior: 'instant' }],
		view: {
			...view,
			scrollTop: top,
			items: view.items.map((probe) => ({ ...probe, top: brnPx(probe.top - delta) })),
			nested: view.nested.map((probe) => ({ ...probe, top: brnPx(probe.top - delta) })),
		},
	};
	return done(brnMessageScrollerScheduleVisibility(brnMessageScrollerScheduleFrame(moved, 'commit')));
}

export function brnMessageScrollerCapturePrepend<Part, Watch>(draft: Draft<Part, Watch>): Draft<Part, Watch> {
	const view = draft.view;
	if (view === null || draft.state.content === null || draft.state.viewport === null) {
		return brnMessageScrollerPatch(draft, { prependAnchor: { kind: 'none' } });
	}
	const first = brnMessageScrollerFirstVisible(view);
	return brnMessageScrollerPatch(draft, {
		prependAnchor: first === null ? { kind: 'none' } : { kind: 'captured', part: first.part, viewportTop: first.top },
	});
}
