import type { BrnMs } from '@spartan-ng/brain/core';
import { brnPx } from '@spartan-ng/brain/core/pure';
import { brnToastShownIds } from './brn-toast-derived';
import { brnToastLifecycle } from './brn-toast-lifecycle';
import type { BrnToastChanges, BrnToastCommand, BrnToastContext, BrnToastEntry, BrnToastLive } from './brn-toast-model';
import { brnToastDetails } from './brn-toast-model';
import { BRN_TOAST_SWIPE_IDLE } from './brn-toast-swipe';
import { type BrnToastTimerCause, brnToastTimerPlan } from './brn-toast-timer-plan';
import {
	type BrnToastDraft,
	brnToastClearTimer,
	brnToastFollowPause,
	brnToastReleased,
	brnToastScheduleTimer,
	brnToastTimersPaused,
} from './brn-toast-timers';

export interface BrnToastUpdateMode {
	readonly cause: BrnToastTimerCause;
	readonly at: BrnMs;
}

function find<Data>(live: BrnToastLive<Data>, id: string): BrnToastEntry<Data> | null {
	return live.toasts.find((toast) => toast.id === id) ?? null;
}

function entryIn<Data>(draft: BrnToastDraft<Data>, id: string, fallback: BrnToastEntry<Data>): BrnToastEntry<Data> {
	return find(draft.live, id) ?? fallback;
}

function released<Data>(live: BrnToastLive<Data>): BrnToastLive<Data> {
	return { ...live, pointer: brnToastReleased(live.pointer), focus: brnToastReleased(live.focus) };
}

function withoutInteractionWhenIdle<Data>(draft: BrnToastDraft<Data>, at: BrnMs): BrnToastDraft<Data> {
	if (draft.live.toasts.some((toast) => toast.phase !== 'ending')) return draft;
	const pausedBefore = brnToastTimersPaused(draft.live);
	return brnToastFollowPause({ live: released(draft.live), commands: draft.commands }, pausedBefore, at);
}

export function brnToastUpdated<Data>(
	draft: BrnToastDraft<Data>,
	id: string,
	changes: BrnToastChanges<Data>,
	mode: BrnToastUpdateMode,
	context: BrnToastContext,
): BrnToastDraft<Data> | null {
	const previous = find(draft.live, id);
	if (previous === null || previous.phase === 'ending') return null;
	const next: BrnToastEntry<Data> = {
		...previous,
		content: { ...previous.content, ...changes },
		updateKey: previous.updateKey + 1,
	};
	const replaced: BrnToastDraft<Data> = {
		live: { ...draft.live, toasts: draft.live.toasts.map((toast) => (toast.id === id ? next : toast)) },
		commands: draft.commands,
	};
	const plan = brnToastTimerPlan({
		timer: previous.timer,
		from: brnToastLifecycle(previous.content, context).kind,
		to: brnToastLifecycle(next.content, context),
		cause: mode.cause,
	});
	switch (plan.kind) {
		case 'keep': {
			return replaced;
		}
		case 'clear': {
			return brnToastClearTimer(replaced, next);
		}
		case 'schedule': {
			return brnToastScheduleTimer(replaced, next, plan.delay, mode.at);
		}
	}
}

export function brnToastRemoved<Data>(
	draft: BrnToastDraft<Data>,
	id: string,
	notify: boolean,
): BrnToastDraft<Data> | null {
	const entry = find(draft.live, id);
	if (entry === null) return null;
	const callback = entry.content.onRemove;
	const commands: readonly BrnToastCommand<Data>[] =
		notify && callback !== null ? [...draft.commands, { type: 'notify', id, callback }] : draft.commands;
	const live = { ...draft.live, toasts: draft.live.toasts.filter((toast) => toast.id !== id) };
	if (live.toasts.length > 0) return { live, commands };
	return { live: released(live), commands };
}

export function brnToastAdded<Data>(
	draft: BrnToastDraft<Data>,
	id: string,
	changes: BrnToastChanges<Data>,
	at: BrnMs,
	context: BrnToastContext,
): BrnToastDraft<Data> {
	const existing = find(draft.live, id);
	if (existing !== null && existing.phase !== 'ending') {
		return brnToastUpdated(draft, id, changes, { cause: { kind: 're-added' }, at }, context) ?? draft;
	}
	const base = existing === null ? draft : (brnToastRemoved(draft, id, false) ?? draft);
	const entry: BrnToastEntry<Data> = {
		id,
		content: brnToastDetails(changes),
		phase: 'starting',
		height: brnPx(0),
		updateKey: 0,
		timer: { kind: 'none' },
		swipe: BRN_TOAST_SWIPE_IDLE,
		closeFocus: 'unfocused',
	};
	const added: BrnToastDraft<Data> = {
		live: { ...base.live, toasts: [entry, ...base.live.toasts] },
		commands: [...base.commands, { type: 'await-enter', id }],
	};
	const lifecycle = brnToastLifecycle(entry.content, context);
	switch (lifecycle.kind) {
		case 'loading':
		case 'persistent': {
			return added;
		}
		case 'timed': {
			return brnToastScheduleTimer(added, entry, lifecycle.duration, at);
		}
	}
}

function focusCandidates(
	toasts: readonly BrnToastEntry<unknown>[],
	id: string | null,
	limit: number,
): readonly string[] {
	if (id === null) return [];
	const shown = brnToastShownIds(toasts, limit);
	const index = toasts.findIndex((toast) => toast.id === id);
	const order = [...toasts.slice(index + 1), ...toasts.slice(0, index).reverse()];
	return order.filter((toast) => toast.id !== id && shown.includes(toast.id)).map((toast) => toast.id);
}

export function brnToastClosed<Data>(
	draft: BrnToastDraft<Data>,
	id: string | null,
	at: BrnMs,
	limit: number,
): BrnToastDraft<Data> | null {
	if (id !== null && find(draft.live, id) === null) return null;
	const closing = draft.live.toasts.filter((toast) => id === null || toast.id === id);
	const cleared = closing.reduce<BrnToastDraft<Data>>(
		(next, entry) => brnToastClearTimer(next, entryIn(next, entry.id, entry)),
		draft,
	);
	const notices: BrnToastCommand<Data>[] = closing.flatMap((entry) =>
		entry.phase !== 'ending' && entry.content.onClose !== null
			? [{ type: 'notify' as const, id: entry.id, callback: entry.content.onClose }]
			: [],
	);
	const exits: BrnToastCommand<Data>[] = closing.flatMap((entry) =>
		entry.phase === 'ending' ? [] : [{ type: 'await-exit' as const, id: entry.id }],
	);
	const ended: BrnToastDraft<Data> = {
		live: {
			...cleared.live,
			toasts: cleared.live.toasts.map((toast) =>
				id === null || toast.id === id ? { ...toast, phase: 'ending', height: brnPx(0) } : toast,
			),
		},
		commands: [
			...cleared.commands,
			...notices,
			...exits,
			{ type: 'manage-focus', closed: id, candidates: focusCandidates(draft.live.toasts, id, limit) },
		],
	};
	return withoutInteractionWhenIdle(ended, at);
}
