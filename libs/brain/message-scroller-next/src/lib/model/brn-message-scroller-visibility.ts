import { brnPx } from '@spartan-ng/brain/core/pure';
import {
	type BrnMessageScrollerDraft,
	brnMessageScrollerEmit,
	brnMessageScrollerPatch,
	brnMessageScrollerScheduleVisibility,
} from './brn-message-scroller-draft';
import { brnMessageScrollerEqualVisibility, brnMessageScrollerVisibilityOf } from './brn-message-scroller-geometry';
import { brnMessageScrollerQueueTargetFlush } from './brn-message-scroller-jumps';
import {
	BRN_MESSAGE_SCROLLER_NO_VISIBILITY,
	type BrnMessageScrollerCommand,
	type BrnMessageScrollerIntersection,
	type BrnMessageScrollerObserver,
	type BrnMessageScrollerVisibility,
} from './brn-message-scroller-model';

type Draft<Part, Watch> = BrnMessageScrollerDraft<Part, Watch>;

function tracking<Part, Watch>(
	draft: Draft<Part, Watch>,
	changes: Partial<Extract<BrnMessageScrollerVisibility<Watch>, { readonly kind: 'tracking' }>>,
): Draft<Part, Watch> {
	const visibility = draft.state.visibility;
	if (visibility.kind === 'off') return draft;
	return brnMessageScrollerPatch(draft, { visibility: { ...visibility, ...changes } });
}

function observerOf<Part, Watch>(draft: Draft<Part, Watch>): BrnMessageScrollerObserver<Watch> {
	const visibility = draft.state.visibility;
	return visibility.kind === 'off' ? { kind: 'none' } : visibility.observer;
}

function disconnected<Part, Watch>(draft: Draft<Part, Watch>): Draft<Part, Watch> {
	const observer = observerOf(draft);
	if (observer.kind === 'creating') return tracking(draft, { observer: { kind: 'none' } });
	if (observer.kind !== 'live') return draft;
	return tracking(brnMessageScrollerEmit(draft, { type: 'disconnect-observer', watch: observer.watch }), {
		observer: { kind: 'none' },
	});
}

export function brnMessageScrollerRequestVisibility<Part, Watch>(draft: Draft<Part, Watch>): Draft<Part, Watch> {
	const visibility = draft.state.visibility;
	switch (visibility.kind) {
		case 'off': {
			return connect(
				brnMessageScrollerPatch(draft, {
					visibility: {
						kind: 'tracking',
						requesters: 1,
						observer: { kind: 'none' },
						intersecting: [],
						published: BRN_MESSAGE_SCROLLER_NO_VISIBILITY,
					},
				}),
			);
		}
		case 'tracking': {
			return connect(tracking(draft, { requesters: visibility.requesters + 1 }));
		}
	}
}

function connect<Part, Watch>(started: Draft<Part, Watch>): Draft<Part, Watch> {
	const viewport = started.state.viewport;
	if (viewport === null) return started;
	const observer = observerOf(started);
	switch (observer.kind) {
		case 'none': {
			const settings = started.state.settings;
			const inset = brnPx(settings.scrollMargin + settings.scrollPreviousItemPeek);
			return brnMessageScrollerEmit(tracking(started, { observer: { kind: 'creating', inset } }), {
				type: 'create-observer',
				viewport,
				inset,
			});
		}
		case 'creating': {
			return started;
		}
		case 'live': {
			return brnMessageScrollerScheduleVisibility(observeAll(started, observer.watch));
		}
		case 'layout': {
			return brnMessageScrollerScheduleVisibility(started);
		}
	}
}

function observeAll<Part, Watch>(draft: Draft<Part, Watch>, watch: Watch): Draft<Part, Watch> {
	const commands: BrnMessageScrollerCommand<Part, Watch>[] = draft.state.messages.map((message) => ({
		type: 'observe',
		watch,
		part: message.part,
	}));
	return brnMessageScrollerEmit(draft, ...commands);
}

export function brnMessageScrollerObserverCreated<Part, Watch>(
	draft: Draft<Part, Watch>,
	watch: Watch,
	inset: Extract<BrnMessageScrollerObserver<Watch>, { readonly kind: 'live' }>['inset'],
): Draft<Part, Watch> {
	if (observerOf(draft).kind !== 'creating' || draft.state.visibility.kind === 'off') {
		return brnMessageScrollerEmit(draft, { type: 'disconnect-observer', watch });
	}
	const live = tracking(draft, { observer: { kind: 'live', watch, inset } });
	return brnMessageScrollerScheduleVisibility(observeAll(live, watch));
}

export function brnMessageScrollerObserverUnavailable<Part, Watch>(draft: Draft<Part, Watch>): Draft<Part, Watch> {
	if (observerOf(draft).kind !== 'creating') return draft;
	return brnMessageScrollerScheduleVisibility(tracking(draft, { observer: { kind: 'layout' } }));
}

export function brnMessageScrollerReleaseVisibility<Part, Watch>(draft: Draft<Part, Watch>): Draft<Part, Watch> {
	const visibility = draft.state.visibility;
	switch (visibility.kind) {
		case 'off': {
			return draft;
		}
		case 'tracking': {
			if (visibility.requesters > 1) return tracking(draft, { requesters: visibility.requesters - 1 });
			return brnMessageScrollerPatch(disconnected(draft), { visibility: { kind: 'off' } });
		}
	}
}

export function brnMessageScrollerRebuildObserver<Part, Watch>(draft: Draft<Part, Watch>): Draft<Part, Watch> {
	if (draft.state.visibility.kind === 'off') return draft;
	return connect(disconnected(draft));
}

export function brnMessageScrollerDropObserver<Part, Watch>(draft: Draft<Part, Watch>): Draft<Part, Watch> {
	return disconnected(draft);
}

export function brnMessageScrollerIntersections<Part, Watch>(
	draft: Draft<Part, Watch>,
	entries: readonly BrnMessageScrollerIntersection<Part>[],
): Draft<Part, Watch> {
	const visibility = draft.state.visibility;
	if (visibility.kind === 'off') return draft;
	const messages = draft.state.messages;
	const intersecting = entries.reduce<readonly string[]>((ids, entry) => {
		const messageId = messages.find((message) => message.part === entry.part)?.messageId;
		if (messageId === undefined) return ids;
		return [...ids.filter((id) => id !== messageId), ...(entry.intersecting ? [messageId] : [])];
	}, visibility.intersecting);
	return brnMessageScrollerScheduleVisibility(tracking(draft, { intersecting }));
}

export function brnMessageScrollerRegister<Part, Watch>(
	draft: Draft<Part, Watch>,
	messageId: string,
	part: Part,
	anchor: boolean,
): Draft<Part, Watch> {
	const messages = [
		...draft.state.messages.filter((message) => message.messageId !== messageId),
		{ messageId, part, anchor },
	];
	const observer = observerOf(draft);
	const registered = brnMessageScrollerPatch(draft, { messages });
	const observed =
		observer.kind === 'live'
			? brnMessageScrollerEmit(registered, { type: 'observe', watch: observer.watch, part })
			: registered;
	return brnMessageScrollerQueueTargetFlush(brnMessageScrollerScheduleVisibility(observed), messageId);
}

export function brnMessageScrollerAnchorChanged<Part, Watch>(
	draft: Draft<Part, Watch>,
	messageId: string,
	part: Part,
	anchor: boolean,
): Draft<Part, Watch> {
	const known = draft.state.messages.find((message) => message.messageId === messageId);
	if (known === undefined || known.part !== part || known.anchor === anchor) return draft;
	return brnMessageScrollerPatch(draft, {
		messages: draft.state.messages.map((message) => (message === known ? { ...known, anchor } : message)),
	});
}

export function brnMessageScrollerUnregister<Part, Watch>(
	draft: Draft<Part, Watch>,
	messageId: string,
	part: Part,
): Draft<Part, Watch> {
	const known = draft.state.messages.find((message) => message.messageId === messageId);
	if (known === undefined || known.part !== part) return draft;
	const removed = brnMessageScrollerPatch(draft, {
		messages: draft.state.messages.filter((message) => message !== known),
	});
	const visibility = removed.state.visibility;
	const pruned =
		visibility.kind === 'off'
			? removed
			: tracking(removed, { intersecting: visibility.intersecting.filter((id) => id !== messageId) });
	const observer = observerOf(pruned);
	const unobserved =
		observer.kind === 'live'
			? brnMessageScrollerEmit(pruned, { type: 'unobserve', watch: observer.watch, part })
			: pruned;
	return brnMessageScrollerScheduleVisibility(unobserved);
}

export function brnMessageScrollerSyncVisibility<Part, Watch>(draft: Draft<Part, Watch>): Draft<Part, Watch> {
	const visibility = draft.state.visibility;
	const view = draft.view;
	if (visibility.kind === 'off' || view === null) return draft;
	const settings = draft.state.settings;
	const line = settings.scrollMargin + settings.scrollPreviousItemPeek;
	const next = brnMessageScrollerVisibilityOf(
		view,
		line,
		visibility.observer.kind === 'layout' ? 'by-layout' : visibility.intersecting,
	);
	if (brnMessageScrollerEqualVisibility(visibility.published, next)) return draft;
	return tracking(draft, { published: next });
}
