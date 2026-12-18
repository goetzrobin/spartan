import type { BrnMs } from '@spartan-ng/brain/core';
import type { BrnToastChanges, BrnToastCommand, BrnToastContext, BrnToastEntry, BrnToastLive } from './brn-toast-model';
import { brnToastContent } from './brn-toast-model';
import {
	type BrnToastTimerCause,
	type BrnToastTimerNeed,
	type BrnToastTimerOrigin,
	brnToastTimerPlan,
} from './brn-toast-timer-plan';
import {
	type BrnToastDraft,
	brnToastClearTimer,
	brnToastFollowPause,
	brnToastReleased,
	brnToastScheduleTimer,
	brnToastTimersPaused,
} from './brn-toast-timers';
import { brnToastPx } from './brn-toast-units';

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

function durationOf(content: BrnToastEntry<unknown>['content'], context: BrnToastContext): BrnMs {
	return content.timeout ?? context.timeout;
}

function timed(content: BrnToastEntry<unknown>['content'], context: BrnToastContext): boolean {
	return content.type !== 'loading' && durationOf(content, context) > 0;
}

function needOf(content: BrnToastEntry<unknown>['content'], context: BrnToastContext): BrnToastTimerNeed {
	return timed(content, context) ? 'timed' : 'untimed';
}

function originOf(content: BrnToastEntry<unknown>['content']): BrnToastTimerOrigin {
	return content.type === 'loading' ? 'loading' : 'shown';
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
		origin: originOf(previous.content),
		need: needOf(next.content, context),
		cause: mode.cause,
	});
	switch (plan) {
		case 'keep': {
			return replaced;
		}
		case 'clear': {
			return brnToastClearTimer(replaced, next);
		}
		case 'schedule': {
			return brnToastScheduleTimer(replaced, next, durationOf(next.content, context), mode.at);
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
	const commands: readonly BrnToastCommand[] =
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
		content: brnToastContent(changes),
		phase: 'starting',
		height: brnToastPx(0),
		updateKey: 0,
		timer: { kind: 'none' },
	};
	const added: BrnToastDraft<Data> = {
		live: { ...base.live, toasts: [entry, ...base.live.toasts] },
		commands: base.commands,
	};
	if (!timed(entry.content, context)) return added;
	return brnToastScheduleTimer(added, entry, durationOf(entry.content, context), at);
}

export function brnToastClosed<Data>(
	draft: BrnToastDraft<Data>,
	id: string | null,
	at: BrnMs,
): BrnToastDraft<Data> | null {
	if (id !== null && find(draft.live, id) === null) return null;
	const closing = draft.live.toasts.filter((toast) => id === null || toast.id === id);
	const cleared = closing.reduce<BrnToastDraft<Data>>(
		(next, entry) => brnToastClearTimer(next, entryIn(next, entry.id, entry)),
		draft,
	);
	const notices: BrnToastCommand[] = closing.flatMap((entry) =>
		entry.phase !== 'ending' && entry.content.onClose !== null
			? [{ type: 'notify' as const, id: entry.id, callback: entry.content.onClose }]
			: [],
	);
	const ended: BrnToastDraft<Data> = {
		live: {
			...cleared.live,
			toasts: cleared.live.toasts.map((toast) =>
				id === null || toast.id === id ? { ...toast, phase: 'ending', height: brnToastPx(0) } : toast,
			),
		},
		commands: [...cleared.commands, ...notices, { type: 'manage-focus', closed: id }],
	};
	return withoutInteractionWhenIdle(ended, at);
}
