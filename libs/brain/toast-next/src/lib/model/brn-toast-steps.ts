import type { BrnMs } from '@spartan-ng/brain/core';
import { brnToastGuardEntered } from './brn-toast-guard';
import { brnToastAdded, brnToastClosed, brnToastRemoved, brnToastUpdated } from './brn-toast-list';
import type {
	BrnToastChanges,
	BrnToastContext,
	BrnToastDerive,
	BrnToastEntry,
	BrnToastEvent,
	BrnToastLive,
	BrnToastLiveState,
	BrnToastState,
	BrnToastStep,
	BrnToastTimeoutChange,
} from './brn-toast-model';
import { brnToastSwipeUpdate } from './brn-toast-swipe';
import {
	type BrnToastDraft,
	brnToastFollowPause,
	brnToastLeaveSettled,
	brnToastPointerLeft,
	brnToastReleased,
	brnToastTimersPaused,
} from './brn-toast-timers';

type BrnToastInteraction = Pick<BrnToastLive<unknown>, 'pointer' | 'focus' | 'windowFocused'>;

function timeoutOf<Data>(change: BrnToastTimeoutChange): BrnToastChanges<Data> {
	switch (change.kind) {
		case 'kept': {
			return {};
		}
		case 'set': {
			return { timeout: change.timeout };
		}
	}
}

function unchanged<Data>(state: BrnToastState<Data>): BrnToastStep<Data> {
	return { state, commands: [] };
}

function stepOf<Data>(draft: BrnToastDraft<Data> | null, state: BrnToastLiveState<Data>): BrnToastStep<Data> {
	if (draft === null) return unchanged(state);
	return { state: { kind: 'live', ...draft.live }, commands: draft.commands };
}

function liveOf<Data>(state: BrnToastLiveState<Data>): BrnToastLive<Data> {
	return {
		toasts: state.toasts,
		pointer: state.pointer,
		focus: state.focus,
		windowFocused: state.windowFocused,
		touch: state.touch,
		nextTimer: state.nextTimer,
	};
}

function interact<Data>(
	state: BrnToastLiveState<Data>,
	change: Partial<BrnToastInteraction>,
	at: BrnMs,
): BrnToastStep<Data> {
	const live = liveOf(state);
	const next = { ...live, ...change };
	if (next.pointer === live.pointer && next.focus === live.focus && next.windowFocused === live.windowFocused) {
		return unchanged(state);
	}
	return stepOf(brnToastFollowPause({ live: next, commands: [] }, brnToastTimersPaused(live), at), state);
}

function withEntry<Data>(
	state: BrnToastLiveState<Data>,
	id: string,
	change: (entry: BrnToastEntry<Data>) => BrnToastEntry<Data> | null,
): BrnToastStep<Data> {
	const entry = state.toasts.find((toast) => toast.id === id);
	const next = entry === undefined ? null : change(entry);
	if (entry === undefined || next === null) return unchanged(state);
	return unchanged({ ...state, toasts: state.toasts.map((toast) => (toast.id === id ? next : toast)) });
}

function elapsed<Data>(state: BrnToastLiveState<Data>, token: number, at: BrnMs, limit: number): BrnToastStep<Data> {
	const entry = state.toasts.find((toast) => toast.timer.kind === 'running' && toast.timer.token === token);
	if (entry === undefined) return unchanged(state);
	const live = liveOf(state);
	const done: BrnToastLive<Data> = {
		...live,
		toasts: live.toasts.map((toast) => (toast.id === entry.id ? { ...toast, timer: { kind: 'none' } } : toast)),
	};
	return stepOf(brnToastClosed({ live: done, commands: [] }, entry.id, at, limit), state);
}

function exited<Data>(state: BrnToastLiveState<Data>, id: string, at: BrnMs): BrnToastStep<Data> {
	const entry = state.toasts.find((toast) => toast.id === id);
	if (entry?.phase !== 'ending') return unchanged(state);
	const removed = brnToastRemoved({ live: liveOf(state), commands: [] }, id, true);
	if (removed === null) return unchanged(state);
	return stepOf(settleLeave(removed, at), state);
}

function settleLeave<Data>(draft: BrnToastDraft<Data>, at: BrnMs): BrnToastDraft<Data> {
	const pointer = brnToastLeaveSettled(draft.live);
	if (pointer === draft.live.pointer) return draft;
	return brnToastFollowPause(
		{ live: { ...draft.live, pointer }, commands: draft.commands },
		brnToastTimersPaused(draft.live),
		at,
	);
}

function touched<Data>(
	state: BrnToastLiveState<Data>,
	touch: BrnToastLive<Data>['touch'],
	at: BrnMs,
): BrnToastStep<Data> {
	if (state.touch === touch) return unchanged(state);
	return stepOf(settleLeave({ live: { ...liveOf(state), touch }, commands: [] }, at), state);
}

function swiped<Data>(
	state: BrnToastLiveState<Data>,
	event: Extract<BrnToastEvent<Data>, { type: 'toast-swiped' }>,
	limit: number,
): BrnToastStep<Data> {
	const entry = state.toasts.find((toast) => toast.id === event.id);
	if (entry === undefined) return unchanged(state);
	const step = brnToastSwipeUpdate(entry.swipe, event.swipe, { directions: event.directions });
	const live = liveOf(state);
	const replaced: BrnToastLive<Data> = {
		...live,
		toasts: live.toasts.map((toast) => (toast.id === entry.id ? { ...toast, swipe: step.state } : toast)),
	};
	const moved =
		event.swipe.type === 'pointer-pressed'
			? brnToastFollowPause(
					{ live: { ...replaced, pointer: 'inside' }, commands: [] },
					brnToastTimersPaused(live),
					event.at,
				)
			: { live: replaced, commands: [] };
	const dismissed = step.commands.length > 0;
	if (!dismissed || entry.phase === 'ending') return stepOf(moved, state);
	return stepOf(brnToastClosed(moved, entry.id, event.at, limit), state);
}

function updated<Data>(
	state: BrnToastLiveState<Data>,
	event: Pick<Extract<BrnToastEvent<Data>, { type: 'toast-updated' }>, 'id' | 'changes' | 'timeout' | 'at'>,
	context: BrnToastContext,
): BrnToastStep<Data> {
	return stepOf(
		brnToastUpdated(
			{ live: liveOf(state), commands: [] },
			event.id,
			{ ...event.changes, ...timeoutOf(event.timeout) },
			{ cause: { kind: 'updated', timeout: event.timeout.kind }, at: event.at },
			context,
		),
		state,
	);
}

function deriveFrom<Data>(
	state: BrnToastLiveState<Data>,
	id: string,
	derive: BrnToastDerive<Data>,
): BrnToastStep<Data> {
	const entry = state.toasts.find((toast) => toast.id === id);
	if (entry === undefined || entry.phase === 'ending') return unchanged(state);
	return { state, commands: [{ type: 'derive-update', id: entry.id, toast: entry, derive }] };
}

function derived<Data>(
	state: BrnToastLiveState<Data>,
	event: Extract<BrnToastEvent<Data>, { type: 'toast-derived' }>,
	context: BrnToastContext,
): BrnToastStep<Data> {
	const entry = state.toasts.find((toast) => toast.id === event.id);
	if (entry === undefined || entry.phase === 'ending') return unchanged(state);
	if (entry.updateKey === event.basis) return updated(state, event, context);
	return deriveFrom(state, event.id, event.derive);
}

function destroy<Data>(state: BrnToastLiveState<Data>): BrnToastStep<Data> {
	return {
		state: { kind: 'destroyed' },
		commands: state.toasts.flatMap((toast) =>
			toast.timer.kind === 'running' ? [{ type: 'cancel-timer' as const, token: toast.timer.token }] : [],
		),
	};
}

export function brnToastUpdate<Data>(
	state: BrnToastState<Data>,
	event: BrnToastEvent<Data>,
	context: BrnToastContext,
): BrnToastStep<Data> {
	switch (state.kind) {
		case 'destroyed': {
			return unchanged(state);
		}
		case 'live': {
			return live(state, event, context);
		}
	}
}

function live<Data>(
	state: BrnToastLiveState<Data>,
	event: BrnToastEvent<Data>,
	context: BrnToastContext,
): BrnToastStep<Data> {
	const draft: BrnToastDraft<Data> = { live: liveOf(state), commands: [] };
	switch (event.type) {
		case 'toast-added': {
			return stepOf(brnToastAdded(draft, event.id, event.changes, event.at, context), state);
		}
		case 'toast-updated': {
			return updated(state, event, context);
		}
		case 'promise-settled': {
			return stepOf(
				brnToastUpdated(
					draft,
					event.id,
					{ ...event.changes, type: event.outcome, timeout: event.timeout },
					{ cause: { kind: 'settled' }, at: event.at },
					context,
				),
				state,
			);
		}
		case 'toast-update-requested': {
			return deriveFrom(state, event.id, event.derive);
		}
		case 'toast-derived': {
			return derived(state, event, context);
		}
		case 'toast-closed': {
			return stepOf(brnToastClosed(draft, event.id, event.at, context.limit), state);
		}
		case 'exit-finished': {
			return exited(state, event.id, event.at);
		}
		case 'enter-finished': {
			return withEntry(state, event.id, (entry) => (entry.phase === 'starting' ? { ...entry, phase: 'open' } : null));
		}
		case 'toast-swiped': {
			return swiped(state, event, context.limit);
		}
		case 'toast-measured': {
			return withEntry(state, event.id, (entry) =>
				entry.phase === 'ending' || entry.height === event.height ? null : { ...entry, height: event.height },
			);
		}
		case 'viewport-pointer-entered': {
			return interact(state, { pointer: 'inside' }, event.at);
		}
		case 'viewport-pointer-left': {
			return interact(state, { pointer: brnToastPointerLeft(state) }, event.at);
		}
		case 'viewport-focus-entered': {
			return interact(state, { focus: 'inside' }, event.at);
		}
		case 'viewport-focus-left': {
			return interact(state, { focus: 'outside' }, event.at);
		}
		case 'viewport-touch-started': {
			return touched(state, 'pressing', event.at);
		}
		case 'viewport-touch-ended': {
			return touched(state, 'idle', event.at);
		}
		case 'window-blurred': {
			return interact(state, { windowFocused: false }, event.at);
		}
		case 'window-focused': {
			return interact(state, { windowFocused: true }, event.at);
		}
		case 'outside-touched': {
			return interact(
				state,
				{ pointer: brnToastReleased(state.pointer), focus: brnToastReleased(state.focus) },
				event.at,
			);
		}
		case 'guard-entered': {
			return brnToastGuardEntered(state, event.from, context.limit);
		}
		case 'timer-elapsed': {
			return elapsed(state, event.token, event.at, context.limit);
		}
		case 'destroyed': {
			return destroy(state);
		}
	}
}
