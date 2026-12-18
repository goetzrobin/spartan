import type { BrnMs } from '@spartan-ng/brain/core';
import type { BrnToastCommand, BrnToastEntry, BrnToastLive, BrnToastPresence, BrnToastTimer } from './brn-toast-model';
import { brnToastMs } from './brn-toast-units';

export interface BrnToastDraft<Data> {
	readonly live: BrnToastLive<Data>;
	readonly commands: readonly BrnToastCommand<Data>[];
}

export function brnToastHolds(presence: BrnToastPresence): boolean {
	switch (presence) {
		case 'inside':
		case 'leaving': {
			return true;
		}
		case 'outside':
		case 'inside-released': {
			return false;
		}
	}
}

export function brnToastReleased(presence: BrnToastPresence): BrnToastPresence {
	switch (presence) {
		case 'inside':
		case 'inside-released': {
			return 'inside-released';
		}
		case 'outside':
		case 'leaving': {
			return 'outside';
		}
	}
}

export function brnToastLeaveDeferred(live: BrnToastLive<unknown>): boolean {
	return live.touch === 'pressing' || live.toasts.some((toast) => toast.phase === 'ending');
}

export function brnToastPointerLeft(live: BrnToastLive<unknown>): BrnToastPresence {
	return brnToastLeaveDeferred(live) && brnToastHolds(live.pointer) ? 'leaving' : 'outside';
}

export function brnToastLeaveSettled(live: BrnToastLive<unknown>): BrnToastPresence {
	const presence = live.pointer;
	switch (presence) {
		case 'leaving': {
			return brnToastLeaveDeferred(live) ? 'leaving' : 'outside';
		}
		case 'outside':
		case 'inside':
		case 'inside-released': {
			return presence;
		}
	}
}

export function brnToastExpandedBy(live: BrnToastLive<unknown>): boolean {
	return brnToastHolds(live.pointer) || brnToastHolds(live.focus);
}

export function brnToastTimersPaused(live: BrnToastLive<unknown>): boolean {
	return brnToastExpandedBy(live) || !live.windowFocused;
}

export function brnToastRemaining(timer: BrnToastTimer, at: BrnMs): BrnMs {
	switch (timer.kind) {
		case 'none': {
			return brnToastMs(0);
		}
		case 'stopped': {
			return timer.remaining;
		}
		case 'expired-while-stopped': {
			return brnToastMs(0);
		}
		case 'running': {
			return brnToastMs(Math.max(timer.remaining - (at - timer.startedAt), 0));
		}
	}
}

function replaceEntry<Data>(draft: BrnToastDraft<Data>, entry: BrnToastEntry<Data>): BrnToastLive<Data> {
	return { ...draft.live, toasts: draft.live.toasts.map((toast) => (toast.id === entry.id ? entry : toast)) };
}

export function brnToastWithTimer<Data>(
	draft: BrnToastDraft<Data>,
	entry: BrnToastEntry<Data>,
	timer: BrnToastTimer,
): BrnToastDraft<Data> {
	return { live: replaceEntry(draft, { ...entry, timer }), commands: draft.commands };
}

export function brnToastClearTimer<Data>(draft: BrnToastDraft<Data>, entry: BrnToastEntry<Data>): BrnToastDraft<Data> {
	const cleared = brnToastWithTimer(draft, entry, { kind: 'none' });
	if (entry.timer.kind !== 'running') return cleared;
	return { live: cleared.live, commands: [...cleared.commands, { type: 'cancel-timer', token: entry.timer.token }] };
}

export function brnToastScheduleTimer<Data>(
	draft: BrnToastDraft<Data>,
	entry: BrnToastEntry<Data>,
	delay: BrnMs,
	at: BrnMs,
): BrnToastDraft<Data> {
	const cleared = brnToastClearTimer(draft, entry);
	const current = cleared.live.toasts.find((toast) => toast.id === entry.id) ?? entry;
	if (brnToastTimersPaused(cleared.live)) {
		return brnToastWithTimer(cleared, current, { kind: 'stopped', delay, remaining: delay });
	}
	return startWith(cleared, current, delay, delay, at);
}

function startWith<Data>(
	draft: BrnToastDraft<Data>,
	entry: BrnToastEntry<Data>,
	delay: BrnMs,
	remaining: BrnMs,
	at: BrnMs,
): BrnToastDraft<Data> {
	const token = draft.live.nextTimer;
	const timed = brnToastWithTimer(draft, entry, { kind: 'running', token, delay, remaining, startedAt: at });
	return {
		live: { ...timed.live, nextTimer: token + 1 },
		commands: [...timed.commands, { type: 'start-timer', token, delay: remaining }],
	};
}

function stopEntry<Data>(draft: BrnToastDraft<Data>, entry: BrnToastEntry<Data>, at: BrnMs): BrnToastDraft<Data> {
	if (entry.timer.kind !== 'running') return draft;
	const remaining = brnToastRemaining(entry.timer, at);
	const stopped = brnToastWithTimer(
		draft,
		entry,
		remaining > 0
			? { kind: 'stopped', delay: entry.timer.delay, remaining }
			: { kind: 'expired-while-stopped', delay: entry.timer.delay },
	);
	return { live: stopped.live, commands: [...stopped.commands, { type: 'cancel-timer', token: entry.timer.token }] };
}

function resumeEntry<Data>(draft: BrnToastDraft<Data>, entry: BrnToastEntry<Data>, at: BrnMs): BrnToastDraft<Data> {
	switch (entry.timer.kind) {
		case 'none':
		case 'running': {
			return draft;
		}
		case 'stopped': {
			return startWith(draft, entry, entry.timer.delay, entry.timer.remaining, at);
		}
		case 'expired-while-stopped': {
			return startWith(draft, entry, entry.timer.delay, entry.timer.delay, at);
		}
	}
}

export function brnToastFollowPause<Data>(
	draft: BrnToastDraft<Data>,
	pausedBefore: boolean,
	at: BrnMs,
): BrnToastDraft<Data> {
	const pausedAfter = brnToastTimersPaused(draft.live);
	if (pausedBefore === pausedAfter) return draft;
	const move = pausedAfter ? stopEntry : resumeEntry;
	return draft.live.toasts.reduce<BrnToastDraft<Data>>((next, entry) => move(next, entry, at), draft);
}
